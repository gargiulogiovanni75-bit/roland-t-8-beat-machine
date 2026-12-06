import { BassStep, DrumStep, DrumTrackParams, Pattern, TrackId } from '../types';

export const DEFAULT_DRUM_PARAMS: Record<Exclude<TrackId, 'BASS'>, DrumTrackParams> = {
  BD: { tune: 50, decay: 65, level: 90, attack: 75, drive: 30, pan: 0 },
  SD: { tune: 50, decay: 50, level: 85, attack: 70, drive: 20, pan: 0 },
  LT: { tune: 45, decay: 55, level: 75, attack: 50, drive: 0, pan: -20 },
  HT: { tune: 65, decay: 50, level: 75, attack: 50, drive: 0, pan: 20 },
  CH: { tune: 55, decay: 35, level: 80, attack: 50, drive: 0, pan: -10 },
  OH: { tune: 55, decay: 70, level: 80, attack: 50, drive: 0, pan: 10 },
  CP: { tune: 50, decay: 50, level: 85, attack: 60, drive: 15, pan: 0 },
};

export const createEmptyDrumSteps = (length = 16): Record<Exclude<TrackId, 'BASS'>, DrumStep[]> => ({
  BD: Array.from({ length }, () => ({ active: false, accent: false, subStep: 1, probability: 100 })),
  SD: Array.from({ length }, () => ({ active: false, accent: false, subStep: 1, probability: 100 })),
  LT: Array.from({ length }, () => ({ active: false, accent: false, subStep: 1, probability: 100 })),
  HT: Array.from({ length }, () => ({ active: false, accent: false, subStep: 1, probability: 100 })),
  CH: Array.from({ length }, () => ({ active: false, accent: false, subStep: 1, probability: 100 })),
  OH: Array.from({ length }, () => ({ active: false, accent: false, subStep: 1, probability: 100 })),
  CP: Array.from({ length }, () => ({ active: false, accent: false, subStep: 1, probability: 100 })),
});

export const createEmptyBassSteps = (length = 16): BassStep[] =>
  Array.from({ length }, () => ({
    active: false,
    note: 'C2',
    midiNote: 36,
    octaveOffset: 0,
    accent: false,
    slide: false,
    gateLength: 0.85,
  }));

// Helper to quickly create steps from shorthand array
function makeDrumSteps(hits: number[], accents: number[] = [], length = 16): DrumStep[] {
  return Array.from({ length }, (_, i) => ({
    active: hits.includes(i),
    accent: accents.includes(i),
    subStep: 1,
    probability: 100,
  }));
}

