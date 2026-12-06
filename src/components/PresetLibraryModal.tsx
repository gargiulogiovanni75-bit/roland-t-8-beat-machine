import React, { useState } from 'react';
import { Pattern } from '../types';
import { PRESET_PATTERNS } from '../data/presets';
import { Check, Download, FilePlus, Play, Sparkles, Upload, X } from 'lucide-react';

interface PresetLibraryModalProps {
  isOpen: boolean;
  activePatternId: string;
  onClose: () => void;
  onSelectPattern: (pattern: Pattern) => void;
  onSaveCurrentAsPreset: (name: string, genre: string) => void;
  onImportPatterns: (patterns: Pattern[]) => void;
}

export const PresetLibraryModal: React.FC<PresetLibraryModalProps> = ({
  isOpen,
  activePatternId,
  onClose,
  onSelectPattern,
  onSaveCurrentAsPreset,
  onImportPatterns,
}) => {
  const [newPresetName, setNewPresetName] = useState('');
  const [newPresetGenre, setNewPresetGenre] = useState('Electronic');

  if (!isOpen) return null;

  const handleExportAll = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(PRESET_PATTERNS, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `roland-t8-patterns-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          onImportPatterns(parsed);
        }
      } catch (err) {
        console.error('Invalid JSON pattern file:', err);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-[#161616] border border-orange-500/30 rounded-lg w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-3.5 border-b border-white/5 flex items-center justify-between bg-[#111111]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-orange-500" />
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-200 font-mono">
              ROLAND T-8 PATTERN LIBRARY &amp; MEMORY BANKS
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {/* Preset Cards Grid */}
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase text-gray-500 tracking-wider font-mono">
              ICONIC PRESET PATTERNS
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PRESET_PATTERNS.map((p) => {
                const isActive = p.id === activePatternId;
                return (
                  <div
                    key={p.id}
                    onClick={() => {
                      onSelectPattern(p);
                      onClose();
                    }}
                    className={`p-3 rounded border cursor-pointer transition-all flex flex-col justify-between ${
                      isActive
                        ? 'bg-[#222222] border-orange-500 shadow-[0_0_12px_rgba(249,115,22,0.2)]'
                        : 'bg-[#181818] border-white/5 hover:border-gray-700 hover:bg-[#202020]'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-xs text-gray-100 uppercase tracking-wide flex items-center gap-2">
                          {p.name}
                          {isActive && <Check className="w-3.5 h-3.5 text-orange-400" />}
                        </h4>
                        <span className="text-[10px] text-orange-400 font-mono font-medium">{p.genre}</span>
                      </div>
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-black text-orange-400 border border-white/10">
                        {p.bpm} BPM
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[9px] text-gray-500 mt-2.5 pt-2 border-t border-white/5 font-mono">
                      <span>303: {p.bassParams.waveform.toUpperCase()}</span>
                      <span>SWING: {p.shuffle}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Save Current Pattern Section */}
          <div className="bg-[#111111] p-3 rounded border border-white/5 space-y-2.5">
            <span className="text-[10px] font-bold uppercase text-gray-400 tracking-wider font-mono flex items-center gap-1.5">
              <FilePlus className="w-3.5 h-3.5 text-orange-400" />
              SAVE CURRENT PATTERN TO MEMORY
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Pattern Name"
                value={newPresetName}
                onChange={(e) => setNewPresetName(e.target.value)}
                className="bg-black border border-gray-800 rounded px-2.5 py-1.5 text-xs text-gray-100 focus:outline-none focus:border-orange-500 font-mono"
              />
              <input
                type="text"
                placeholder="Genre"
                value={newPresetGenre}
                onChange={(e) => setNewPresetGenre(e.target.value)}
                className="bg-black border border-gray-800 rounded px-2.5 py-1.5 text-xs text-gray-100 focus:outline-none focus:border-orange-500 font-mono"
              />
              <button
                onClick={() => {
                  if (!newPresetName.trim()) return;
                  onSaveCurrentAsPreset(newPresetName.trim(), newPresetGenre.trim() || 'Electronic');
                  setNewPresetName('');
                  onClose();
                }}
                disabled={!newPresetName.trim()}
                className="px-3 py-1.5 rounded bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-black font-bold text-xs uppercase transition"
              >
                SAVE PATTERN
              </button>
            </div>
          </div>

          {/* Import / Export JSON Patterns */}
          <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[10px] text-gray-400 font-mono">
            <button
              onClick={handleExportAll}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#222222] hover:bg-[#333333] text-gray-300 font-bold transition uppercase border border-gray-700"
            >
              <Download className="w-3 h-3" />
              EXPORT PATTERNS JSON
            </button>

            <label className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#222222] hover:bg-[#333333] text-gray-300 font-bold cursor-pointer transition uppercase border border-gray-700">
              <Upload className="w-3 h-3" />
              <span>IMPORT JSON</span>
              <input
                type="file"
                accept=".json"
                onChange={handleFileImport}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
