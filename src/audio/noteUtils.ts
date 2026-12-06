export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;

// MIDI range for TB-303 (C1 = 24 / 32.7Hz, C4 = 60 / 261.6Hz)
export const MIN_BASS_MIDI = 24;
export const MAX_BASS_MIDI = 60;

/**
 * Converts a note string like 'C2', 'F#3' to its MIDI note number.
 * Standard tuning: C2 = 36, C3 = 48, A4 = 69.
 */
export function noteToMidi(note: string): number {
  const match = note.match(/^([A-G]#?)(-?\d+)$/);
  if (!match) return 36; // Default to C2
  const name = match[1];
  const oct = parseInt(match[2], 10);
  const idx = NOTE_NAMES.indexOf(name as typeof NOTE_NAMES[number]);
  if (idx === -1) return 36;
  return (oct + 1) * 12 + idx;
}

/**
 * Converts a MIDI number back to note string like 'C2', 'C#2', 'D2'.
 */
export function midiToNote(midi: number): string {
  const clamped = Math.max(MIN_BASS_MIDI, Math.min(MAX_BASS_MIDI, midi));
  const oct = Math.floor(clamped / 12) - 1;
  const name = NOTE_NAMES[((clamped % 12) + 12) % 12];
  return `${name}${oct}`;
}

/**
 * Shifts a note by a given number of semitones (+1 for higher/sharper, -1 for lower/deeper).
 */
export function shiftNoteSemitones(currentNote: string, semitones: number): { note: string; midi: number } {
  const currentMidi = noteToMidi(currentNote);
  const targetMidi = Math.max(MIN_BASS_MIDI, Math.min(MAX_BASS_MIDI, currentMidi + semitones));
  return {
    note: midiToNote(targetMidi),
    midi: targetMidi,
  };
}
