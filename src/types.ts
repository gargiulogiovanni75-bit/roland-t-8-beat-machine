export type TrackId = 'BD' | 'SD' | 'LT' | 'HT' | 'CH' | 'OH' | 'CP' | 'BASS';

export type WaveformType = 'sawtooth' | 'square';

export interface DrumTrackParams {
  tune: number;     // 0 - 100 (relative pitch)
  decay: number;    // 0 - 100 (envelope decay)
  level: number;    // 0 - 100 (volume)
  attack: number;   // 0 - 100 (snap / attack / snappy / tone depending on voice)
  drive: number;    // 0 - 100 (distortion / saturation)
  pan?: number;     // -50 to +50
}

export interface BassSynthParams {
  cutoff: number;       // 20 - 8000 Hz
  resonance: number;    // 0.1 - 24
  envMod: number;       // 0 - 100%
  decay: number;        // 0.05 - 2.5s
  accent: number;       // 0 - 100% (accent intensity)
  drive: number;        // 0 - 100% (tube/acid saturation)
  waveform: WaveformType;
  octave: number;       // -2 to +2
  tuning: number;       // -12 to +12 semitones
  slideTime: number;    // 0.04 to 0.25s
  level: number;        // 0 - 100%
  sidechainSend: number;// 0 - 100%
}

export interface DrumStep {
  active: boolean;
  accent: boolean;
  subStep: number;      // 1 = normal, 2 = 2-ratchet flam, 3 = 3-roll, 4 = 4-roll
  probability: number;  // 0 - 100%
}

export interface BassStep {
  active: boolean;
  note: string;         // e.g., 'C2', 'D#2', 'G2'
  midiNote: number;     // e.g., 36 for C2
  octaveOffset: number; // -2, -1, 0, 1, 2
  accent: boolean;
  slide: boolean;
  gateLength: number;   // 0.2 - 1.0 (fraction of step)
}

export interface MasterFxParams {
  masterVolume: number;     // 0 - 100%
  masterFilter: number;     // -100 (LP) to 0 (bypass) to +100 (HP)
  overdrive: number;        // 0 - 100%
  delayTime: string;        // '1/16', '1/8', '1/8d', '1/4', '1/4d'
  delayFeedback: number;    // 0 - 90%
  delaySend: number;        // 0 - 100%
  reverbSize: number;       // 0 - 100%
  reverbDecay: number;      // 0.5 - 5s
  reverbSend: number;       // 0 - 100%
  sidechainDepth: number;   // 0 - 100% (ducking triggered by BD)
}

export interface Pattern {
  id: string;
  name: string;
  genre: string;
  bpm: number;
  shuffle: number;          // 0 - 75%
  length: number;           // 16 or 32 steps
  drumParams: Record<Exclude<TrackId, 'BASS'>, DrumTrackParams>;
  bassParams: BassSynthParams;
  masterFx: MasterFxParams;
  drumSteps: Record<Exclude<TrackId, 'BASS'>, DrumStep[]>;
  bassSteps: BassStep[];
}

export type SequencerMode = 'TR_REC' | 'INST_PLAY' | 'STEP_LOOP' | 'MUTE_SOLO' | 'KEYBOARD';

export interface PlaybackState {
  isPlaying: boolean;
  currentStep: number;
  currentBar: number;
  tempo: number;
  swing: number;
}
