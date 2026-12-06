import React, { useState } from 'react';
import { Pattern } from '../types';
import { synth } from '../audio/synthEngine';
import {
  Copy,
  FolderOpen,
  Pause,
  Play,
  RefreshCw,
  Repeat,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Wand2,
  Zap,
} from 'lucide-react';

interface PerformanceToolbarProps {
  isPlaying: boolean;
  patterns: Pattern[];
  activePatternId: string;
  patternLength: number;
  onTogglePlay: () => void;
  onSelectPattern: (patternId: string) => void;
  onChangePatternLength: (length: number) => void;
  onRandomizeAcid: () => void;
  onRandomizeBeat: (style: 'techno' | 'house' | 'electro') => void;
  onClearTrack: () => void;
  onClearPattern: () => void;
  onParamTweak: (name: string, value: string) => void;
}

export const PerformanceToolbar: React.FC<PerformanceToolbarProps> = ({
  isPlaying,
  patterns,
  activePatternId,
  patternLength,
  onTogglePlay,
  onSelectPattern,
  onChangePatternLength,
  onRandomizeAcid,
  onRandomizeBeat,
  onClearTrack,
  onClearPattern,
  onParamTweak,
}) => {
  const [activeStepLoop, setActiveStepLoop] = useState<number | null>(null);
  const [showGenMenu, setShowGenMenu] = useState(false);

  const handleStepLoop = (len: number | null) => {
    if (activeStepLoop === len) {
      setActiveStepLoop(null);
      synth.setStepLoop(null);
      onParamTweak('STEP LOOP', 'DISABLED');
    } else {
      setActiveStepLoop(len);
      synth.setStepLoop(len);
      onParamTweak('STEP LOOP', len ? `${len} STEPS ROLL` : 'DISABLED');
    }
  };

  return (
    <div className="w-full bg-[#161616] border-t border-white/5 px-4 py-3 rounded-b-lg shadow-2xl flex flex-wrap items-center justify-between gap-3 select-none">
      {/* Left: Master Transport (Play/Stop Button) */}
      <div className="flex items-center gap-3">
        <button
          onClick={onTogglePlay}
          className={`flex items-center gap-2 px-5 py-2 rounded font-bold text-xs tracking-wider uppercase transition-all shadow-lg active:scale-95 border select-none ${
            isPlaying
              ? 'bg-orange-500 text-black border-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.7)]'
              : 'bg-[#222222] text-orange-400 border-gray-700 hover:bg-[#2e2e2e] hover:border-orange-500/50'
          }`}
        >
          {isPlaying ? (
            <>
              <Square className="w-3.5 h-3.5 fill-current text-black" />
              <span>STOP</span>
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>START / PLAY</span>
            </>
          )}
        </button>

        {/* Pattern Length (16 / 32 steps) */}
        <div className="flex items-center bg-black border border-gray-800 rounded p-0.5">
          <span className="text-[9px] text-gray-500 font-bold px-1.5 uppercase font-mono">LEN:</span>
          <button
            onClick={() => onChangePatternLength(16)}
            className={`px-2.5 py-0.5 text-[10px] font-bold font-mono rounded transition ${
              patternLength === 16
                ? 'bg-orange-600 text-black shadow-[0_0_6px_#f97316]'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            16
          </button>
          <button
            onClick={() => onChangePatternLength(32)}
            className={`px-2.5 py-0.5 text-[10px] font-bold font-mono rounded transition ${
              patternLength === 32
                ? 'bg-orange-600 text-black shadow-[0_0_6px_#f97316]'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            32
          </button>
        </div>
      </div>

      {/* Center: Live Performance STEP LOOP & Roll Fills */}
      <div className="flex items-center gap-2 bg-[#111111] px-3 py-1 rounded border border-white/5">
        <span className="text-[9px] font-bold text-orange-400 tracking-wider font-mono uppercase flex items-center gap-1">
          <Repeat className="w-3 h-3 text-orange-500" />
          STEP LOOP:
        </span>
        {[1, 2, 4, 8].map((len) => (
          <button
            key={len}
            onClick={() => handleStepLoop(len)}
            className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono border transition active:scale-90 ${
              activeStepLoop === len
                ? 'bg-orange-600 text-black border-orange-500 shadow-[0_0_8px_#f97316]'
                : 'bg-[#222222] text-gray-300 border-gray-700 hover:bg-[#333333]'
            }`}
          >
            {len}
          </button>
        ))}
      </div>

      {/* Right: Smart Generative Algorithms, Patterns & Tools */}
      <div className="flex items-center gap-2">
        {/* Pattern Quick Selector */}
        <select
          value={activePatternId}
          onChange={(e) => onSelectPattern(e.target.value)}
          className="bg-black border border-gray-700 text-orange-400 text-[10px] uppercase font-bold rounded px-2.5 py-1.5 focus:outline-none focus:border-orange-500 font-mono"
        >
          {patterns.map((p) => (
            <option key={p.id} value={p.id} className="bg-black text-gray-200">
              {p.name} ({p.genre})
            </option>
          ))}
        </select>

        {/* Generative AI / Algorithmic Acid & Beat Generator */}
        <div className="relative">
          <button
            onClick={() => setShowGenMenu(!showGenMenu)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#222222] hover:bg-[#333333] text-orange-400 text-[10px] uppercase font-bold border border-gray-700 hover:border-orange-500/50 shadow transition"
          >
            <Sparkles className="w-3 h-3" />
            <span>GENERATE</span>
          </button>

          {showGenMenu && (
            <div className="absolute right-0 bottom-full mb-2 w-52 bg-[#1a1a1a] border border-orange-500/40 rounded p-1.5 shadow-2xl z-50 space-y-1">
              <span className="text-[9px] uppercase font-bold text-orange-400 tracking-wider px-2 py-1 block border-b border-white/5 font-mono">
                SMART ACID / BEAT GENERATOR
              </span>
              <button
                onClick={() => {
                  onRandomizeAcid();
                  setShowGenMenu(false);
                  onParamTweak('GENERATOR', 'NEW ACID 303 RIFF GENERATED');
                }}
                className="w-full text-left px-2 py-1 text-[10px] text-gray-300 hover:bg-orange-950 hover:text-orange-400 rounded font-semibold transition uppercase"
              >
                Randomize 303 Acid Line
              </button>
              <button
                onClick={() => {
                  onRandomizeBeat('techno');
                  setShowGenMenu(false);
                  onParamTweak('GENERATOR', 'TECHNO DRUM PATTERN GENERATED');
                }}
                className="w-full text-left px-2 py-1 text-[10px] text-gray-300 hover:bg-orange-950 hover:text-orange-400 rounded font-semibold transition uppercase"
              >
                Generate Driving Techno Beat
              </button>
              <button
                onClick={() => {
                  onRandomizeBeat('electro');
                  setShowGenMenu(false);
                  onParamTweak('GENERATOR', 'ELECTRO GROOVE GENERATED');
                }}
                className="w-full text-left px-2 py-1 text-[10px] text-gray-300 hover:bg-orange-950 hover:text-orange-400 rounded font-semibold transition uppercase"
              >
                Generate 808 Electro Beat
              </button>
              <button
                onClick={() => {
                  onRandomizeBeat('house');
                  setShowGenMenu(false);
                  onParamTweak('GENERATOR', 'CHICAGO HOUSE BEAT GENERATED');
                }}
                className="w-full text-left px-2 py-1 text-[10px] text-gray-300 hover:bg-orange-950 hover:text-orange-400 rounded font-semibold transition uppercase"
              >
                Generate Chicago House Groove
              </button>
            </div>
          )}
        </div>

        {/* Clear Track */}
        <button
          onClick={onClearTrack}
          title="Clear current track steps"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#222222] hover:bg-[#333333] hover:text-red-400 text-gray-400 text-[10px] uppercase font-bold border border-gray-700 transition"
        >
          <RotateCcw className="w-3 h-3" />
          <span>CLR TRK</span>
        </button>

        {/* Clear Pattern */}
        <button
          onClick={onClearPattern}
          title="Clear entire pattern (all tracks)"
          className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#222222] hover:bg-[#333333] hover:text-red-400 text-gray-400 text-[10px] uppercase font-bold border border-gray-700 transition"
        >
          <Trash2 className="w-3 h-3" />
          <span>CLR ALL</span>
        </button>
      </div>
    </div>
  );
};
