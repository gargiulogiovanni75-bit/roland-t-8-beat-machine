import React from 'react';
import { BassSynthParams, DrumTrackParams, TrackId, WaveformType } from '../types';
import { InteractiveKnob } from './InteractiveKnob';
import { synth } from '../audio/synthEngine';
import { Activity, Flame, Music, Play, Sliders, Volume2, Zap } from 'lucide-react';

interface SoundEditorPanelProps {
  activeTrack: TrackId;
  drumParams: Record<Exclude<TrackId, 'BASS'>, DrumTrackParams>;
  bassParams: BassSynthParams;
  onDrumParamChange: (track: Exclude<TrackId, 'BASS'>, params: Partial<DrumTrackParams>) => void;
  onBassParamChange: (params: Partial<BassSynthParams>) => void;
  onParamTweak: (name: string, value: string) => void;
}

export const SoundEditorPanel: React.FC<SoundEditorPanelProps> = ({
  activeTrack,
  drumParams,
  bassParams,
  onDrumParamChange,
  onBassParamChange,
  onParamTweak,
}) => {
  const isBass = activeTrack === 'BASS';
  const currentDrum = isBass ? null : drumParams[activeTrack as Exclude<TrackId, 'BASS'>];

  // Specific descriptive label for the 'attack' param depending on the drum voice
  const getVoiceParamLabels = (track: TrackId) => {
    switch (track) {
      case 'BD':
        return { attack: 'ATTACK / SNAP', drive: 'DRIVE / CRUNCH' };
      case 'SD':
        return { attack: 'SNAPPY / WIRE', drive: 'BODY DRIVE' };
      case 'CP':
        return { attack: 'TONE / COLOR', drive: 'CRUNCH' };
      case 'CH':
      case 'OH':
        return { attack: 'COLOR', drive: 'DRIVE' };
      default:
        return { attack: 'ATTACK', drive: 'DRIVE' };
    }
  };

  const labels = getVoiceParamLabels(activeTrack);

  return (
    <div
      className={`w-full rounded-lg p-3 sm:p-4 shadow-xl select-none transition-all ${
        isBass
          ? 'bg-[#1A1A1A] border-2 border-orange-600/40 shadow-[0_0_15px_rgba(234,88,12,0.1)]'
          : 'bg-[#161616] border border-white/5'
      }`}
    >
      {/* Header bar of the active instrument sound designer */}
      <div
        className={`flex items-center justify-between pb-2 mb-3 border-b ${
          isBass ? 'border-orange-500/20' : 'border-white/5'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div
            className={`w-2 h-2 rounded-full ${
              isBass ? 'bg-orange-500 shadow-[0_0_8px_#f97316]' : 'bg-gray-400 shadow-[0_0_6px_rgba(255,255,255,0.4)]'
            }`}
          />
          <div>
            <h3
              className={`text-[10px] font-bold tracking-wider uppercase flex items-center gap-2 ${
                isBass ? 'text-orange-500' : 'text-gray-300'
              }`}
            >
              {isBass ? 'TB-303 ACID BASSLINE SYNTHESIZER' : `DRUM VOICE: ${activeTrack} PARAMETERS`}
              <span className="text-[8px] px-1 py-0.2 rounded bg-black text-gray-400 border border-white/10 font-mono">
                REAL-TIME DSP
              </span>
            </h3>
            <p className="text-[10px] text-gray-500">
              {isBass
                ? 'Iconic transistor diode-ladder filter with resonance squelch, accent snap & portamento slide'
                : 'Analog modeling TR synthesis controls'}
            </p>
          </div>
        </div>

        {/* Live Preview Button */}
        <button
          onClick={() => synth.previewVoice(activeTrack)}
          className="flex items-center gap-1.5 px-3 py-1 rounded bg-[#222222] hover:bg-[#333333] text-orange-400 text-[10px] uppercase font-bold border border-gray-700 hover:border-orange-500/50 shadow transition active:scale-95"
        >
          <Play className="w-3 h-3 fill-current" />
          <span>PREVIEW VOICE</span>
        </button>
      </div>

      {/* Sound Parameters Section */}
      {isBass ? (
        /* TB-303 DEDICATED SYNTHESIZER CONTROL PANEL */
        <div className="space-y-3">
          {/* Waveform and Octave Switch Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#111111] p-2.5 rounded border border-white/5">
            {/* Waveform Selector */}
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-bold text-gray-400 tracking-wider uppercase font-mono">
                WAVEFORM:
              </span>
              <div className="flex rounded overflow-hidden border border-gray-800 bg-black p-0.5">
                <button
                  onClick={() => {
                    onBassParamChange({ waveform: 'sawtooth' });
                    onParamTweak('303 WAVEFORM', 'SAWTOOTH');
                  }}
                  className={`px-3 py-0.5 text-[10px] font-bold rounded transition-all uppercase ${
                    bassParams.waveform === 'sawtooth'
                      ? 'bg-orange-600 text-black shadow-[0_0_8px_#f97316]'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  SAW
                </button>
                <button
                  onClick={() => {
                    onBassParamChange({ waveform: 'square' });
                    onParamTweak('303 WAVEFORM', 'SQUARE');
                  }}
                  className={`px-3 py-0.5 text-[10px] font-bold rounded transition-all uppercase ${
                    bassParams.waveform === 'square'
                      ? 'bg-orange-600 text-black shadow-[0_0_8px_#f97316]'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  SQUARE
                </button>
              </div>
            </div>

            {/* Octave Selector */}
            <div className="flex items-center gap-2">
              <span className="text-[9px] font-bold text-gray-400 tracking-wider uppercase font-mono">
                OCTAVE:
              </span>
              <div className="flex rounded overflow-hidden border border-gray-800 bg-black p-0.5">
                {[-2, -1, 0, 1, 2].map((oct) => (
                  <button
                    key={oct}
                    onClick={() => {
                      onBassParamChange({ octave: oct });
                      onParamTweak('303 OCTAVE', oct > 0 ? `+${oct}` : `${oct}`);
                    }}
                    className={`px-2 py-0.5 text-[10px] font-bold rounded transition-all ${
                      bassParams.octave === oct
                        ? 'bg-orange-600 text-black shadow-[0_0_8px_#f97316]'
                        : 'text-gray-400 hover:text-gray-200'
                    }`}
                  >
                    {oct > 0 ? `+${oct}` : oct}
                  </button>
                ))}
              </div>
            </div>

            {/* Sidechain & Level status badge */}
            <div className="flex items-center gap-2 text-[10px] text-gray-400 font-mono">
              <span className="flex items-center gap-1 text-orange-400 font-bold">
                <Flame className="w-3 h-3 text-orange-500" />
                ACID ENGINE ACTIVE
              </span>
            </div>
          </div>

          {/* TB-303 Iconic Rotary Controls */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-7 gap-2.5 py-1">
            {/* Cutoff */}
            <InteractiveKnob
              label="CUTOFF"
              value={bassParams.cutoff}
              min={30}
              max={6500}
              step={10}
              unit=" Hz"
              defaultValue={650}
              size="md"
              color="orange"
              onChange={(val) => {
                onBassParamChange({ cutoff: val });
                onParamTweak('303 CUTOFF', `${Math.round(val)} Hz`);
              }}
            />

            {/* Resonance */}
            <InteractiveKnob
              label="RESONANCE"
              value={bassParams.resonance}
              min={0.1}
              max={24}
              step={0.2}
              defaultValue={16}
              size="md"
              color="orange"
              onChange={(val) => {
                onBassParamChange({ resonance: val });
                onParamTweak('303 RESONANCE', `${(val).toFixed(1)}`);
              }}
            />

            {/* Env Mod */}
            <InteractiveKnob
              label="ENV MOD"
              value={bassParams.envMod}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={75}
              size="md"
              color="orange"
              onChange={(val) => {
                onBassParamChange({ envMod: val });
                onParamTweak('303 ENV MOD', `${val}%`);
              }}
            />

            {/* Decay */}
            <InteractiveKnob
              label="DECAY"
              value={bassParams.decay}
              min={0.05}
              max={2.0}
              step={0.01}
              unit="s"
              defaultValue={0.28}
              size="md"
              color="orange"
              onChange={(val) => {
                onBassParamChange({ decay: val });
                onParamTweak('303 DECAY', `${val.toFixed(2)}s`);
              }}
            />

            {/* Accent Intensity */}
            <InteractiveKnob
              label="ACCENT"
              value={bassParams.accent}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={85}
              size="md"
              color="orange"
              onChange={(val) => {
                onBassParamChange({ accent: val });
                onParamTweak('303 ACCENT', `${val}%`);
              }}
            />

            {/* Acid Overdrive Distortion */}
            <InteractiveKnob
              label="OVERDRIVE"
              value={bassParams.drive}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={50}
              size="md"
              color="orange"
              onChange={(val) => {
                onBassParamChange({ drive: val });
                onParamTweak('303 OVERDRIVE', `${val}%`);
              }}
            />

            {/* Slide Portamento Time */}
            <InteractiveKnob
              label="SLIDE TIME"
              value={bassParams.slideTime * 1000}
              min={30}
              max={250}
              step={5}
              unit="ms"
              defaultValue={80}
              size="md"
              color="orange"
              onChange={(val) => {
                onBassParamChange({ slideTime: val / 1000 });
                onParamTweak('303 SLIDE TIME', `${Math.round(val)}ms`);
              }}
            />
          </div>

          {/* Secondary 303 Tuning & Mix Row */}
          <div className="flex flex-wrap items-center justify-around gap-3 pt-2 border-t border-white/5">
            <InteractiveKnob
              label="FINE TUNE"
              value={bassParams.tuning}
              min={-12}
              max={12}
              step={1}
              unit=" st"
              defaultValue={0}
              size="sm"
              color="orange"
              formatValue={(v) => (v > 0 ? `+${v} st` : `${v} st`)}
              onChange={(val) => {
                onBassParamChange({ tuning: val });
                onParamTweak('303 TUNING', val > 0 ? `+${val} semitones` : `${val} semitones`);
              }}
            />

            <InteractiveKnob
              label="SIDECHAIN DUCK"
              value={bassParams.sidechainSend}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={60}
              size="sm"
              color="orange"
              onChange={(val) => {
                onBassParamChange({ sidechainSend: val });
                onParamTweak('303 SIDECHAIN SEND', `${val}%`);
              }}
            />

            <InteractiveKnob
              label="303 LEVEL"
              value={bassParams.level}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={90}
              size="sm"
              color="orange"
              onChange={(val) => {
                onBassParamChange({ level: val });
                onParamTweak('303 LEVEL', `${val}%`);
              }}
            />
          </div>
        </div>
      ) : currentDrum ? (
        /* DRUM VOICE PARAMETER PANEL */
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 py-1">
            {/* Tune */}
            <InteractiveKnob
              label="TUNE / PITCH"
              value={currentDrum.tune}
              min={0}
              max={100}
              step={1}
              defaultValue={50}
              size="md"
              color="orange"
              formatValue={(v) => `${v - 50}`}
              onChange={(val) => {
                onDrumParamChange(activeTrack as Exclude<TrackId, 'BASS'>, { tune: val });
                onParamTweak(`${activeTrack} TUNE`, `${val - 50}`);
              }}
            />

            {/* Decay */}
            <InteractiveKnob
              label="DECAY"
              value={currentDrum.decay}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={50}
              size="md"
              color="orange"
              onChange={(val) => {
                onDrumParamChange(activeTrack as Exclude<TrackId, 'BASS'>, { decay: val });
                onParamTweak(`${activeTrack} DECAY`, `${val}%`);
              }}
            />

            {/* Attack / Snappy / Tone */}
            <InteractiveKnob
              label={labels.attack}
              value={currentDrum.attack}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={50}
              size="md"
              color="orange"
              onChange={(val) => {
                onDrumParamChange(activeTrack as Exclude<TrackId, 'BASS'>, { attack: val });
                onParamTweak(`${activeTrack} ${labels.attack}`, `${val}%`);
              }}
            />

            {/* Drive / Saturation */}
            <InteractiveKnob
              label={labels.drive}
              value={currentDrum.drive}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={0}
              size="md"
              color="orange"
              onChange={(val) => {
                onDrumParamChange(activeTrack as Exclude<TrackId, 'BASS'>, { drive: val });
                onParamTweak(`${activeTrack} ${labels.drive}`, `${val}%`);
              }}
            />

            {/* Voice Level */}
            <InteractiveKnob
              label="LEVEL"
              value={currentDrum.level}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={80}
              size="md"
              color="orange"
              onChange={(val) => {
                onDrumParamChange(activeTrack as Exclude<TrackId, 'BASS'>, { level: val });
                onParamTweak(`${activeTrack} LEVEL`, `${val}%`);
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
};
