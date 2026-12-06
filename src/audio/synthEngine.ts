import { BassStep, BassSynthParams, DrumStep, DrumTrackParams, MasterFxParams, Pattern, TrackId } from '../types';
import { audioUnlocker } from './audioUnlocker';
import { Mp3Recorder } from './mp3Recorder';

// Convert note string like 'C2', 'F#3' to frequency in Hz
export function noteToFreq(note: string, octaveOffset = 0): number {
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const regex = /^([A-G]#?)(-?\d+)$/;
  const match = note.match(regex);
  if (!match) return 65.41; // Default to C2

  const name = match[1];
  const octave = parseInt(match[2], 10) + octaveOffset;
  const semitoneIndex = notes.indexOf(name);
  if (semitoneIndex === -1) return 65.41;

  // MIDI note for C-1 is 0, A4 is 69 (440Hz). C0 is 12, C2 is 36
  const midi = (octave + 1) * 12 + semitoneIndex;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToNote(midi: number): string {
  const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const octave = Math.floor(midi / 12) - 1;
  const name = notes[midi % 12];
  return `${name}${octave}`;
}

export class SynthEngine {
  private ctx: AudioContext | null = null;
  private isInitialized = false;
  private cachedNoiseBuffer: AudioBuffer | null = null;

  // Master Audio Nodes
  private masterGain: GainNode | null = null;
  private masterCompressor: DynamicsCompressorNode | null = null;
  private masterFilter: BiquadFilterNode | null = null;
  private masterOverdrive: WaveShaperNode | null = null;
  private analyser: AnalyserNode | null = null;

  // Master FX Send Nodes
  private delayNode: DelayNode | null = null;
  private delayFeedbackGain: GainNode | null = null;
  private delaySendGain: GainNode | null = null;
  private delayFilter: BiquadFilterNode | null = null;

  private reverbNode: ConvolverNode | null = null;
  private reverbSendGain: GainNode | null = null;

  // Sidechain Ducking Bus
  private sidechainGain: GainNode | null = null;

  // MP3 Real-Time Recording Engine
  private mp3Recorder = new Mp3Recorder();
  private isRecording = false;

  // Choke group node for Open Hat
  private activeOpenHatGain: GainNode | null = null;

  // Active 303 voice state for legato/slide
  private bassOsc: OscillatorNode | null = null;
  private bassFilter1: BiquadFilterNode | null = null;
  private bassFilter2: BiquadFilterNode | null = null;
  private bassGain: GainNode | null = null;
  private bassDrive: WaveShaperNode | null = null;
  private bassLastFreq = 65.41;
  private bassIsGateOpen = false;

  // Sequencer playback variables
  private isPlaying = false;
  private currentStep = 0;
  private bpm = 128;
  private shuffle = 0;
  private timerId: number | null = null;
  private nextStepTime = 0;
  private lookaheadMs = 25;
  private scheduleAheadSec = 0.1;
  private stepLoopLength: number | null = null; // for step-loop performance roll
  private stepLoopStart = 0;

  // Mute & Solo Matrix
  public mutes: Record<TrackId, boolean> = {
    BD: false,
    SD: false,
    LT: false,
    HT: false,
    CH: false,
    OH: false,
    CP: false,
    BASS: false,
  };

  public solos: Record<TrackId, boolean> = {
    BD: false,
    SD: false,
    LT: false,
    HT: false,
    CH: false,
    OH: false,
    CP: false,
    BASS: false,
  };

  // Callbacks
  private onStepChange: ((step: number) => void) | null = null;
  private onPlayStateChange: ((isPlaying: boolean) => void) | null = null;
  private onRecordingStateChange: ((isRecording: boolean) => void) | null = null;

  // Current Pattern Reference
  private currentPattern: Pattern | null = null;

  constructor() {
    // Lazy AudioContext init
  }

  public init(): AudioContext | null {
    if (!this.ctx) {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioContextClass) return null;
      this.ctx = new AudioContextClass();
      this.setupMasterGraph();
      this.isInitialized = true;

      // Handle context state transitions automatically
      this.ctx.onstatechange = () => {
        if (this.ctx && (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted')) {
          if (this.isPlaying) {
            this.ctx.resume().catch(() => {});
          }
        }
      };
    }

    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
      this.ctx.resume().catch(() => {});
    }

    audioUnlocker.unlock(this.ctx);
    return this.ctx;
  }

  public unlockAudio() {
    this.init();
    audioUnlocker.unlock(this.ctx);
  }

  public getAudioContext(): AudioContext | null {
    return this.ctx;
  }

  public isAudioRunning(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  private setupMasterGraph() {
    if (!this.ctx) return;

    // Master bus
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.85;

    // Limiter / Compressor to avoid any harsh clipping
    this.masterCompressor = this.ctx.createDynamicsCompressor();
    this.masterCompressor.threshold.setValueAtTime(-2, this.ctx.currentTime);
    this.masterCompressor.knee.setValueAtTime(4, this.ctx.currentTime);
    this.masterCompressor.ratio.setValueAtTime(12, this.ctx.currentTime);
    this.masterCompressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
    this.masterCompressor.release.setValueAtTime(0.15, this.ctx.currentTime);

    // Master DJ Filter (-100 LP, 0 Bypass, +100 HP)
    this.masterFilter = this.ctx.createBiquadFilter();
    this.masterFilter.type = 'allpass';
    this.masterFilter.frequency.value = 1000;

    // Master Overdrive Waveshaper
    this.masterOverdrive = this.ctx.createWaveShaper();
    this.masterOverdrive.curve = this.makeDistortionCurve(0);
    this.masterOverdrive.oversample = '4x';

    // Analyser node for Oscilloscope / Spectrum Visualizer
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.8;

    // Sidechain bus
    this.sidechainGain = this.ctx.createGain();
    this.sidechainGain.gain.value = 1.0;

    // Delay send
    this.delayNode = this.ctx.createDelay(2.0);
    this.delayNode.delayTime.value = 0.25; // 1/8 note at 120bpm default
    this.delayFeedbackGain = this.ctx.createGain();
    this.delayFeedbackGain.gain.value = 0.35;
    this.delayFilter = this.ctx.createBiquadFilter();
    this.delayFilter.type = 'lowpass';
    this.delayFilter.frequency.value = 3500;
    this.delaySendGain = this.ctx.createGain();
    this.delaySendGain.gain.value = 0.2;

    // Delay loop: delaySend -> delayNode -> delayFilter -> delayFeedbackGain -> delayNode
    this.delaySendGain.connect(this.delayNode);
    this.delayNode.connect(this.delayFilter);
    this.delayFilter.connect(this.delayFeedbackGain);
    this.delayFeedbackGain.connect(this.delayNode);
    this.delayFilter.connect(this.sidechainGain);

    // Algorithmic Reverb
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.createImpulseResponse(1.8, 2.0);
    this.reverbSendGain = this.ctx.createGain();
    this.reverbSendGain.gain.value = 0.15;
    this.reverbSendGain.connect(this.reverbNode);
    this.reverbNode.connect(this.sidechainGain);

    // Audio routing graph:
    // Instruments -> direct -> sidechainGain -> masterOverdrive -> masterFilter -> masterGain -> masterCompressor -> analyser -> destination
    // Delay & Reverb sends are fed by the TB-303 bass voice only (bass-only spatial FX).
    this.sidechainGain.connect(this.masterOverdrive);
    this.masterOverdrive.connect(this.masterFilter);
    this.masterFilter.connect(this.masterGain);
    this.masterGain.connect(this.masterCompressor);
    this.masterCompressor.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    // Apply current pattern master FX if already set
    if (this.currentPattern) {
      this.updateMasterFx(this.currentPattern.masterFx);
    }
  }

  // Create warm analog distortion curve
  private makeDistortionCurve(amount: number): Float32Array {
    const k = amount * 50;
    const nSamples = 44100;
    const curve = new Float32Array(nSamples);
    const deg = Math.PI / 180;
    for (let i = 0; i < nSamples; ++i) {
      const x = (i * 2) / nSamples - 1;
      if (k === 0) {
        curve[i] = x;
      } else {
        curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
      }
    }
    return curve;
  }

  // Generate synthetic algorithmic reverb impulse response
  private createImpulseResponse(duration: number, decay: number): AudioBuffer {
    if (!this.ctx) return {} as AudioBuffer;
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * duration;
    const impulse = this.ctx.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = length - i;
      const factor = Math.pow(n / length, decay);
      left[i] = (Math.random() * 2 - 1) * factor;
      right[i] = (Math.random() * 2 - 1) * factor;
    }
    return impulse;
  }

  public setCallbacks(
    onStepChange: (step: number) => void,
    onPlayStateChange: (isPlaying: boolean) => void,
    onRecordingStateChange?: (isRecording: boolean) => void
  ) {
    this.onStepChange = onStepChange;
    this.onPlayStateChange = onPlayStateChange;
    if (onRecordingStateChange) this.onRecordingStateChange = onRecordingStateChange;
  }

  public setPattern(pattern: Pattern) {
    this.currentPattern = pattern;
    this.bpm = pattern.bpm;
    this.shuffle = pattern.shuffle;
    this.updateMasterFx(pattern.masterFx);
  }

  public updateMasterFx(fx: MasterFxParams) {
    if (!this.ctx || !this.isInitialized) return;
    const now = this.ctx.currentTime;

    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(fx.masterVolume / 100, now, 0.01);
    }

    if (this.masterFilter) {
      if (fx.masterFilter < 0) {
        // Lowpass sweep (-100 to 0)
        this.masterFilter.type = 'lowpass';
        const freq = 200 + (Math.pow(100 + fx.masterFilter, 2) / 10000) * 18000;
        this.masterFilter.frequency.setTargetAtTime(freq, now, 0.02);
      } else if (fx.masterFilter > 0) {
        // Highpass sweep (0 to +100)
        this.masterFilter.type = 'highpass';
        const freq = 20 + (Math.pow(fx.masterFilter, 2) / 10000) * 8000;
        this.masterFilter.frequency.setTargetAtTime(freq, now, 0.02);
      } else {
        this.masterFilter.type = 'allpass';
        this.masterFilter.frequency.setTargetAtTime(1000, now, 0.02);
      }
    }

    if (this.masterOverdrive) {
      this.masterOverdrive.curve = this.makeDistortionCurve(fx.overdrive / 100);
    }

    if (this.delaySendGain) {
      this.delaySendGain.gain.setTargetAtTime(fx.delaySend / 100, now, 0.02);
    }
    if (this.delayFeedbackGain) {
      this.delayFeedbackGain.gain.setTargetAtTime(Math.min(0.88, (fx.delayFeedback / 100) * 0.9), now, 0.02);
    }
    if (this.delayNode) {
      const beatSec = 60 / this.bpm;
      let delaySec = beatSec * 0.5; // 1/8 default
      if (fx.delayTime === '1/16') delaySec = beatSec * 0.25;
      else if (fx.delayTime === '1/8') delaySec = beatSec * 0.5;
      else if (fx.delayTime === '1/8d') delaySec = beatSec * 0.75;
      else if (fx.delayTime === '1/4') delaySec = beatSec * 1.0;
      else if (fx.delayTime === '1/4d') delaySec = beatSec * 1.5;
      this.delayNode.delayTime.setTargetAtTime(delaySec, now, 0.05);
    }

    if (this.reverbSendGain) {
      this.reverbSendGain.gain.setTargetAtTime(fx.reverbSend / 100, now, 0.02);
    }
  }

  // Check if a track is active given Mute and Solo states
  private isTrackAudible(track: TrackId): boolean {
    const hasAnySolo = Object.values(this.solos).some((s) => s);
    if (hasAnySolo) {
      return this.solos[track];
    }
    return !this.mutes[track];
  }

  public setTrackMute(track: TrackId, muted: boolean) {
    this.mutes[track] = muted;
    if (track === 'BASS' && muted && this.ctx) {
      this.scheduleBassGateRelease(this.ctx.currentTime);
    }
  }

  // Playhead and Lookahead Scheduler
  public play() {
    this.init();
    if (this.ctx && (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted')) {
      this.ctx.resume().catch(() => {});
    }
    audioUnlocker.unlock(this.ctx);

    if (this.isPlaying) return;

    this.isPlaying = true;
    const now = this.ctx ? this.ctx.currentTime : 0;
    this.nextStepTime = now + 0.05;
    this.currentStep = 0;
    if (this.onPlayStateChange) this.onPlayStateChange(true);

    this.schedulerLoop();
  }

  public stop() {
    this.isPlaying = false;
    if (this.timerId !== null) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.releaseBassVoice();
    if (this.onPlayStateChange) this.onPlayStateChange(false);
  }

  public togglePlay() {
    if (this.isPlaying) {
      this.stop();
    } else {
      this.play();
    }
  }

  public setStepLoop(length: number | null, startStep = 0) {
    this.stepLoopLength = length;
    this.stepLoopStart = startStep;
  }

  private schedulerLoop = () => {
    if (!this.isPlaying || !this.ctx) return;

    // If context was suspended in the background or on lock screen, resume immediately
    if (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted') {
      this.ctx.resume().catch(() => {});
    }

    const currentTime = this.ctx.currentTime;

    // If device sleep, sample rate switch, or lag caused clock drift, catch up
    if (this.nextStepTime < currentTime) {
      this.nextStepTime = currentTime + 0.01;
    }

    while (this.nextStepTime < currentTime + this.scheduleAheadSec) {
      this.scheduleStep(this.currentStep, this.nextStepTime);
      this.advanceStep();
    }

    this.timerId = window.setTimeout(this.schedulerLoop, this.lookaheadMs);
  };

  private advanceStep() {
    if (!this.currentPattern) return;
    const patternLen = this.currentPattern.length || 16;
    const secondsPer16th = 60 / this.bpm / 4;

    // Apply Swing / Shuffle offset to odd steps
    const isOddStep = this.currentStep % 2 === 1;
    const swingFactor = (this.shuffle / 100) * 0.6; // 0% to 60% swing
    const stepDuration = isOddStep
      ? secondsPer16th * (1 - swingFactor)
      : secondsPer16th * (1 + swingFactor);

    this.nextStepTime += stepDuration;

    if (this.stepLoopLength !== null && this.stepLoopLength > 0) {
      const loopLen = Math.min(this.stepLoopLength, patternLen);
      const relStep = (this.currentStep - this.stepLoopStart + loopLen) % loopLen;
      this.currentStep = (this.stepLoopStart + ((relStep + 1) % loopLen)) % patternLen;
    } else {
      this.currentStep = (this.currentStep + 1) % patternLen;
    }
  }

  private scheduleStep(step: number, time: number) {
    if (!this.currentPattern) return;

    // Visual synchronization with web audio clock
    const drawTime = (time - this.ctx!.currentTime) * 1000;
    setTimeout(() => {
      if (this.isPlaying && this.onStepChange) {
        this.onStepChange(step);
      }
    }, Math.max(0, drawTime));

    const { drumSteps, bassSteps, drumParams, bassParams, masterFx } = this.currentPattern;

    // 1. Trigger BD
    const bdStep = drumSteps.BD?.[step];
    if (bdStep?.active && this.isTrackAudible('BD')) {
      this.triggerBD(time, drumParams.BD, bdStep);
      // Trigger Sidechain ducking
      this.triggerSidechain(time, masterFx.sidechainDepth);
    }

    // 2. Trigger SD
    const sdStep = drumSteps.SD?.[step];
    if (sdStep?.active && this.isTrackAudible('SD')) {
      this.triggerSD(time, drumParams.SD, sdStep);
    }

    // 3. Trigger LT
    const ltStep = drumSteps.LT?.[step];
    if (ltStep?.active && this.isTrackAudible('LT')) {
      this.triggerLT(time, drumParams.LT, ltStep);
    }

    // 4. Trigger HT
    const htStep = drumSteps.HT?.[step];
    if (htStep?.active && this.isTrackAudible('HT')) {
      this.triggerHT(time, drumParams.HT, htStep);
    }

    // 5. Trigger CH (Closed Hat - chokes OH)
    const chStep = drumSteps.CH?.[step];
    if (chStep?.active && this.isTrackAudible('CH')) {
      this.triggerCH(time, drumParams.CH, chStep);
    }

    // 6. Trigger OH (Open Hat)
    const ohStep = drumSteps.OH?.[step];
    if (ohStep?.active && this.isTrackAudible('OH')) {
      this.triggerOH(time, drumParams.OH, ohStep);
    }

    // 7. Trigger CP (Hand Clap)
    const cpStep = drumSteps.CP?.[step];
    if (cpStep?.active && this.isTrackAudible('CP')) {
      this.triggerCP(time, drumParams.CP, cpStep);
    }

    // 8. Trigger TB-303 Acid Bassline
    const bStep = bassSteps?.[step];
    const nextStepIndex = (step + 1) % (this.currentPattern.length || 16);
    const nextBassStep = bassSteps?.[nextStepIndex];

    if (bStep?.active && this.isTrackAudible('BASS')) {
      const stepDuration = (60 / this.bpm / 4);
      this.trigger303Bass(time, bStep, bassParams, stepDuration, nextBassStep);
    } else {
      // If bass step is inactive, release gate smoothly
      this.scheduleBassGateRelease(time);
    }
  }

  // Sidechain Ducking VCA curve
  private triggerSidechain(time: number, depthPercent: number) {
    if (!this.ctx || !this.sidechainGain || depthPercent <= 0) return;
    const depth = (depthPercent / 100) * 0.85;
    const targetGain = 1.0 - depth;
    const releaseTime = (60 / this.bpm) * 0.4; // pump timed to beat

    this.sidechainGain.gain.cancelScheduledValues(time);
    this.sidechainGain.gain.setValueAtTime(1.0, time);
    this.sidechainGain.gain.linearRampToValueAtTime(targetGain, time + 0.01);
    this.sidechainGain.gain.exponentialRampToValueAtTime(1.0, time + releaseTime);
  }

  // --- TR DRUM SOUND GENERATORS ---

  // 1. BD (808/909 punch kick)
  public triggerBD(time: number, params: DrumTrackParams, step?: DrumStep) {
    if (!this.ctx) return;
    const kickVolumeBoost = 1.4; // +40% kick presence
    const level = (params.level / 100) * (step?.accent ? 1.5 : 1.15) * kickVolumeBoost;
    const tuneMod = (params.tune - 50) / 50; // -1 to +1
    const decayMod = params.decay / 100; // 0 to 1
    const driveAmount = params.drive / 100;
    const attackAmount = params.attack / 100;

    // Body Oscillator
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();

    const startFreq = 160 + tuneMod * 60 + attackAmount * 80;
    const endFreq = 42 + tuneMod * 12;
    const decayDuration = 0.15 + decayMod * 0.65;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.05 + attackAmount * 0.02);

    oscGain.gain.setValueAtTime(0, time);
    oscGain.gain.linearRampToValueAtTime(1.2 * level, time + 0.003);
    oscGain.gain.exponentialRampToValueAtTime(0.001, time + decayDuration);

    // Punch transient click
    const clickOsc = this.ctx.createOscillator();
    const clickGain = this.ctx.createGain();
    const clickFilter = this.ctx.createBiquadFilter();

    clickFilter.type = 'bandpass';
    clickFilter.frequency.setValueAtTime(1200 + attackAmount * 1800, time);
    clickFilter.Q.setValueAtTime(3.0, time);

    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(800, time);
    clickOsc.frequency.exponentialRampToValueAtTime(60, time + 0.025);

    clickGain.gain.setValueAtTime(0.6 * level * (0.3 + attackAmount * 0.7), time);
    clickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.025);

    clickOsc.connect(clickFilter);
    clickFilter.connect(clickGain);

    // Overdrive saturation for kick punch
    const kickDrive = this.ctx.createWaveShaper();
    kickDrive.curve = this.makeDistortionCurve(driveAmount * 0.6);

    // Post-drive +40% kick output boost (avoids waveshaper clipping)
    const kickOutputGain = this.ctx.createGain();
    kickOutputGain.gain.setValueAtTime(1.4, time);

    osc.connect(oscGain);
    oscGain.connect(kickDrive);
    clickGain.connect(kickDrive);

    kickDrive.connect(kickOutputGain);
    kickOutputGain.connect(this.sidechainGain!);

    osc.start(time);
    osc.stop(time + decayDuration + 0.05);
    clickOsc.start(time);
    clickOsc.stop(time + 0.03);
  }

  // 2. SD (Snare Drum - dual tone + noise snappy wire)
  public triggerSD(time: number, params: DrumTrackParams, step?: DrumStep) {
    if (!this.ctx) return;
    const level = (params.level / 100) * (step?.accent ? 1.25 : 1.0);
    const tuneMod = (params.tune - 50) / 50;
    const decayDuration = 0.08 + (params.decay / 100) * 0.35;
    const snappy = params.attack / 100; // Attack param controls snappy wire mix
    const driveAmount = params.drive / 100;

    // Body tones (TR-808/909 dual oscillators ~180Hz & 330Hz)
    const toneOsc1 = this.ctx.createOscillator();
    const toneOsc2 = this.ctx.createOscillator();
    const toneGain = this.ctx.createGain();

    toneOsc1.type = 'triangle';
    toneOsc2.type = 'sine';
    const fundamental = 175 + tuneMod * 60;
    toneOsc1.frequency.setValueAtTime(fundamental, time);
    toneOsc1.frequency.exponentialRampToValueAtTime(fundamental * 0.7, time + 0.06);
    toneOsc2.frequency.setValueAtTime(fundamental * 1.95, time);
    toneOsc2.frequency.exponentialRampToValueAtTime(fundamental * 1.3, time + 0.04);

    toneGain.gain.setValueAtTime(0.7 * level * (1 - snappy * 0.4), time);
    toneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

    toneOsc1.connect(toneGain);
    toneOsc2.connect(toneGain);

    // Noise wire snappy
    const noiseBuffer = this.generateNoiseBuffer(0.5);
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'highpass';
    noiseFilter.frequency.setValueAtTime(1400 + tuneMod * 500, time);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.85 * level * (0.3 + snappy * 0.7), time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + decayDuration);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);

    // Snare Mix
    const snareDrive = this.ctx.createWaveShaper();
    snareDrive.curve = this.makeDistortionCurve(driveAmount * 0.5);

    toneGain.connect(snareDrive);
    noiseGain.connect(snareDrive);

    snareDrive.connect(this.sidechainGain!);

    toneOsc1.start(time);
    toneOsc1.stop(time + 0.15);
    toneOsc2.start(time);
    toneOsc2.stop(time + 0.15);
    noiseSource.start(time);
    noiseSource.stop(time + decayDuration + 0.05);
  }

  // 3. Low Tom (LT)
  public triggerLT(time: number, params: DrumTrackParams, step?: DrumStep) {
    if (!this.ctx) return;
    const level = (params.level / 100) * (step?.accent ? 1.25 : 1.0);
    const tuneMod = (params.tune - 50) / 50;
    const decayDuration = 0.15 + (params.decay / 100) * 0.45;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const startFreq = 160 + tuneMod * 60;
    const endFreq = 75 + tuneMod * 25;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.07);

    gain.gain.setValueAtTime(0.8 * level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decayDuration);

    osc.connect(gain);
    gain.connect(this.sidechainGain!);

    osc.start(time);
    osc.stop(time + decayDuration + 0.05);
  }

  // 4. High Tom (HT)
  public triggerHT(time: number, params: DrumTrackParams, step?: DrumStep) {
    if (!this.ctx) return;
    const level = (params.level / 100) * (step?.accent ? 1.25 : 1.0);
    const tuneMod = (params.tune - 50) / 50;
    const decayDuration = 0.12 + (params.decay / 100) * 0.35;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const startFreq = 260 + tuneMod * 80;
    const endFreq = 140 + tuneMod * 40;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + 0.06);

    gain.gain.setValueAtTime(0.8 * level, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + decayDuration);

    osc.connect(gain);
    gain.connect(this.sidechainGain!);

    osc.start(time);
    osc.stop(time + decayDuration + 0.05);
  }

  // 5. Closed Hi-Hat (CH) - Metallic 6-Oscillator 808 formula & Chokes OH
  public triggerCH(time: number, params: DrumTrackParams, step?: DrumStep) {
    if (!this.ctx) return;
    // Choke open hat if ringing!
    if (this.activeOpenHatGain) {
      this.activeOpenHatGain.gain.cancelScheduledValues(time);
      this.activeOpenHatGain.gain.exponentialRampToValueAtTime(0.001, time + 0.015);
      this.activeOpenHatGain = null;
    }

    const level = (params.level / 100) * (step?.accent ? 1.3 : 1.0);
    const decayDuration = 0.03 + (params.decay / 100) * 0.12;
    const tuneMod = (params.tune - 50) / 50;

    this.playMetallicHats(time, decayDuration, 7000 + tuneMod * 2500, level);
  }

  // 6. Open Hi-Hat (OH)
  public triggerOH(time: number, params: DrumTrackParams, step?: DrumStep) {
    if (!this.ctx) return;
    const level = (params.level / 100) * (step?.accent ? 1.3 : 1.0);
    const decayDuration = 0.2 + (params.decay / 100) * 0.75;
    const tuneMod = (params.tune - 50) / 50;

    const hatGain = this.playMetallicHats(time, decayDuration, 6500 + tuneMod * 2000, level);
    this.activeOpenHatGain = hatGain;
  }

  // 808 Metallic cluster synthesizer
  private playMetallicHats(
    time: number,
    decayDuration: number,
    filterFreq: number,
    level: number
  ): GainNode {
    const freqs = [245, 306, 384, 422, 516, 540];
    const hatMixer = this.ctx!.createGain();
    const hatVCA = this.ctx!.createGain();

    const hpFilter = this.ctx!.createBiquadFilter();
    hpFilter.type = 'highpass';
    hpFilter.frequency.setValueAtTime(filterFreq, time);

    const bpFilter = this.ctx!.createBiquadFilter();
    bpFilter.type = 'bandpass';
    bpFilter.frequency.setValueAtTime(filterFreq * 1.3, time);
    bpFilter.Q.setValueAtTime(1.5, time);

    const oscs: OscillatorNode[] = [];
    for (const f of freqs) {
      const osc = this.ctx!.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, time);
      osc.connect(hatMixer);
      osc.start(time);
      osc.stop(time + decayDuration + 0.05);
      oscs.push(osc);
    }

    hatMixer.connect(hpFilter);
    hpFilter.connect(bpFilter);
    bpFilter.connect(hatVCA);

    hatVCA.gain.setValueAtTime(0, time);
    hatVCA.gain.linearRampToValueAtTime(0.4 * level, time + 0.002);
    hatVCA.gain.exponentialRampToValueAtTime(0.0008, time + decayDuration);

    hatVCA.connect(this.sidechainGain!);

    return hatVCA;
  }

  // 7. CP (Hand Clap - 808 multi-burst pulse sequence + gated decay)
  public triggerCP(time: number, params: DrumTrackParams, step?: DrumStep) {
    if (!this.ctx) return;
    const level = (params.level / 100) * (step?.accent ? 1.25 : 1.0);
    const decayDuration = 0.08 + (params.decay / 100) * 0.3;
    const toneMod = (params.attack - 50) / 50;

    const noiseBuffer = this.generateNoiseBuffer(0.5);
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100 + toneMod * 600, time);
    filter.Q.setValueAtTime(1.8, time);

    const gain = this.ctx.createGain();

    // 808 4-burst envelope (11ms intervals)
    const burstTime = 0.011;
    gain.gain.setValueAtTime(0, time);
    gain.gain.setValueAtTime(0.7 * level, time);
    gain.gain.exponentialRampToValueAtTime(0.01, time + burstTime * 0.8);

    gain.gain.setValueAtTime(0.75 * level, time + burstTime);
    gain.gain.exponentialRampToValueAtTime(0.01, time + burstTime * 1.8);

    gain.gain.setValueAtTime(0.8 * level, time + burstTime * 2);
    gain.gain.exponentialRampToValueAtTime(0.01, time + burstTime * 2.8);

    gain.gain.setValueAtTime(0.9 * level, time + burstTime * 3);
    gain.gain.exponentialRampToValueAtTime(0.001, time + burstTime * 3 + decayDuration);

    noiseSource.connect(filter);
    filter.connect(gain);
    gain.connect(this.sidechainGain!);

    noiseSource.start(time);
    noiseSource.stop(time + burstTime * 3 + decayDuration + 0.05);
  }

  // --- TB-303 ACID BASSLINE SYNTHESIZER ENGINE ---
  public trigger303Bass(
    time: number,
    step: BassStep,
    params: BassSynthParams,
    stepDuration: number,
    nextStep?: BassStep
  ) {
    if (!this.ctx) return;
    const targetFreq = noteToFreq(step.note, step.octaveOffset + params.octave) * Math.pow(2, params.tuning / 12);
    const isAccented = step.accent;
    const isSlide = step.slide;
    const isLegato = this.bassIsGateOpen && this.bassOsc;

    const accentGainBoost = isAccented ? 1.0 + (params.accent / 100) * 0.45 : 1.0;
    const accentCutoffBoost = isAccented ? 1.0 + (params.accent / 100) * 0.6 : 1.0;
    const accentDecayTighten = isAccented ? 0.85 : 1.0;

    const gateDuration = stepDuration * (step.gateLength || 0.85);
    const filterDecayDuration = params.decay * accentDecayTighten;

    // Cutoff and resonance calculations
    const baseCutoff = params.cutoff;
    const envModDepth = (params.envMod / 100) * 5500 * accentCutoffBoost;
    const maxFilterFreq = Math.min(16000, baseCutoff + envModDepth);
    const resonanceQ = Math.min(26, params.resonance * (isAccented ? 1.3 : 1.0));

    if (isLegato && isSlide) {
      // TB-303 LEGATO SLIDE: Glide frequency smoothly to new note without re-triggering attack
      const slideDuration = Math.max(0.04, Math.min(0.25, params.slideTime));
      this.bassOsc!.frequency.cancelScheduledValues(time);
      this.bassOsc!.frequency.setValueAtTime(this.bassLastFreq, time);
      this.bassOsc!.frequency.exponentialRampToValueAtTime(targetFreq, time + slideDuration);
      this.bassLastFreq = targetFreq;

      // Extend filter envelope & gate for slide
      if (this.bassFilter1 && this.bassFilter2 && this.bassGain) {
        this.bassFilter1.frequency.cancelScheduledValues(time);
        this.bassFilter2.frequency.cancelScheduledValues(time);

        this.bassFilter1.frequency.setValueAtTime(maxFilterFreq * 0.8, time);
        this.bassFilter1.frequency.exponentialRampToValueAtTime(baseCutoff, time + filterDecayDuration);
        this.bassFilter2.frequency.setValueAtTime(maxFilterFreq * 0.8, time);
        this.bassFilter2.frequency.exponentialRampToValueAtTime(baseCutoff, time + filterDecayDuration);

        this.bassGain.gain.cancelScheduledValues(time);
        this.bassGain.gain.setValueAtTime((params.level / 100) * accentGainBoost * 0.75, time);
        this.bassGain.gain.setValueAtTime((params.level / 100) * accentGainBoost * 0.75, time + gateDuration);
      }
    } else {
      // Re-trigger new 303 note
      this.releaseBassVoice(time);

      const osc = this.ctx.createOscillator();
      osc.type = params.waveform; // 'sawtooth' or 'square'
      osc.frequency.setValueAtTime(targetFreq, time);
      this.bassLastFreq = targetFreq;

      // 2-Stage Cascaded Diode-Ladder simulation filter (24dB/oct resonant slope)
      const f1 = this.ctx.createBiquadFilter();
      const f2 = this.ctx.createBiquadFilter();
      f1.type = 'lowpass';
      f2.type = 'lowpass';
      f1.Q.setValueAtTime(resonanceQ * 0.7, time);
      f2.Q.setValueAtTime(resonanceQ * 0.7, time);

      // TB-303 Filter Envelope Squelch
      f1.frequency.setValueAtTime(baseCutoff, time);
      f1.frequency.linearRampToValueAtTime(maxFilterFreq, time + 0.004); // ultra-fast attack snap
      f1.frequency.exponentialRampToValueAtTime(baseCutoff, time + filterDecayDuration);

      f2.frequency.setValueAtTime(baseCutoff, time);
      f2.frequency.linearRampToValueAtTime(maxFilterFreq, time + 0.004);
      f2.frequency.exponentialRampToValueAtTime(baseCutoff, time + filterDecayDuration);

      // VCA Gain Envelope
      const gain = this.ctx.createGain();
      const baseLevel = (params.level / 100) * 0.75 * accentGainBoost;

      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(baseLevel, time + 0.003);

      if (isSlide || (nextStep && nextStep.active && nextStep.slide)) {
        // Hold gate open for potential upcoming slide
        gain.gain.setValueAtTime(baseLevel, time + gateDuration);
      } else {
        gain.gain.setValueAtTime(baseLevel, time + gateDuration - 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, time + gateDuration + 0.02);
      }

      // TB-303 Acid Overdrive Saturation
      const acidDrive = this.ctx.createWaveShaper();
      acidDrive.curve = this.makeDistortionCurve((params.drive / 100) * 0.85);

      // Sidechain ducking send
      const sidechainSendGain = this.ctx.createGain();
      sidechainSendGain.gain.setValueAtTime(params.sidechainSend / 100, time);

      // Routing
      osc.connect(f1);
      f1.connect(f2);
      f2.connect(gain);
      gain.connect(acidDrive);

      acidDrive.connect(this.sidechainGain!);
      if (this.delaySendGain) acidDrive.connect(this.delaySendGain);
      if (this.reverbSendGain) acidDrive.connect(this.reverbSendGain);

      osc.start(time);

      this.bassOsc = osc;
      this.bassFilter1 = f1;
      this.bassFilter2 = f2;
      this.bassGain = gain;
      this.bassDrive = acidDrive;
      this.bassIsGateOpen = true;
    }
  }

  private scheduleBassGateRelease(time: number) {
    if (this.bassGain && this.bassIsGateOpen) {
      this.bassGain.gain.cancelScheduledValues(time);
      this.bassGain.gain.setValueAtTime(this.bassGain.gain.value || 0.1, time);
      this.bassGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.02);
      this.bassIsGateOpen = false;
    }
  }

  private releaseBassVoice(time?: number) {
    const t = time ?? (this.ctx ? this.ctx.currentTime : 0);
    if (this.bassOsc) {
      try {
        this.bassOsc.stop(t + 0.05);
      } catch {
        // already stopped
      }
      this.bassOsc = null;
    }
    this.bassFilter1 = null;
    this.bassFilter2 = null;
    this.bassGain = null;
    this.bassIsGateOpen = false;
  }

  // Live trigger pad for finger drumming / previewing sounds
  public previewVoice(track: TrackId, noteOrStep?: string) {
    this.init();
    if (this.ctx && (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted')) {
      this.ctx.resume().catch(() => {});
    }
    audioUnlocker.unlock(this.ctx);

    if (!this.ctx || !this.currentPattern) return;
    const now = this.ctx.currentTime;
    const { drumParams, bassParams } = this.currentPattern;

    if (track === 'BD') this.triggerBD(now, drumParams.BD);
    else if (track === 'SD') this.triggerSD(now, drumParams.SD);
    else if (track === 'LT') this.triggerLT(now, drumParams.LT);
    else if (track === 'HT') this.triggerHT(now, drumParams.HT);
    else if (track === 'CH') this.triggerCH(now, drumParams.CH);
    else if (track === 'OH') this.triggerOH(now, drumParams.OH);
    else if (track === 'CP') this.triggerCP(now, drumParams.CP);
    else if (track === 'BASS') {
      const dummyStep: BassStep = {
        active: true,
        note: noteOrStep || 'C2',
        midiNote: 36,
        octaveOffset: 0,
        accent: false,
        slide: false,
        gateLength: 0.85,
      };
      this.trigger303Bass(now, dummyStep, bassParams, 0.4);
    }
  }

  // Generate / Cache White Noise Buffer
  private generateNoiseBuffer(duration = 1.0): AudioBuffer {
    if (!this.ctx) return {} as AudioBuffer;
    if (this.cachedNoiseBuffer && this.cachedNoiseBuffer.duration >= duration) {
      return this.cachedNoiseBuffer;
    }
    const bufferSize = Math.floor(this.ctx.sampleRate * Math.max(1.0, duration));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    this.cachedNoiseBuffer = buffer;
    return buffer;
  }

  // --- AUDIO VISUALIZER ACCESSORS ---
  public getVisualizerData(): { timeDomain: Uint8Array; frequency: Uint8Array } | null {
    if (!this.analyser) return null;
    const timeDomain = new Uint8Array(this.analyser.fftSize);
    const frequency = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteTimeDomainData(timeDomain);
    this.analyser.getByteFrequencyData(frequency);
    return { timeDomain, frequency };
  }

  // --- MP3 RECORDING ENGINE ---
  public startRecording() {
    this.init();
    if (!this.analyser || !this.ctx || this.isRecording) return;

    try {
      this.mp3Recorder.start(this.analyser, this.ctx);
      this.isRecording = true;
      if (this.onRecordingStateChange) this.onRecordingStateChange(true);
    } catch (e) {
      console.error('Failed to start MP3 recorder:', e);
    }
  }

  public async stopRecording() {
    if (!this.isRecording) return;
    this.isRecording = false;
    if (this.onRecordingStateChange) this.onRecordingStateChange(false);

    try {
      await this.mp3Recorder.stop();
    } catch (e) {
      console.error('Failed to stop MP3 recorder:', e);
    }
  }

  public async toggleRecording() {
    if (this.isRecording) {
      await this.stopRecording();
    } else {
      this.startRecording();
    }
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }

  public getIsRecording(): boolean {
    return this.isRecording;
  }
}

export const synth = new SynthEngine();