export const PRESET_PATTERNS: Pattern[] = [
  // 1. Acid Horizon
  {
    id: 'p1',
    name: 'Acid Horizon',
    genre: 'Acid Techno',
    bpm: 132,
    shuffle: 10,
    length: 16,
    drumParams: {
      BD: { tune: 52, decay: 70, level: 95, attack: 85, drive: 40, pan: 0 },
      SD: { tune: 48, decay: 55, level: 85, attack: 75, drive: 25, pan: 0 },
      LT: { tune: 40, decay: 60, level: 70, attack: 50, drive: 10, pan: -20 },
      HT: { tune: 65, decay: 50, level: 70, attack: 50, drive: 10, pan: 20 },
      CH: { tune: 60, decay: 30, level: 82, attack: 50, drive: 0, pan: -10 },
      OH: { tune: 60, decay: 75, level: 82, attack: 50, drive: 0, pan: 10 },
      CP: { tune: 50, decay: 60, level: 90, attack: 65, drive: 20, pan: 0 },
    },
    bassParams: {
      cutoff: 650,
      resonance: 16,
      envMod: 75,
      decay: 0.28,
      accent: 85,
      drive: 55,
      waveform: 'sawtooth',
      octave: 0,
      tuning: 0,
      slideTime: 0.08,
      level: 90,
      sidechainSend: 60,
    },
    masterFx: {
      masterVolume: 88,
      masterFilter: 0,
      overdrive: 25,
      delayTime: '1/8d',
      delayFeedback: 35,
      delaySend: 30,
      reverbSize: 40,
      reverbDecay: 1.8,
      reverbSend: 20,
      sidechainDepth: 65,
    },
    drumSteps: {
      BD: makeDrumSteps([0, 4, 8, 12], [0, 8]),
      SD: makeDrumSteps([4, 12], [12]),
      LT: makeDrumSteps([14]),
      HT: makeDrumSteps([6]),
      CH: makeDrumSteps([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], [2, 6, 10, 14]),
      OH: makeDrumSteps([2, 6, 10, 14]),
      CP: makeDrumSteps([4, 12, 15], [4, 12]),
    },
    bassSteps: [
      { active: true, note: 'C2', midiNote: 36, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'D#2', midiNote: 39, octaveOffset: 0, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'F2', midiNote: 41, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'C2', midiNote: 36, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'C3', midiNote: 48, octaveOffset: 1, accent: true, slide: true, gateLength: 1.0 },
      { active: true, note: 'A#2', midiNote: 46, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'G2', midiNote: 43, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'C2', midiNote: 36, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'D#2', midiNote: 39, octaveOffset: 0, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'D2', midiNote: 38, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'G2', midiNote: 43, octaveOffset: 0, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'A#2', midiNote: 46, octaveOffset: 0, accent: true, slide: true, gateLength: 1.0 },
      { active: true, note: 'C3', midiNote: 48, octaveOffset: 1, accent: false, slide: false, gateLength: 0.85 },
    ],
  },

  // 2. Cyberpunk 2088
  {
    id: 'p2',
    name: 'Cyberpunk 2088',
    genre: 'Darksynth / Industrial',
    bpm: 128,
    shuffle: 0,
    length: 16,
    drumParams: {
      BD: { tune: 45, decay: 75, level: 98, attack: 90, drive: 60, pan: 0 },
      SD: { tune: 55, decay: 60, level: 90, attack: 80, drive: 40, pan: 0 },
      LT: { tune: 35, decay: 70, level: 75, attack: 60, drive: 30, pan: -30 },
      HT: { tune: 70, decay: 45, level: 75, attack: 60, drive: 30, pan: 30 },
      CH: { tune: 65, decay: 25, level: 85, attack: 60, drive: 20, pan: -15 },
      OH: { tune: 65, decay: 80, level: 80, attack: 60, drive: 20, pan: 15 },
      CP: { tune: 45, decay: 65, level: 95, attack: 75, drive: 35, pan: 0 },
    },
    bassParams: {
      cutoff: 450,
      resonance: 18,
      envMod: 85,
      decay: 0.22,
      accent: 95,
      drive: 75,
      waveform: 'square',
      octave: 0,
      tuning: 0,
      slideTime: 0.09,
      level: 95,
      sidechainSend: 70,
    },
    masterFx: {
      masterVolume: 90,
      masterFilter: 0,
      overdrive: 45,
      delayTime: '1/16',
      delayFeedback: 45,
      delaySend: 35,
      reverbSize: 50,
      reverbDecay: 2.2,
      reverbSend: 25,
      sidechainDepth: 75,
    },
    drumSteps: {
      BD: makeDrumSteps([0, 4, 8, 12, 14], [0, 8, 14]),
      SD: makeDrumSteps([4, 12], [4, 12]),
      LT: makeDrumSteps([10, 11]),
      HT: makeDrumSteps([2, 3]),
      CH: makeDrumSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      OH: makeDrumSteps([6, 14]),
      CP: makeDrumSteps([4, 12, 14, 15], [12]),
    },
    bassSteps: [
      { active: true, note: 'E1', midiNote: 28, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'E1', midiNote: 28, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'E1', midiNote: 28, octaveOffset: -1, accent: true, slide: true, gateLength: 1.0 },
      { active: true, note: 'G1', midiNote: 31, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'E1', midiNote: 28, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'B1', midiNote: 35, octaveOffset: 0, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'D2', midiNote: 38, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'E1', midiNote: 28, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'E1', midiNote: 28, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'E1', midiNote: 28, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'G1', midiNote: 31, octaveOffset: -1, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'A1', midiNote: 33, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'A#1', midiNote: 34, octaveOffset: -1, accent: true, slide: true, gateLength: 1.0 },
      { active: true, note: 'B1', midiNote: 35, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'D2', midiNote: 38, octaveOffset: 0, accent: true, slide: true, gateLength: 1.0 },
      { active: true, note: 'E2', midiNote: 40, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
    ],
  },

  // 3. Chicago House 1988
  {
    id: 'p3',
    name: 'Chicago House 1988',
    genre: 'Classic House / Jack',
    bpm: 124,
    shuffle: 45,
    length: 16,
    drumParams: {
      BD: { tune: 55, decay: 60, level: 90, attack: 70, drive: 15, pan: 0 },
      SD: { tune: 52, decay: 45, level: 80, attack: 65, drive: 10, pan: 0 },
      LT: { tune: 50, decay: 50, level: 75, attack: 45, drive: 0, pan: -15 },
      HT: { tune: 65, decay: 45, level: 75, attack: 45, drive: 0, pan: 15 },
      CH: { tune: 50, decay: 40, level: 85, attack: 50, drive: 0, pan: -10 },
      OH: { tune: 50, decay: 65, level: 88, attack: 50, drive: 0, pan: 10 },
      CP: { tune: 52, decay: 50, level: 92, attack: 70, drive: 10, pan: 0 },
    },
    bassParams: {
      cutoff: 950,
      resonance: 10,
      envMod: 65,
      decay: 0.35,
      accent: 70,
      drive: 25,
      waveform: 'sawtooth',
      octave: 0,
      tuning: 0,
      slideTime: 0.07,
      level: 88,
      sidechainSend: 50,
    },
    masterFx: {
      masterVolume: 85,
      masterFilter: 0,
      overdrive: 15,
      delayTime: '1/8',
      delayFeedback: 25,
      delaySend: 20,
      reverbSize: 35,
      reverbDecay: 1.5,
      reverbSend: 30,
      sidechainDepth: 55,
    },
    drumSteps: {
      BD: makeDrumSteps([0, 4, 8, 12], [0, 8]),
      SD: makeDrumSteps([4, 12]),
      LT: makeDrumSteps([7, 15]),
      HT: makeDrumSteps([3, 11]),
      CH: makeDrumSteps([0, 2, 4, 6, 8, 10, 12, 14]),
      OH: makeDrumSteps([2, 6, 10, 14], [2, 10]),
      CP: makeDrumSteps([4, 12], [4, 12]),
    },
    bassSteps: [
      { active: true, note: 'A1', midiNote: 33, octaveOffset: 0, accent: true, slide: false, gateLength: 0.7 },
      { active: false, note: 'A1', midiNote: 33, octaveOffset: 0, accent: false, slide: false, gateLength: 0.7 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: 0, accent: false, slide: false, gateLength: 0.7 },
      { active: true, note: 'D2', midiNote: 38, octaveOffset: 0, accent: true, slide: true, gateLength: 1.0 },
      { active: false, note: 'A1', midiNote: 33, octaveOffset: 0, accent: false, slide: false, gateLength: 0.7 },
      { active: true, note: 'E2', midiNote: 40, octaveOffset: 0, accent: false, slide: false, gateLength: 0.7 },
      { active: true, note: 'A1', midiNote: 33, octaveOffset: 0, accent: true, slide: false, gateLength: 0.7 },
      { active: false, note: 'A1', midiNote: 33, octaveOffset: 0, accent: false, slide: false, gateLength: 0.7 },
      { active: true, note: 'G1', midiNote: 31, octaveOffset: 0, accent: true, slide: false, gateLength: 0.7 },
      { active: false, note: 'A1', midiNote: 33, octaveOffset: 0, accent: false, slide: false, gateLength: 0.7 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: 0, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'D2', midiNote: 38, octaveOffset: 0, accent: true, slide: false, gateLength: 0.7 },
      { active: false, note: 'A1', midiNote: 33, octaveOffset: 0, accent: false, slide: false, gateLength: 0.7 },
      { active: true, note: 'A1', midiNote: 33, octaveOffset: -1, accent: true, slide: false, gateLength: 0.7 },
      { active: false, note: 'A1', midiNote: 33, octaveOffset: 0, accent: false, slide: false, gateLength: 0.7 },
      { active: true, note: 'G2', midiNote: 43, octaveOffset: 1, accent: false, slide: false, gateLength: 0.7 },
    ],
  },

  // 4. Electro Funk 808
  {
    id: 'p4',
    name: 'Electro Funk 808',
    genre: 'Miami / Detroit Electro',
    bpm: 126,
    shuffle: 20,
    length: 16,
    drumParams: {
      BD: { tune: 38, decay: 90, level: 95, attack: 75, drive: 20, pan: 0 },
      SD: { tune: 55, decay: 50, level: 85, attack: 80, drive: 15, pan: 0 },
      LT: { tune: 42, decay: 60, level: 80, attack: 50, drive: 0, pan: -25 },
      HT: { tune: 68, decay: 50, level: 80, attack: 50, drive: 0, pan: 25 },
      CH: { tune: 58, decay: 30, level: 80, attack: 50, drive: 0, pan: -10 },
      OH: { tune: 58, decay: 70, level: 82, attack: 50, drive: 0, pan: 10 },
      CP: { tune: 48, decay: 55, level: 90, attack: 70, drive: 20, pan: 0 },
    },
    bassParams: {
      cutoff: 550,
      resonance: 14,
      envMod: 70,
      decay: 0.25,
      accent: 80,
      drive: 40,
      waveform: 'sawtooth',
      octave: 0,
      tuning: 0,
      slideTime: 0.08,
      level: 90,
      sidechainSend: 50,
    },
    masterFx: {
      masterVolume: 88,
      masterFilter: 0,
      overdrive: 20,
      delayTime: '1/8d',
      delayFeedback: 30,
      delaySend: 25,
      reverbSize: 45,
      reverbDecay: 1.6,
      reverbSend: 20,
      sidechainDepth: 60,
    },
    drumSteps: {
      BD: makeDrumSteps([0, 3, 6, 10, 12], [0, 10]),
      SD: makeDrumSteps([4, 12, 15], [4, 12]),
      LT: makeDrumSteps([8, 14]),
      HT: makeDrumSteps([2, 9]),
      CH: makeDrumSteps([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]),
      OH: makeDrumSteps([2, 8, 14]),
      CP: makeDrumSteps([4, 12]),
    },
    bassSteps: [
      { active: true, note: 'F1', midiNote: 29, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'F1', midiNote: 29, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'F1', midiNote: 29, octaveOffset: -1, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'G#1', midiNote: 32, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'F1', midiNote: 29, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'A#1', midiNote: 34, octaveOffset: -1, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'F1', midiNote: 29, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'D#2', midiNote: 39, octaveOffset: 0, accent: true, slide: true, gateLength: 1.0 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'F1', midiNote: 29, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'F1', midiNote: 29, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'G#1', midiNote: 32, octaveOffset: -1, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'A#1', midiNote: 34, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'F1', midiNote: 29, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
    ],
  },

  // 5. 90s Rave Acid
  {
    id: 'p5',
    name: '90s Rave Acid',
    genre: 'Oldschool Acid Rave',
    bpm: 140,
    shuffle: 5,
    length: 16,
    drumParams: {
      BD: { tune: 58, decay: 65, level: 98, attack: 85, drive: 35, pan: 0 },
      SD: { tune: 52, decay: 50, level: 85, attack: 75, drive: 20, pan: 0 },
      LT: { tune: 45, decay: 55, level: 70, attack: 50, drive: 0, pan: -20 },
      HT: { tune: 65, decay: 45, level: 70, attack: 50, drive: 0, pan: 20 },
      CH: { tune: 62, decay: 28, level: 82, attack: 50, drive: 0, pan: -10 },
      OH: { tune: 62, decay: 75, level: 88, attack: 50, drive: 0, pan: 10 },
      CP: { tune: 50, decay: 60, level: 92, attack: 70, drive: 25, pan: 0 },
    },
    bassParams: {
      cutoff: 1200,
      resonance: 22,
      envMod: 90,
      decay: 0.20,
      accent: 90,
      drive: 60,
      waveform: 'sawtooth',
      octave: 0,
      tuning: 0,
      slideTime: 0.08,
      level: 92,
      sidechainSend: 65,
    },
    masterFx: {
      masterVolume: 90,
      masterFilter: 0,
      overdrive: 30,
      delayTime: '1/8d',
      delayFeedback: 40,
      delaySend: 35,
      reverbSize: 55,
      reverbDecay: 2.0,
      reverbSend: 25,
      sidechainDepth: 70,
    },
    drumSteps: {
      BD: makeDrumSteps([0, 4, 8, 12], [0, 4, 8, 12]),
      SD: makeDrumSteps([4, 12]),
      LT: makeDrumSteps([14]),
      HT: makeDrumSteps([6]),
      CH: makeDrumSteps([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]),
      OH: makeDrumSteps([2, 6, 10, 14], [2, 6, 10, 14]),
      CP: makeDrumSteps([4, 12, 15], [4, 12]),
    },
    bassSteps: [
      { active: true, note: 'D2', midiNote: 38, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'D2', midiNote: 38, octaveOffset: 0, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'F2', midiNote: 41, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'G2', midiNote: 43, octaveOffset: 0, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'A2', midiNote: 45, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'D2', midiNote: 38, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'D3', midiNote: 50, octaveOffset: 1, accent: true, slide: true, gateLength: 1.0 },
      { active: true, note: 'C3', midiNote: 48, octaveOffset: 1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'D2', midiNote: 38, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'A2', midiNote: 45, octaveOffset: 0, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'F2', midiNote: 41, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: true, note: 'D2', midiNote: 38, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: -1, accent: true, slide: true, gateLength: 1.0 },
      { active: true, note: 'D2', midiNote: 38, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'F2', midiNote: 41, octaveOffset: 0, accent: true, slide: true, gateLength: 1.0 },
      { active: true, note: 'G#2', midiNote: 44, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
    ],
  },

  // 6. Deep Minimal Tech
  {
    id: 'p6',
    name: 'Deep Minimal Tech',
    genre: 'Berlin Minimal / Deep',
    bpm: 125,
    shuffle: 15,
    length: 16,
    drumParams: {
      BD: { tune: 42, decay: 75, level: 92, attack: 65, drive: 20, pan: 0 },
      SD: { tune: 48, decay: 40, level: 75, attack: 60, drive: 0, pan: 0 },
      LT: { tune: 38, decay: 65, level: 75, attack: 40, drive: 0, pan: -20 },
      HT: { tune: 60, decay: 50, level: 70, attack: 40, drive: 0, pan: 20 },
      CH: { tune: 52, decay: 30, level: 78, attack: 40, drive: 0, pan: -15 },
      OH: { tune: 52, decay: 60, level: 75, attack: 40, drive: 0, pan: 15 },
      CP: { tune: 48, decay: 45, level: 80, attack: 55, drive: 10, pan: 0 },
    },
    bassParams: {
      cutoff: 350,
      resonance: 8,
      envMod: 45,
      decay: 0.38,
      accent: 60,
      drive: 20,
      waveform: 'square',
      octave: 0,
      tuning: 0,
      slideTime: 0.08,
      level: 90,
      sidechainSend: 60,
    },
    masterFx: {
      masterVolume: 85,
      masterFilter: 0,
      overdrive: 10,
      delayTime: '1/8d',
      delayFeedback: 50,
      delaySend: 40,
      reverbSize: 60,
      reverbDecay: 2.5,
      reverbSend: 35,
      sidechainDepth: 65,
    },
    drumSteps: {
      BD: makeDrumSteps([0, 4, 8, 12], [0, 8]),
      SD: makeDrumSteps([4, 12]),
      LT: makeDrumSteps([6, 14]),
      HT: makeDrumSteps([10]),
      CH: makeDrumSteps([2, 6, 10, 14]),
      OH: makeDrumSteps([14]),
      CP: makeDrumSteps([4, 12]),
    },
    bassSteps: [
      { active: true, note: 'G1', midiNote: 31, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'G1', midiNote: 31, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'G1', midiNote: 31, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: false, note: 'G1', midiNote: 31, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'A#1', midiNote: 34, octaveOffset: -1, accent: true, slide: true, gateLength: 1.0 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
      { active: false, note: 'G1', midiNote: 31, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'F1', midiNote: 29, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'G1', midiNote: 31, octaveOffset: -1, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'G1', midiNote: 31, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'D2', midiNote: 38, octaveOffset: 0, accent: false, slide: true, gateLength: 1.0 },
      { active: true, note: 'C2', midiNote: 36, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'G1', midiNote: 31, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'G1', midiNote: 31, octaveOffset: 0, accent: true, slide: false, gateLength: 0.85 },
      { active: false, note: 'G1', midiNote: 31, octaveOffset: -1, accent: false, slide: false, gateLength: 0.85 },
      { active: true, note: 'F2', midiNote: 41, octaveOffset: 0, accent: false, slide: false, gateLength: 0.85 },
    ],
  },
];

// Generative algorithms for intelligent instant beat/acid generation!
export function generateRandomAcidBass(key = 'C', scaleType: 'minor' | 'dorian' | 'acid' = 'acid'): BassStep[] {
  const notesByScale: Record<string, string[]> = {
    minor: ['C', 'D', 'D#', 'F', 'G', 'G#', 'A#'],
    dorian: ['C', 'D', 'D#', 'F', 'G', 'A', 'A#'],
    acid: ['C', 'C#', 'D#', 'F', 'F#', 'G', 'A#'],
  };

  const pool = notesByScale[scaleType] || notesByScale.acid;
  const steps: BassStep[] = [];

  for (let i = 0; i < 16; i++) {
    // 70% chance of active step
    const active = Math.random() < 0.72;
    const noteName = pool[Math.floor(Math.random() * pool.length)];
    const octaveOffset = Math.random() < 0.25 ? 1 : Math.random() < 0.2 ? -1 : 0;
    const accent = Math.random() < 0.35;
    const slide = active && Math.random() < 0.3;

    steps.push({
      active,
      note: `${noteName}2`,
      midiNote: 36,
      octaveOffset,
      accent,
      slide,
      gateLength: slide ? 1.0 : 0.85,
    });
  }

  // Ensure downbeat has anchor root
  steps[0] = {
    active: true,
    note: `${key}2`,
    midiNote: 36,
    octaveOffset: 0,
    accent: true,
    slide: false,
    gateLength: 0.85,
  };

  return steps;
}

export function generateRandomBeat(style: 'techno' | 'house' | 'electro' | 'breakbeat'): Record<Exclude<TrackId, 'BASS'>, DrumStep[]> {
  const drumSteps = createEmptyDrumSteps(16);

  if (style === 'techno') {
    // 4 on the floor kick
    [0, 4, 8, 12].forEach((s) => {
      drumSteps.BD[s] = { active: true, accent: s === 0 || s === 8, subStep: 1, probability: 100 };
    });
    // Snare / Clap on 4, 12 + occasional ghost
    [4, 12].forEach((s) => {
      drumSteps.CP[s] = { active: true, accent: true, subStep: 1, probability: 100 };
    });
    if (Math.random() > 0.5) drumSteps.CP[15] = { active: true, accent: false, subStep: 1, probability: 80 };
    // Offbeat Open Hat + 16th closed hats
    [2, 6, 10, 14].forEach((s) => {
      drumSteps.OH[s] = { active: true, accent: true, subStep: 1, probability: 100 };
    });
    for (let i = 0; i < 16; i++) {
      if (![2, 6, 10, 14].includes(i)) {
        drumSteps.CH[i] = { active: Math.random() < 0.85, accent: false, subStep: 1, probability: 100 };
      }
    }
  } else if (style === 'electro') {
    // Syncopated electro kick
    [0, 3, 6, 10, 12].forEach((s) => {
      drumSteps.BD[s] = { active: true, accent: s === 0 || s === 10, subStep: 1, probability: 100 };
    });
    [4, 12, 15].forEach((s) => {
      drumSteps.SD[s] = { active: true, accent: s !== 15, subStep: 1, probability: 100 };
    });
    [2, 8, 14].forEach((s) => {
      drumSteps.OH[s] = { active: true, accent: true, subStep: 1, probability: 100 };
    });
    for (let i = 0; i < 16; i++) {
      drumSteps.CH[i] = { active: true, accent: i % 4 === 0, subStep: 1, probability: 100 };
    }
  } else {
    // House / Jack
    [0, 4, 8, 12].forEach((s) => {
      drumSteps.BD[s] = { active: true, accent: true, subStep: 1, probability: 100 };
    });
    [4, 12].forEach((s) => {
      drumSteps.CP[s] = { active: true, accent: true, subStep: 1, probability: 100 };
    });
    [2, 6, 10, 14].forEach((s) => {
      drumSteps.OH[s] = { active: true, accent: true, subStep: 1, probability: 100 };
    });
    [3, 7, 11, 15].forEach((s) => {
      drumSteps.LT[s] = { active: Math.random() < 0.6, accent: false, subStep: 1, probability: 100 };
    });
  }

  return drumSteps;
}
