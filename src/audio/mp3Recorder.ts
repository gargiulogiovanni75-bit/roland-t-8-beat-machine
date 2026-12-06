import { Mp3Encoder } from '@breezystack/lamejs';

export interface Mp3RecordingResult {
  blob: Blob;
  url: string;
  filename: string;
  durationSec: number;
}

export class Mp3Recorder {
  private processor: ScriptProcessorNode | null = null;
  private dummyGain: GainNode | null = null;
  private recordedLeftChunks: Int16Array[] = [];
  private recordedRightChunks: Int16Array[] = [];
  private isRecording = false;
  private sampleRate = 44100;
  private startTime = 0;

  public start(sourceNode: AudioNode, ctx: AudioContext): void {
    if (this.isRecording) return;

    this.sampleRate = ctx.sampleRate || 44100;
    this.recordedLeftChunks = [];
    this.recordedRightChunks = [];
    this.startTime = Date.now();

    // Create a 2-channel ScriptProcessorNode with bufferSize 4096
    const bufferSize = 4096;
    this.processor = ctx.createScriptProcessor(bufferSize, 2, 2);

    // Dummy silent gain node connected to destination to keep the processor running
    this.dummyGain = ctx.createGain();
    this.dummyGain.gain.value = 0;

    this.processor.onaudioprocess = (e: AudioProcessingEvent) => {
      if (!this.isRecording) return;

      const inputBuffer = e.inputBuffer;
      const leftChannel = inputBuffer.getChannelData(0);
      const rightChannel = inputBuffer.numberOfChannels > 1 ? inputBuffer.getChannelData(1) : leftChannel;

      const len = leftChannel.length;
      const leftInt16 = new Int16Array(len);
      const rightInt16 = new Int16Array(len);

      for (let i = 0; i < len; i++) {
        // Soft clipping / clamping float (-1.0 to +1.0) into 16-bit signed integer
        const l = Math.max(-1, Math.min(1, leftChannel[i]));
        const r = Math.max(-1, Math.min(1, rightChannel[i]));
        leftInt16[i] = l < 0 ? Math.round(l * 0x8000) : Math.round(l * 0x7fff);
        rightInt16[i] = r < 0 ? Math.round(r * 0x8000) : Math.round(r * 0x7fff);
      }

      this.recordedLeftChunks.push(leftInt16);
      this.recordedRightChunks.push(rightInt16);
    };

    sourceNode.connect(this.processor);
    this.processor.connect(this.dummyGain);
    this.dummyGain.connect(ctx.destination);

    this.isRecording = true;
  }

  public stop(): Promise<Mp3RecordingResult | null> {
    return new Promise((resolve) => {
      if (!this.isRecording || !this.processor) {
        this.isRecording = false;
        resolve(null);
        return;
      }

      this.isRecording = false;
      const durationSec = (Date.now() - this.startTime) / 1000;

      // Disconnect audio nodes
      try {
        if (this.processor) {
          this.processor.disconnect();
          this.processor.onaudioprocess = null;
          this.processor = null;
        }
        if (this.dummyGain) {
          this.dummyGain.disconnect();
          this.dummyGain = null;
        }
      } catch (e) {
        console.warn('Error disconnecting MP3 recording processor:', e);
      }

      if (this.recordedLeftChunks.length === 0) {
        resolve(null);
        return;
      }

      // Encode captured PCM to MP3 in non-blocking microtasks
      setTimeout(() => {
        const result = this.encodeToMp3(durationSec);
        resolve(result);
      }, 10);
    });
  }

  private encodeToMp3(durationSec: number): Mp3RecordingResult | null {
    try {
      // 1. Flatten all chunks into contiguous left and right Int16Arrays
      const totalSamples = this.recordedLeftChunks.reduce((acc, chunk) => acc + chunk.length, 0);
      if (totalSamples === 0) return null;

      let fullLeft = new Int16Array(totalSamples);
      let fullRight = new Int16Array(totalSamples);
      let offset = 0;

      for (let i = 0; i < this.recordedLeftChunks.length; i++) {
        const lChunk = this.recordedLeftChunks[i];
        const rChunk = this.recordedRightChunks[i];
        fullLeft.set(lChunk, offset);
        fullRight.set(rChunk, offset);
        offset += lChunk.length;
      }

      // Free chunk arrays
      this.recordedLeftChunks = [];
      this.recordedRightChunks = [];

      // 2. Determine target sample rate for MP3 (LAME supports 32000, 44100, 48000 Hz for standard MPEG-1 Layer 3)
      let targetRate = this.sampleRate;
      if (targetRate > 48000) {
        // Downsample to 48000Hz or 44100Hz
        targetRate = 44100;
        fullLeft = this.resampleBuffer(fullLeft, this.sampleRate, targetRate);
        fullRight = this.resampleBuffer(fullRight, this.sampleRate, targetRate);
      } else if (targetRate < 32000 && targetRate !== 24000 && targetRate !== 22050 && targetRate !== 16000) {
        targetRate = 44100;
        fullLeft = this.resampleBuffer(fullLeft, this.sampleRate, targetRate);
        fullRight = this.resampleBuffer(fullRight, this.sampleRate, targetRate);
      }

      // 3. Initialize MP3 Encoder (Stereo, Target Sample Rate, 192 kbps for high-fidelity audio)
      const kbps = 192;
      const encoder = new Mp3Encoder(2, targetRate, kbps);
      const mp3Chunks: Uint8Array[] = [];

      // Process in standard MP3 frame blocks (1152 samples)
      const blockSize = 1152;
      const numSamples = fullLeft.length;

      for (let i = 0; i < numSamples; i += blockSize) {
        const leftChunk = fullLeft.subarray(i, Math.min(i + blockSize, numSamples));
        const rightChunk = fullRight.subarray(i, Math.min(i + blockSize, numSamples));
        const mp3buf = encoder.encodeBuffer(leftChunk, rightChunk);
        if (mp3buf.length > 0) {
          mp3Chunks.push(new Uint8Array(mp3buf));
        }
      }

      const endBuf = encoder.flush();
      if (endBuf.length > 0) {
        mp3Chunks.push(new Uint8Array(endBuf));
      }

      // 4. Create MP3 Blob
      const blob = new Blob(mp3Chunks, { type: 'audio/mp3' });
      const url = URL.createObjectURL(blob);
      const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
      const filename = `roland-t8-jam-${timestamp}.mp3`;

      // 5. Trigger download in the browser
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        // Clean up URL after a delay
        setTimeout(() => URL.revokeObjectURL(url), 10000);
      }, 150);

      return { blob, url, filename, durationSec };
    } catch (err) {
      console.error('Failed to encode MP3:', err);
      return null;
    }
  }

  private resampleBuffer(samples: Int16Array, inRate: number, outRate: number): Int16Array {
    if (inRate === outRate) return samples;
    const ratio = inRate / outRate;
    const newLength = Math.round(samples.length / ratio);
    const result = new Int16Array(newLength);
    for (let i = 0; i < newLength; i++) {
      const pos = i * ratio;
      const index = Math.floor(pos);
      const frac = pos - index;
      const s1 = samples[index] || 0;
      const s2 = samples[index + 1] !== undefined ? samples[index + 1] : s1;
      result[i] = Math.round(s1 + frac * (s2 - s1));
    }
    return result;
  }

  public getIsRecording(): boolean {
    return this.isRecording;
  }
}
