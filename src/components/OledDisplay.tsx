import React from 'react';
import { Pattern, TrackId } from '../types';
import { Disc3, Radio, Volume2 } from 'lucide-react';

interface OledDisplayProps {
  isPlaying: boolean;
  isRecording: boolean;
  currentStep: number;
  pattern: Pattern;
  activeTrack: TrackId;
  activeBassNote?: string;
  activeBassOctave?: number;
  lastTweakedParam?: { name: string; value: string } | null;
}

export const OledDisplay: React.FC<OledDisplayProps> = ({
  isPlaying,
  isRecording,
  currentStep,
  pattern,
  activeTrack,
  activeBassNote = 'C2',
  activeBassOctave = 0,
  lastTweakedParam,
}) => {
  const currentBar = Math.floor(currentStep / 4) + 1;
  const currentBeatInBar = (currentStep % 4) + 1;

  const trackLabels: Record<TrackId, string> = {
    BD: 'BASS DRUM (808/909)',
    SD: 'SNARE DRUM',
    LT: 'LOW TOM',
    HT: 'HIGH TOM',
    CH: 'CLOSED HI-HAT',
    OH: 'OPEN HI-HAT',
    CP: 'HAND CLAP',
    BASS: 'TB-303 ACID BASS',
  };

  return (
    <div className="oled-screen rounded-lg border border-white/10 p-3 text-orange-400 font-mono relative overflow-hidden flex flex-col justify-between h-[104px]">
      {/* Subtle CRT Scanline overlay effect */}
      <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(249,115,22,0)_50%,rgba(0,0,0,0.5)_50%)] bg-[length:100%_4px] opacity-25 z-10" />

      {/* Top Status Bar */}
      <div className="flex items-center justify-between text-[10px] border-b border-white/10 pb-1 z-20">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1 font-bold text-orange-300">
            <Radio className={`w-3 h-3 ${isPlaying ? 'animate-pulse text-orange-500' : 'text-gray-600'}`} />
            {isPlaying ? 'PLAY' : 'STOP'}
          </span>

          {isRecording && (
            <span className="flex items-center gap-1 text-red-500 font-bold animate-pulse">
              <span className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_6px_#ef4444]" />
              REC MP3
            </span>
          )}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-gray-500">
            SWING: <strong className="text-orange-400">{pattern.shuffle}%</strong>
          </span>
          <span className="text-gray-500">
            BPM: <strong className="text-orange-400 text-[11px]">{pattern.bpm}</strong>
          </span>
        </div>
      </div>

      {/* Center Main Readout */}
      <div className="flex items-center justify-between my-auto py-1 z-20">
        {lastTweakedParam ? (
          <div className="flex items-center justify-between w-full animate-fadeIn">
            <div className="flex flex-col">
              <span className="text-[9px] text-gray-500 tracking-wider uppercase font-bold">PARAMETER</span>
              <span className="text-[13px] font-bold text-white uppercase truncate max-w-[170px]">
                {lastTweakedParam.name}
              </span>
            </div>
            <div className="text-right">
              <span className="text-[9px] text-gray-500 tracking-wider uppercase font-bold">VALUE</span>
              <span className="text-[15px] font-bold text-orange-400">
                {lastTweakedParam.value}
              </span>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between w-full">
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="px-1.5 py-0.5 rounded bg-orange-950/80 border border-orange-700/60 text-[10px] font-bold text-orange-300">
                  {activeTrack}
                </span>
                <span className="text-[11px] font-bold tracking-wide text-gray-200 truncate max-w-[130px]">
                  {trackLabels[activeTrack]}
                </span>
              </div>
              {activeTrack === 'BASS' && (
                <span className="text-[9px] text-orange-400/90 mt-0.5">
                  OSC: {pattern.bassParams.waveform.toUpperCase()} | NOTE: {activeBassNote} (OCT {activeBassOctave >= 0 ? `+${activeBassOctave}` : activeBassOctave})
                </span>
              )}
            </div>

            <div className="flex items-baseline gap-2">
              <div className="text-right">
                <span className="text-[8px] text-gray-500 block uppercase font-bold">STEP</span>
                <span className="text-[15px] font-bold text-orange-400">
                  {String(currentStep + 1).padStart(2, '0')}
                  <span className="text-gray-600 text-[10px]">/{pattern.length}</span>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Bar: Pattern info & Mini Step Bar indicator */}
      <div className="flex items-center justify-between text-[9px] text-gray-500 border-t border-white/10 pt-1 z-20">
        <span className="truncate max-w-[160px] text-orange-400/80 font-medium">
          PTN: {pattern.name} ({pattern.genre})
        </span>

        {/* 16 Micro LEDs display */}
        <div className="flex items-center gap-0.5">
          {Array.from({ length: 16 }).map((_, i) => {
            const isCur = currentStep % 16 === i && isPlaying;
            const isBeat = i % 4 === 0;
            return (
              <div
                key={i}
                className={`w-1.5 h-2 rounded-[1px] transition-all ${
                  isCur
                    ? 'bg-orange-500 shadow-[0_0_6px_#f97316] scale-110'
                    : isBeat
                    ? 'bg-orange-950/80'
                    : 'bg-gray-800'
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
