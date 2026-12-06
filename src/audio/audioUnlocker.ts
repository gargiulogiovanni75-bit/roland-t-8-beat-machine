// iOS Safari & Mobile Audio Unlocker
// Bypasses iOS physical Silent Switch / Ringer mute by triggering an HTML5 Audio element in Playback mode,
// and ensures AudioContext is resumed synchronously inside direct user gestures.

class MobileAudioUnlocker {
  private isUnlocked = false;
  private dummyAudio: HTMLAudioElement | null = null;

  // Short 0.05s silent WAV base64
  private static SILENT_WAV_BASE64 =
    'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  constructor() {
    if (typeof window !== 'undefined') {
      this.bindAutoUnlock();
    }
  }

  private bindAutoUnlock() {
    const events = ['touchstart', 'touchend', 'pointerdown', 'mousedown', 'keydown', 'click'];
    const handler = () => {
      this.unlock();
      if (this.isUnlocked) {
        events.forEach((ev) => window.removeEventListener(ev, handler, true));
      }
    };

    events.forEach((ev) => {
      window.addEventListener(ev, handler, { capture: true, passive: true });
    });
  }

  public unlock(ctx?: AudioContext | null): void {
    // 1. Resume AudioContext synchronously
    if (ctx) {
      if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
        ctx.resume().catch(() => {});
      }
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(ctx.destination);
        source.start(0);
      } catch {
        // ignore
      }
    }

    // 2. Play HTML5 Audio element to switch iOS AVAudioSession from Ambient to Playback
    // This allows audio to sound through iPhone speakers even if the hardware Ring/Silent switch is ON!
    try {
      if (!this.dummyAudio) {
        const audio = document.createElement('audio');
        audio.setAttribute('playsinline', 'true');
        audio.setAttribute('webkit-playsinline', 'true');
        audio.setAttribute('x-webkit-airplay', 'deny');
        audio.preload = 'auto';
        audio.src = MobileAudioUnlocker.SILENT_WAV_BASE64;
        audio.volume = 0.01;
        this.dummyAudio = audio;
      }

      const playPromise = this.dummyAudio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            this.isUnlocked = true;
            if (this.dummyAudio) {
              this.dummyAudio.pause();
              this.dummyAudio.currentTime = 0;
            }
          })
          .catch(() => {
            // Ignored until direct gesture
          });
      }
    } catch {
      // ignore
    }
  }

  public getStatus(): boolean {
    return this.isUnlocked;
  }
}

export const audioUnlocker = new MobileAudioUnlocker();
