import React from 'react';
import { TrackId } from '../types';
import { synth } from '../audio/synthEngine';
import { Eye, EyeOff, Music, Volume2, VolumeX, Zap } from 'lucide-react';

interface TrackSelectSectionProps {
  activeTrack: TrackId;
  mutes: Record<TrackId, boolean>;
  solos: Record<TrackId, boolean>;
  onSelectTrack: (track: TrackId) => void;
  onToggleMute: (track: TrackId) => void;
  onToggleSolo: (track: TrackId) => void;
}

export const TrackSelectSection: React.FC<TrackSelectSectionProps> = ({
  activeTrack,
  mutes,
  solos,
  onSelectTrack,
  onToggleMute,
  onToggleSolo,
}) => {
  const tracks: { id: TrackId; label: string; name: string; is303?: boolean }[] = [
    { id: 'BD', label: 'BD', name: 'Bass Drum' },
    { id: 'SD', label: 'SD', name: 'Snare' },
    { id: 'LT', label: 'LT', name: 'Low Tom' },
    { id: 'HT', label: 'HT', name: 'High Tom' },
    { id: 'CH', label: 'CH', name: 'Closed Hat' },
    { id: 'OH', label: 'OH', name: 'Open Hat' },
    { id: 'CP', label: 'CP', name: 'Clap' },
    { id: 'BASS', label: '303 BASS', name: 'TB-303 Acid Synth', is303: true },
  ];

  return (
    <div className="w-full bg-[#161616] border border-white/5 rounded-lg p-3 shadow-lg select-none">
      <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase text-gray-500 font-bold tracking-wider">
            TRACK SELECT &amp; PERFORMANCE MUTE / SOLO
          </span>
        </div>
        <span className="text-[9px] text-gray-600 font-mono">
          CLICK TO SELECT // TRIGGER LIVE PAD
        </span>
      </div>

      {/* Track Grid */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        {tracks.map((t) => {
          const isSelected = activeTrack === t.id;
          const isMuted = mutes[t.id];
          const isSoloed = solos[t.id];

          return (
            <div
              key={t.id}
              className={`relative flex flex-col rounded border transition-all duration-150 p-1.5 ${
                isSelected
                  ? 'bg-[#222222] border-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.3)]'
                  : 'bg-[#1a1a1a] border-white/5 hover:border-gray-700'
              } ${isMuted ? 'opacity-40' : 'opacity-100'}`}
            >
              {/* Top Selector Button & Trigger Pad */}
              <button
                onClick={() => {
                  onSelectTrack(t.id);
                  synth.previewVoice(t.id);
                }}
                title={`Select & Preview ${t.name}`}
                className={`w-full py-1.5 px-1 rounded flex flex-col items-center justify-center gap-0.5 text-center transition active:scale-95 ${
                  isSelected
                    ? 'text-orange-400 font-bold'
                    : 'text-gray-300 hover:text-white'
                }`}
              >
                {/* Status LED Dot */}
                <div
                  className={`w-1.5 h-1.5 rounded-full mb-1 transition-all ${
                    isSelected
                      ? 'bg-orange-500 shadow-[0_0_8px_#f97316]'
                      : 'bg-gray-700'
                  }`}
                />
                <span className="text-xs font-bold font-mono tracking-wider">{t.label}</span>
                <span className="text-[8px] text-gray-500 font-mono truncate max-w-full uppercase">
                  {t.name}
                </span>
              </button>

              {/* Mute and Solo Buttons */}
              <div className="grid grid-cols-2 gap-1 mt-1 pt-1 border-t border-white/5">
                {/* Mute Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMute(t.id);
                  }}
                  title={isMuted ? `Unmute ${t.id}` : `Mute ${t.id}`}
                  className={`py-0.5 text-[8px] font-bold rounded border transition uppercase ${
                    isMuted
                      ? 'bg-red-600 text-black border-red-500 shadow-[0_0_6px_#ef4444]'
                      : 'bg-[#222222] text-gray-400 hover:text-gray-200 border-gray-800'
                  }`}
                >
                  MUTE
                </button>

                {/* Solo Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleSolo(t.id);
                  }}
                  title={isSoloed ? `Unsolo ${t.id}` : `Solo ${t.id}`}
                  className={`py-0.5 text-[8px] font-bold rounded border transition uppercase ${
                    isSoloed
                      ? 'bg-orange-600 text-black border-orange-500 shadow-[0_0_6px_#f97316]'
                      : 'bg-[#222222] text-gray-400 hover:text-gray-200 border-gray-800'
                  }`}
                >
                  SOLO
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
