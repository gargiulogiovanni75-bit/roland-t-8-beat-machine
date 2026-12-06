import React, { useRef, useState } from 'react';
import { MasterFxParams } from '../types';
import { InteractiveKnob } from './InteractiveKnob';
import { synth } from '../audio/synthEngine';
import { Circle, Download, Minus, Plus, Power, Sparkles, Volume2, Waves } from 'lucide-react';

interface HardwareHeaderProps {
  bpm: number;
  shuffle: number;
  masterFx: MasterFxParams;
  isPlaying: boolean;
  isRecording: boolean;
  onBpmChange: (bpm: number) => void;
  onShuffleChange: (shuffle: number) => void;
  onMasterFxChange: (fx: Partial<MasterFxParams>) => void;
  onParamTweak: (name: string, value: string) => void;
  onOpenPresets?: () => void;
}

export const HardwareHeader: React.FC<HardwareHeaderProps> = ({
  bpm,
  shuffle,
  masterFx,
  isPlaying,
  isRecording,
  onBpmChange,
  onShuffleChange,
  onMasterFxChange,
  onParamTweak,
  onOpenPresets,
}) => {
  // Tap tempo implementation
  const tapTimesRef = useRef<number[]>([]);
  const [isTapped, setIsTapped] = useState(false);

  const handleTapTempo = () => {
    synth.init();
    const now = performance.now();
    const times = tapTimesRef.current;

    // Discard taps older than 2.5s
    if (times.length > 0 && now - times[times.length - 1] > 2500) {
      times.length = 0;
    }

    times.push(now);
    if (times.length > 4) times.shift();

    setIsTapped(true);
    setTimeout(() => setIsTapped(false), 120);

    if (times.length >= 2) {
      let sumInterval = 0;
      for (let i = 1; i < times.length; i++) {
        sumInterval += times[i] - times[i - 1];
      }
      const avgInterval = sumInterval / (times.length - 1);
      const computedBpm = Math.round(60000 / avgInterval);
      if (computedBpm >= 40 && computedBpm <= 240) {
        onBpmChange(computedBpm);
        onParamTweak('TEMPO (TAP)', `${computedBpm} BPM`);
      }
    }
  };

  const handleBpmNudge = (delta: number) => {
    const newBpm = Math.max(40, Math.min(240, bpm + delta));
    onBpmChange(newBpm);
    onParamTweak('TEMPO', `${newBpm} BPM`);
  };

  return (
    <header className="w-full bg-[#111111] border-b border-white/10 px-4 py-3 rounded-t-xl shadow-lg flex flex-wrap items-center justify-between gap-4 select-none">
      {/* Roland T-8 High Density Brand Badge */}
      <div className="flex items-center gap-3">
        <div className="px-3 py-1 bg-orange-600 text-black font-black text-xl italic tracking-tighter rounded-sm shadow-[0_0_15px_rgba(234,88,12,0.3)]">
          T-8
        </div>
        <div className="flex flex-col">
          <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-gray-400">
            Beat &amp; Bass Machine / Digital Edition
          </span>
          <span className="text-[9px] uppercase tracking-wider text-gray-600 font-mono">
            TR-DRUMS &bull; TB-303 ANALOG MODELING
          </span>
        </div>
      </div>

      {/* Master Audio Knobs & DJ Controls */}
      <div className="flex items-center gap-4 sm:gap-6">
        {/* Tempo Section */}
        <div className="flex items-center gap-2.5 bg-[#161616] p-2 rounded-lg border border-white/5 shadow-inner">
          <div className="flex flex-col items-center">
            <span className="text-[9px] text-gray-500 uppercase font-bold tracking-wider mb-0.5">Tempo</span>
            <div className="bg-black border border-orange-500/60 text-orange-500 font-mono text-xl sm:text-2xl px-3 py-0.5 rounded shadow-[0_0_10px_rgba(249,115,22,0.25)] font-bold tracking-tight">
              {bpm.toFixed(1)}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex gap-1">
              <button
                onClick={() => handleBpmNudge(-1)}
                title="Decrease BPM (-1)"
                className="w-5 h-5 rounded bg-[#222222] hover:bg-[#333333] text-gray-300 active:scale-95 flex items-center justify-center border border-gray-700 text-xs transition"
              >
                <Minus className="w-3 h-3" />
              </button>
              <button
                onClick={() => handleBpmNudge(1)}
                title="Increase BPM (+1)"
                className="w-5 h-5 rounded bg-[#222222] hover:bg-[#333333] text-gray-300 active:scale-95 flex items-center justify-center border border-gray-700 text-xs transition"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <button
              onClick={handleTapTempo}
              title="Tap Tempo (Tap repeatedly to set BPM)"
              className={`px-1.5 py-0.5 rounded text-[8px] font-bold tracking-wider border transition-all ${
                isTapped
                  ? 'bg-orange-500 text-black border-orange-400 scale-95 shadow-[0_0_8px_#f97316]'
                  : 'bg-[#1e1e1e] text-orange-400 hover:bg-[#282828] border-orange-700/40'
              }`}
            >
              TAP
            </button>
          </div>
        </div>

        {/* Shuffle / Swing */}
        <InteractiveKnob
          label="SHUFFLE"
          value={shuffle}
          min={0}
          max={75}
          step={1}
          unit="%"
          defaultValue={0}
          size="sm"
          color="orange"
          onChange={(val) => {
            onShuffleChange(val);
            onParamTweak('SHUFFLE / SWING', `${val}%`);
          }}
        />

        {/* Master Overdrive Saturation */}
        <InteractiveKnob
          label="DRIVE"
          value={masterFx.overdrive}
          min={0}
          max={100}
          step={1}
          unit="%"
          defaultValue={20}
          size="sm"
          color="orange"
          onChange={(val) => {
            onMasterFxChange({ overdrive: val });
            onParamTweak('MASTER DRIVE', `${val}%`);
          }}
        />

        {/* DJ Master Filter Sweep */}
        <InteractiveKnob
          label="DJ FILTER"
          value={masterFx.masterFilter}
          min={-100}
          max={100}
          step={1}
          defaultValue={0}
          size="sm"
          color="orange"
          formatValue={(v) => (v < 0 ? `LP ${Math.abs(v)}` : v > 0 ? `HP ${v}` : 'OFF')}
          onChange={(val) => {
            onMasterFxChange({ masterFilter: val });
            onParamTweak('DJ FILTER', val < 0 ? `LOWPASS ${Math.abs(val)}%` : val > 0 ? `HIGHPASS ${val}%` : 'FLAT / BYPASS');
          }}
        />

        {/* Master Volume */}
        <InteractiveKnob
          label="VOLUME"
          value={masterFx.masterVolume}
          min={0}
          max={100}
          step={1}
          unit="%"
          defaultValue={85}
          size="sm"
          color="orange"
          onChange={(val) => {
            onMasterFxChange({ masterVolume: val });
            onParamTweak('MASTER VOLUME', `${val}%`);
          }}
        />
      </div>

      {/* Action Buttons (Record Jam, Audio Test / Unmute, Preset Library) */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Test Audio / Unmute Trigger */}
        <button
          onClick={() => {
            synth.unlockAudio();
            synth.previewVoice('BD');
            onParamTweak('AUDIO OUT', 'TEST KICK (BD)');
          }}
          title="Test Audio Output & Unmute Mobile iOS"
          className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded text-[9px] sm:text-[10px] uppercase font-bold bg-[#1d1d1d] hover:bg-[#2a2a2a] text-emerald-400 border border-emerald-900/60 hover:border-emerald-500/50 transition active:scale-95 shadow-sm"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">TEST</span> SOUND
        </button>

        {/* Record Jam to MP3 Audio */}
        <button
          onClick={() => synth.toggleRecording()}
          title={isRecording ? 'Stop Recording and Save MP3 Audio file' : 'Record Live Session to MP3'}
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded text-[9px] sm:text-[10px] uppercase font-bold transition-all border ${
            isRecording
              ? 'bg-red-600 text-black border-red-500 animate-pulse shadow-[0_0_12px_#ef4444]'
              : 'bg-[#222222] text-gray-300 hover:text-white hover:bg-[#333333] border-gray-700'
          }`}
        >
          <Circle className={`w-3 h-3 ${isRecording ? 'fill-black text-black' : 'text-red-500'}`} />
          <span>{isRecording ? 'STOP MP3' : 'REC MP3'}</span>
        </button>

        {onOpenPresets && (
          <button
            onClick={onOpenPresets}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded text-[9px] sm:text-[10px] uppercase font-bold bg-[#222222] text-orange-400 hover:bg-[#333333] hover:text-orange-300 border border-gray-700 hover:border-orange-500/50 transition shadow-sm"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>PRESETS</span>
          </button>
        )}
      </div>
    </header>
  );
};
