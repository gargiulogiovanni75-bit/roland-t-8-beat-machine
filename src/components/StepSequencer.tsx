import React, { useState } from 'react';
import { BassStep, DrumStep, TrackId } from '../types';
import { synth } from '../audio/synthEngine';
import {
  ChevronLeft,
  ChevronRight,
  Flame,
  Layers,
  Music,
  Plus,
  Repeat,
  Sparkles,
  Zap,
} from 'lucide-react';

interface StepSequencerProps {
  activeTrack: TrackId;
  currentStep: number;
  patternLength: number;
  drumSteps: DrumStep[];
  bassSteps: BassStep[];
  isPlaying: boolean;
  onToggleDrumStep: (stepIndex: number) => void;
  onUpdateDrumStep: (stepIndex: number, step: Partial<DrumStep>) => void;
  onToggleBassStep: (stepIndex: number) => void;
  onUpdateBassStep: (stepIndex: number, step: Partial<BassStep>) => void;
  onParamTweak: (name: string, value: string) => void;
}

export const StepSequencer: React.FC<StepSequencerProps> = ({
  activeTrack,
  currentStep,
  patternLength,
  drumSteps,
  bassSteps,
  isPlaying,
  onToggleDrumStep,
  onUpdateDrumStep,
  onToggleBassStep,
  onUpdateBassStep,
  onParamTweak,
}) => {
  const [currentPage, setCurrentPage] = useState<0 | 1>(0); // 0 = steps 1-16, 1 = steps 17-32
  const [selectedStepIndex, setSelectedStepIndex] = useState<number>(0);
  const [isKeyboardMode, setIsKeyboardMode] = useState<boolean>(false);

  const isBass = activeTrack === 'BASS';
  const pageOffset = currentPage * 16;
  const currentStepOnPage = currentStep - pageOffset;

  const notesList = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  // Mini 303 keyboard mapping for the 16 step buttons
  const keyboardKeys = [
    { label: 'C', note: 'C2', isBlack: false },
    { label: 'C#', note: 'C#2', isBlack: true },
    { label: 'D', note: 'D2', isBlack: false },
    { label: 'D#', note: 'D#2', isBlack: true },
    { label: 'E', note: 'E2', isBlack: false },
    { label: 'F', note: 'F2', isBlack: false },
    { label: 'F#', note: 'F#2', isBlack: true },
    { label: 'G', note: 'G2', isBlack: false },
    { label: 'G#', note: 'G#2', isBlack: true },
    { label: 'A', note: 'A2', isBlack: false },
    { label: 'A#', note: 'A#2', isBlack: true },
    { label: 'B', note: 'B2', isBlack: false },
    { label: 'C+1', note: 'C3', isBlack: false },
    { label: 'OCT-', isModifier: 'OCT_DOWN' },
    { label: 'OCT+', isModifier: 'OCT_UP' },
    { label: 'REST', isModifier: 'REST' },
  ];

  const selectedBassStep = isBass ? bassSteps[selectedStepIndex] : null;
  const selectedDrumStep = !isBass ? drumSteps[selectedStepIndex] : null;

  return (
    <div className="w-full bg-[#111111] border border-white/10 rounded-lg p-3 sm:p-4 shadow-2xl space-y-3 select-none">
      {/* Sequencer Toolbar & Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-2.5">
        {/* Track Title and Active Page Indicator */}
        <div className="flex items-center gap-3">
          <span
            className={`px-2.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider ${
              isBass
                ? 'bg-orange-600 text-black shadow-[0_0_10px_rgba(249,115,22,0.4)]'
                : 'bg-[#222222] text-orange-400 border border-orange-500/40'
            }`}
          >
            {isBass ? 'TB-303 SEQUENCER' : `${activeTrack} SEQUENCER`}
          </span>

          {/* 1-16 vs 17-32 Page Selector */}
          <div className="flex items-center rounded bg-black border border-gray-800 p-0.5">
            <button
              onClick={() => setCurrentPage(0)}
              className={`px-2.5 py-0.5 text-[10px] uppercase font-bold rounded transition-all ${
                currentPage === 0
                  ? 'bg-orange-600 text-black font-bold shadow'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              1 - 16
            </button>
            {patternLength > 16 && (
              <button
                onClick={() => setCurrentPage(1)}
                className={`px-2.5 py-0.5 text-[10px] uppercase font-bold rounded transition-all ${
                  currentPage === 1
                    ? 'bg-orange-600 text-black font-bold shadow'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                17 - 32
              </button>
            )}
          </div>
        </div>

        {/* 303 Keyboard / Step Mode Switch */}
        {isBass && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsKeyboardMode(!isKeyboardMode)}
              className={`flex items-center gap-1.5 px-3 py-1 rounded text-[10px] uppercase font-bold border transition ${
                isKeyboardMode
                  ? 'bg-orange-600 text-black border-orange-500 shadow-[0_0_10px_#f97316]'
                  : 'bg-[#222222] text-gray-300 border-gray-700 hover:bg-[#333333]'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>{isKeyboardMode ? 'MINI KEYBOARD MODE' : 'STEP EDIT MODE'}</span>
            </button>
          </div>
        )}
      </div>

      {/* 16 HARDWARE STEP BUTTONS GRID */}
      <div className="space-y-1.5">
        {/* Step Position Indicator LEDs (Above Buttons) */}
        <div className="grid grid-cols-16 gap-1 sm:gap-1.5 px-1">
          {Array.from({ length: 16 }).map((_, i) => {
            const absoluteStep = pageOffset + i;
            const isPlayingHere = isPlaying && currentStep === absoluteStep;
            const isBeatStart = i % 4 === 0;

            return (
              <div key={i} className="flex flex-col items-center gap-0.5">
                {/* Micro LED light */}
                <div
                  className={`w-full h-1 rounded-full transition-all duration-75 ${
                    isPlayingHere
                      ? 'bg-orange-400 shadow-[0_0_8px_#f97316] scale-y-125'
                      : isBeatStart
                      ? 'bg-gray-500'
                      : 'bg-gray-800'
                  }`}
                />
                <span
                  className={`text-[8px] font-mono font-semibold ${
                    isBeatStart ? 'text-gray-300' : 'text-gray-600'
                  }`}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
            );
          })}
        </div>

        {/* 16 Main Illuminated Hardware Step Buttons */}
        <div className="grid grid-cols-16 gap-1 sm:gap-1.5">
          {Array.from({ length: 16 }).map((_, i) => {
            const absoluteStep = pageOffset + i;
            const isPlayingHere = isPlaying && currentStep === absoluteStep;
            const isSelected = selectedStepIndex === absoluteStep;
            const isBeatStart = i % 4 === 0;

            if (isBass) {
              const bStep = bassSteps[absoluteStep] || {
                active: false,
                note: 'C2',
                accent: false,
                slide: false,
                octaveOffset: 0,
              };

              return (
                <button
                  key={i}
                  onClick={() => {
                    setSelectedStepIndex(absoluteStep);
                    onToggleBassStep(absoluteStep);
                    if (!bStep.active) {
                      synth.previewVoice('BASS', bStep.note);
                    }
                    onParamTweak(`STEP ${absoluteStep + 1}`, bStep.active ? 'MUTED' : `${bStep.note}`);
                  }}
                  className={`relative flex flex-col items-center justify-between h-20 rounded p-1 transition-all border select-none active:scale-95 ${
                    bStep.active
                      ? bStep.accent
                        ? 'bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.4)]'
                        : 'bg-orange-500 text-black border-orange-400 shadow-[0_0_15px_rgba(249,115,22,0.6)]'
                      : isBeatStart
                      ? 'bg-[#222222] border-gray-700 text-gray-400 hover:bg-[#282828]'
                      : 'bg-[#181818] border-gray-800 text-gray-500 hover:bg-[#202020]'
                  } ${isSelected ? 'ring-2 ring-orange-400' : ''} ${
                    isPlayingHere ? 'ring-2 ring-white shadow-[0_0_12px_rgba(255,255,255,0.8)]' : ''
                  }`}
                >
                  {/* Step LED Status Top */}
                  <div
                    className={`w-2 h-2 rounded-full transition-all ${
                      bStep.active
                        ? bStep.accent
                          ? 'bg-black shadow-[0_0_4px_rgba(0,0,0,0.5)]'
                          : 'bg-black shadow-[0_0_4px_rgba(0,0,0,0.5)]'
                        : 'bg-gray-800'
                    }`}
                  />

                  {/* Note Value Text */}
                  <div className="flex flex-col items-center">
                    <span
                      className={`text-[9px] font-bold font-mono ${
                        bStep.active ? 'text-black' : 'text-gray-500'
                      }`}
                    >
                      {bStep.active ? bStep.note : '-'}
                    </span>
                    {bStep.active && bStep.octaveOffset !== 0 && (
                      <span className="text-[7px] text-black font-mono font-bold">
                        {bStep.octaveOffset > 0 ? `+${bStep.octaveOffset}` : bStep.octaveOffset}
                      </span>
                    )}
                  </div>

                  {/* Accent / Slide Flags Bottom */}
                  <div className="flex items-center gap-0.5 text-[7px] font-bold">
                    {bStep.accent && (
                      <span className="px-0.5 rounded bg-black text-white">
                        A
                      </span>
                    )}
                    {bStep.slide && (
                      <span className="px-0.5 rounded bg-black text-white">
                        S
                      </span>
                    )}
                  </div>
                </button>
              );
            } else {
              // DRUM STEP BUTTON
              const dStep = drumSteps[absoluteStep] || { active: false, accent: false, subStep: 1 };

              return (
                <button
                  key={i}
                  onClick={() => {
                    setSelectedStepIndex(absoluteStep);
                    onToggleDrumStep(absoluteStep);
                    if (!dStep.active) {
                      synth.previewVoice(activeTrack);
                    }
                    onParamTweak(`${activeTrack} STEP ${absoluteStep + 1}`, dStep.active ? 'OFF' : 'ON');
                  }}
                  className={`relative flex flex-col items-center justify-between h-20 rounded p-1 transition-all border select-none active:scale-95 ${
                    dStep.active
                      ? dStep.accent
                        ? 'bg-white text-black border-white shadow-[0_0_15px_rgba(255,255,255,0.4)]'
                        : 'bg-orange-500 text-black border-orange-400 shadow-[0_0_15px_rgba(249,115,22,0.6)]'
                      : isBeatStart
                      ? 'bg-[#222222] border-gray-700 text-gray-400 hover:bg-[#282828]'
                      : 'bg-[#181818] border-gray-800 text-gray-500 hover:bg-[#202020]'
                  } ${isSelected ? 'ring-2 ring-orange-400' : ''} ${
                    isPlayingHere ? 'ring-2 ring-white shadow-[0_0_12px_rgba(255,255,255,0.8)]' : ''
                  }`}
                >
                  {/* Step LED Status Top */}
                  <div
                    className={`w-2 h-2 rounded-full transition-all ${
                      dStep.active
                        ? 'bg-black shadow-[0_0_4px_rgba(0,0,0,0.5)]'
                        : 'bg-gray-800'
                    }`}
                  />

                  {/* Drum Status Display */}
                  <span
                    className={`text-[9px] font-bold font-mono ${
                      dStep.active ? 'text-black' : 'text-gray-600'
                    }`}
                  >
                    {dStep.active ? (dStep.accent ? 'ACC' : 'HIT') : '-'}
                  </span>

                  {/* SubStep / Ratchet indicator */}
                  <div className="text-[7px] font-mono font-bold">
                    {dStep.active && dStep.subStep && dStep.subStep > 1 && (
                      <span className="px-0.5 rounded bg-black text-white font-bold">
                        {dStep.subStep}X
                      </span>
                    )}
                  </div>
                </button>
              );
            }
          })}
        </div>
      </div>

      {/* STEP INSPECTOR & MINI KEYBOARD CONTROLLER */}
      {isBass ? (
        /* 303 STEP PARAMETER INSPECTOR & KEYBOARD */
        <div className="bg-[#161616] border border-white/5 rounded-lg p-2.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 pb-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-orange-400 uppercase tracking-wider font-mono">
                STEP {selectedStepIndex + 1} INSPECTOR:
              </span>
              {selectedBassStep && (
                <span className="text-[10px] font-mono font-bold text-orange-400 bg-black px-2 py-0.5 rounded border border-white/10">
                  {selectedBassStep.active ? selectedBassStep.note : 'REST (EMPTY)'}
                </span>
              )}
            </div>

            {/* Quick Accent & Slide Toggles for Selected Step */}
            {selectedBassStep && (
              <div className="flex items-center gap-2">
                {/* Accent Toggle */}
                <button
                  onClick={() => {
                    const newAcc = !selectedBassStep.accent;
                    onUpdateBassStep(selectedStepIndex, { accent: newAcc });
                    onParamTweak(`STEP ${selectedStepIndex + 1} ACCENT`, newAcc ? 'ON' : 'OFF');
                  }}
                  className={`flex items-center gap-1 px-2.5 py-0.5 rounded text-[9px] font-bold uppercase border transition ${
                    selectedBassStep.accent
                      ? 'bg-orange-600 text-black border-orange-500 shadow-[0_0_8px_#f97316]'
                      : 'bg-[#222222] text-gray-400 border-gray-700 hover:text-white'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  <span>ACCENT</span>
                </button>

                {/* Slide Toggle */}
                <button
                  onClick={() => {
                    const newSlide = !selectedBassStep.slide;
                    onUpdateBassStep(selectedStepIndex, { slide: newSlide });
                    onParamTweak(`STEP ${selectedStepIndex + 1} SLIDE`, newSlide ? 'ON (GLIDE)' : 'OFF');
                  }}
                  className={`flex items-center gap-1 px-2.5 py-0.5 rounded text-[9px] font-bold uppercase border transition ${
                    selectedBassStep.slide
                      ? 'bg-orange-600 text-black border-orange-500 shadow-[0_0_8px_#f97316]'
                      : 'bg-[#222222] text-gray-400 border-gray-700 hover:text-white'
                  }`}
                >
                  <Zap className="w-3 h-3" />
                  <span>SLIDE (GLIDE)</span>
                </button>
              </div>
            )}
          </div>

          {/* Interactive Keyboard Keys to Input Notes directly for Selected Step */}
          <div className="space-y-1">
            <span className="text-[9px] uppercase tracking-wider text-gray-400 font-bold block">
              303 MINI PIANO KEYBOARD (CLICK TO SET NOTE FOR STEP {selectedStepIndex + 1})
            </span>

            <div className="flex flex-wrap gap-1 items-center">
              {notesList.map((note) => {
                const currentNoteName = selectedBassStep?.note?.replace(/\d/, '') || '';
                const isSelectedNote = selectedBassStep?.active && currentNoteName === note;
                const isBlack = note.includes('#');

                return (
                  <button
                    key={note}
                    onClick={() => {
                      const currentOctave = selectedBassStep?.note?.match(/\d+/)?.[0] || '2';
                      const fullNote = `${note}${currentOctave}`;
                      onUpdateBassStep(selectedStepIndex, {
                        active: true,
                        note: fullNote,
                      });
                      synth.previewVoice('BASS', fullNote);
                      onParamTweak(`STEP ${selectedStepIndex + 1} NOTE`, fullNote);
                    }}
                    className={`px-2.5 py-1.5 rounded text-[10px] font-bold font-mono tracking-wider border transition-all ${
                      isSelectedNote
                        ? 'bg-orange-500 text-black border-orange-400 shadow-[0_0_10px_#f97316] scale-105'
                        : isBlack
                        ? 'bg-black text-orange-400 border-gray-800 hover:bg-gray-900'
                        : 'bg-[#222222] text-gray-200 border-gray-700 hover:bg-[#333333]'
                    }`}
                  >
                    {note}
                  </button>
                );
              })}

              {/* Step Octave Offset Buttons */}
              <div className="flex items-center gap-1 ml-auto">
                <button
                  onClick={() => {
                    const curOffset = selectedBassStep?.octaveOffset || 0;
                    const newOffset = Math.max(-2, curOffset - 1);
                    onUpdateBassStep(selectedStepIndex, { octaveOffset: newOffset });
                    onParamTweak(`STEP ${selectedStepIndex + 1} OCTAVE`, `${newOffset}`);
                  }}
                  className="px-2 py-1 rounded bg-[#222222] hover:bg-[#333333] text-gray-300 text-[9px] font-bold border border-gray-700"
                >
                  OCT -
                </button>
                <span className="text-[10px] font-bold font-mono text-orange-400 px-1">
                  {selectedBassStep?.octaveOffset || 0}
                </span>
                <button
                  onClick={() => {
                    const curOffset = selectedBassStep?.octaveOffset || 0;
                    const newOffset = Math.min(2, curOffset + 1);
                    onUpdateBassStep(selectedStepIndex, { octaveOffset: newOffset });
                    onParamTweak(`STEP ${selectedStepIndex + 1} OCTAVE`, `${newOffset}`);
                  }}
                  className="px-2 py-1 rounded bg-[#222222] hover:bg-[#333333] text-gray-300 text-[9px] font-bold border border-gray-700"
                >
                  OCT +
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* DRUM STEP PARAMETER INSPECTOR */
        <div className="bg-[#161616] border border-white/5 rounded-lg p-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-orange-400 uppercase tracking-wider font-mono">
              {activeTrack} STEP {selectedStepIndex + 1} MODIFIERS:
            </span>
          </div>

          {selectedDrumStep && (
            <div className="flex items-center gap-3">
              {/* Accent Toggle */}
              <button
                onClick={() => {
                  const newAcc = !selectedDrumStep.accent;
                  onUpdateDrumStep(selectedStepIndex, { accent: newAcc });
                  onParamTweak(`${activeTrack} STEP ${selectedStepIndex + 1} ACCENT`, newAcc ? 'ON' : 'OFF');
                }}
                className={`px-2.5 py-0.5 rounded text-[9px] font-bold uppercase border transition ${
                  selectedDrumStep.accent
                    ? 'bg-orange-600 text-black border-orange-500 shadow-[0_0_8px_#f97316]'
                    : 'bg-[#222222] text-gray-400 border-gray-700 hover:text-white'
                }`}
              >
                ACCENT HIT
              </button>

              {/* SubStep / Ratchet Roll selector (1x, 2x flam, 3x roll, 4x roll) */}
              <div className="flex items-center gap-1">
                <span className="text-[9px] text-gray-400 font-bold uppercase">RATCHET:</span>
                {[1, 2, 3, 4].map((sub) => (
                  <button
                    key={sub}
                    onClick={() => {
                      onUpdateDrumStep(selectedStepIndex, { subStep: sub });
                      onParamTweak(`${activeTrack} STEP ${selectedStepIndex + 1} ROLL`, `${sub}X`);
                    }}
                    className={`px-2 py-0.5 rounded text-[9px] font-bold font-mono border transition ${
                      selectedDrumStep.subStep === sub
                        ? 'bg-orange-600 text-black border-orange-500 shadow-[0_0_6px_#f97316]'
                        : 'bg-[#222222] text-gray-400 border-gray-700 hover:text-gray-200'
                    }`}
                  >
                    {sub}x
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
