import React, { useState, useEffect, useCallback } from 'react';
import {
  TrackId,
  Pattern,
  DrumTrackParams,
  BassSynthParams,
  MasterFxParams,
  DrumStep,
  BassStep,
} from '../types';
import { synth } from '../audio/synthEngine';
import { shiftNoteSemitones } from '../audio/noteUtils';
import { SevenSegmentDisplay } from './SevenSegmentDisplay';
import { HardwareSlider } from './HardwareSlider';

interface T8ConsoleProps {
  currentPattern: Pattern;
  isPlaying: boolean;
  isRecording: boolean;
  currentStep: number;
  activeTrack: TrackId;
  mutes: Record<TrackId, boolean>;
  onSelectTrack: (track: TrackId) => void;
  onToggleMute: (track: TrackId) => void;
  onBpmChange: (bpm: number) => void;
  onShuffleChange: (shuffle: number) => void;
  onDrumParamChange: (track: Exclude<TrackId, 'BASS'>, params: Partial<DrumTrackParams>) => void;
  onBassParamChange: (params: Partial<BassSynthParams>) => void;
  onMasterFxChange: (params: Partial<MasterFxParams>) => void;
  onToggleDrumStep: (stepIndex: number) => void;
  onUpdateDrumStep: (stepIndex: number, updates: Partial<DrumStep>) => void;
  onToggleBassStep: (stepIndex: number) => void;
  onUpdateBassStep: (stepIndex: number, updates: Partial<BassStep>) => void;
  onTogglePlay: () => void;
  onToggleRecord: () => void;
  onRandomizeAcid: () => void;
  onRandomizeBeat: () => void;
  onClearTrack: () => void;
  onClearPattern: () => void;
  onChangePatternLength: (len: number) => void;
  onOpenPresetMenu: () => void;
  onSaveCurrentPreset: () => void;
}

// 16 Step Keys definitions matching the silkscreen on the Roland T-8 hardware
const STEP_BUTTONS = [
  { index: 0, note: 'C', sub: 'EXIT', keyLabel: 'Z / 1', isSharp: false, midiOffset: 0 },
  { index: 1, note: 'C#', sub: 'ENTER', keyLabel: 'S / 2', isSharp: true, midiOffset: 1 },
  { index: 2, note: 'D', sub: 'SHUFFLE', keyLabel: 'X / 3', isSharp: false, midiOffset: 2 },
  { index: 3, note: 'D#', sub: 'LAST', keyLabel: 'D / 4', isSharp: true, midiOffset: 3 },
  { index: 4, note: 'E', sub: '1-16', groupSub: 'STEP', keyLabel: 'C / 5', isSharp: false, midiOffset: 4 },
  { index: 5, note: 'F', sub: '17-32', groupSub: 'STEP', keyLabel: 'V / 6', isSharp: false, midiOffset: 5 },
  { index: 6, note: 'F#', sub: 'TRG', groupSub: 'FILL', keyLabel: 'G / 7', isSharp: true, midiOffset: 6 },
  { index: 7, note: 'G', sub: 'PTN', groupSub: 'FILL', keyLabel: 'B / 8', isSharp: false, midiOffset: 7 },
  { index: 8, note: 'G#', sub: 'RHYTHM', groupSub: 'RANDOM', keyLabel: 'H / 9', isSharp: true, midiOffset: 8 },
  { index: 9, note: 'A', sub: 'BASS', groupSub: 'RANDOM', keyLabel: 'N / 0', isSharp: false, midiOffset: 9 },
  { index: 10, note: 'A#', sub: 'ALL', groupSub: 'PTN CLEAR', keyLabel: 'J / -', isSharp: true, midiOffset: 10 },
  { index: 11, note: 'B', sub: 'INST', groupSub: 'PTN CLEAR', keyLabel: 'M / =', isSharp: false, midiOffset: 11 },
  { index: 12, note: 'C', sub: 'DELAY', keyLabel: ', / [', isSharp: false, midiOffset: 12 },
  { index: 13, note: 'OCT-', sub: 'REVERB', keyLabel: '. / ]', isSharp: true, midiOffset: 0 },
  { index: 14, note: 'OCT+', sub: 'MENU', keyLabel: '/ / \\', isSharp: true, midiOffset: 0 },
  { index: 15, note: 'SLIDE', sub: 'WRITE', keyLabel: '\' / ↵', isSharp: true, midiOffset: 0 },
];

export const T8Console: React.FC<T8ConsoleProps> = ({
  currentPattern,
  isPlaying,
  isRecording,
  currentStep,
  activeTrack,
  mutes,
  onSelectTrack,
  onToggleMute,
  onBpmChange,
  onShuffleChange,
  onDrumParamChange,
  onBassParamChange,
  onMasterFxChange,
  onToggleDrumStep,
  onUpdateDrumStep,
  onToggleBassStep,
  onUpdateBassStep,
  onTogglePlay,
  onToggleRecord,
  onRandomizeAcid,
  onRandomizeBeat,
  onClearTrack,
  onClearPattern,
  onChangePatternLength,
  onOpenPresetMenu,
  onSaveCurrentPreset,
}) => {
  // Operational Modes: Normal (TR-REC), SHIFT, PATTERN / STEP LOOP, KYBD
  const [isShiftActive, setIsShiftActive] = useState(false);
  const [isPatternMode, setIsPatternMode] = useState(false);
  const [isStepLoopMode, setIsStepLoopMode] = useState(false);
  const [isKeyboardMode, setIsKeyboardMode] = useState(false);
  const [activeOctave, setActiveOctave] = useState(0); // -1, 0, +1
  const [currentStepPage, setCurrentStepPage] = useState<0 | 1>(0); // 0 = steps 1-16, 1 = steps 17-32

  // Temporary 7-segment display message
  const [displayTempMsg, setDisplayTempMsg] = useState<string | null>(null);
  const [showKeyboardGuide, setShowKeyboardGuide] = useState(false);
  const msgTimerRef = React.useRef<number | null>(null);

  // Bass Step Pitch Tuning (Hold click + Arrow keys)
  const [heldBassStep, setHeldBassStep] = useState<number | null>(null);
  const [selectedBassStep, setSelectedBassStep] = useState<number | null>(null);
  const heldBassStepRef = React.useRef<number | null>(null);
  const selectedBassStepRef = React.useRef<number | null>(null);
  const hasChangedPitchRef = React.useRef<boolean>(false);
  const pitchHandledRef = React.useRef<boolean>(false);

  const showDisplayMessage = useCallback((msg: string, duration = 1400) => {
    setDisplayTempMsg(msg);
    if (msgTimerRef.current) {
      clearTimeout(msgTimerRef.current);
    }
    msgTimerRef.current = window.setTimeout(() => {
      setDisplayTempMsg(null);
    }, duration);
  }, []);

  // Adjust TB-303 Bass pitch in semitones (+1 higher/acute, -1 lower/grave)
  const adjustBassStepPitch = useCallback((targetStep: number, semitones: number) => {
    const curStep = currentPattern.bassSteps[targetStep];
    const curNote = curStep?.note || 'C2';
    const { note: nextNote, midi: nextMidi } = shiftNoteSemitones(curNote, semitones);

    onUpdateBassStep(targetStep, {
      active: true,
      note: nextNote,
      midiNote: nextMidi,
    });
    hasChangedPitchRef.current = true;
    selectedBassStepRef.current = targetStep;
    setSelectedBassStep(targetStep);
    showDisplayMessage(nextNote, 2500);
    synth.previewVoice('BASS', nextNote);
  }, [currentPattern.bassSteps, onUpdateBassStep, showDisplayMessage]);

  // When active track changes, or toggle mute if SHIFT is active
  const handleTrackSelect = useCallback((track: TrackId, forceShift?: boolean) => {
    const effectiveShift = forceShift !== undefined ? forceShift : isShiftActive;
    if (effectiveShift) {
      const nextMuted = !mutes[track];
      onToggleMute(track);
      showDisplayMessage(nextMuted ? `Mt.${track}` : `On.${track}`);
      return;
    }
    onSelectTrack(track);
    synth.previewVoice(track);
    showDisplayMessage(`tr.${track}`);
  }, [isShiftActive, mutes, onSelectTrack, onToggleMute, showDisplayMessage]);

  // Step key handler based on active mode
  const handleStepKeyClick = useCallback((keyIndex: number, forceShift?: boolean) => {
    const stepOffset = currentStepPage * 16;
    const targetStep = keyIndex + stepOffset;
    const effectiveShift = forceShift !== undefined ? forceShift : isShiftActive;

    // SHIFT COMBINATIONS (Real Roland T-8 Functions)
    if (effectiveShift) {
      if (keyIndex === 0) {
        // EXIT / Normal mode
        setIsShiftActive(false);
        setIsPatternMode(false);
        setIsStepLoopMode(false);
        showDisplayMessage('Exit');
      } else if (keyIndex === 1) {
        // ENTER
        showDisplayMessage('Entr');
      } else if (keyIndex === 2) {
        // SHUFFLE / SWING TOGGLE
        const nextShuffle = currentPattern.shuffle >= 60 ? 0 : currentPattern.shuffle + 15;
        onShuffleChange(nextShuffle);
        showDisplayMessage(`S.${nextShuffle}`);
      } else if (keyIndex === 3) {
        // LAST STEP (16 vs 32)
        const nextLen = currentPattern.length === 16 ? 32 : 16;
        onChangePatternLength(nextLen);
        showDisplayMessage(`L.${nextLen}`);
      } else if (keyIndex === 4) {
        // STEP 1-16 PAGE
        setCurrentStepPage(0);
        showDisplayMessage('P.1-16');
      } else if (keyIndex === 5) {
        // STEP 17-32 PAGE
        if (currentPattern.length < 32) {
          onChangePatternLength(32);
        }
        setCurrentStepPage(1);
        showDisplayMessage('P.17-32');
      } else if (keyIndex === 6 || keyIndex === 7) {
        // FILL TRG / FILL PTN
        synth.previewVoice('BD');
        synth.previewVoice('SD');
        synth.previewVoice('CP');
        showDisplayMessage('FILL');
      } else if (keyIndex === 8) {
        // RANDOM RHYTHM
        onRandomizeBeat();
        showDisplayMessage('rnd.d');
      } else if (keyIndex === 9) {
        // RANDOM BASS
        onRandomizeAcid();
        showDisplayMessage('rnd.b');
      } else if (keyIndex === 10) {
        // PTN CLEAR ALL (Shift + A# or Shift + J / - / Backspace / Delete)
        onClearPattern();
        showDisplayMessage('CL.AL');
      } else if (keyIndex === 11) {
        // PTN CLEAR INST (Shift + B or Shift + M / =)
        onClearTrack();
        showDisplayMessage(`CL.${activeTrack}`);
      } else if (keyIndex === 12) {
        // DELAY TOGGLE / TWEAK
        const nextSend = currentPattern.masterFx.delaySend > 0 ? 0 : 40;
        onMasterFxChange({ delaySend: nextSend });
        showDisplayMessage(nextSend > 0 ? 'dL.on' : 'dL.oF');
      } else if (keyIndex === 13) {
        // REVERB TOGGLE / TWEAK
        const nextSend = currentPattern.masterFx.reverbSend > 0 ? 0 : 45;
        onMasterFxChange({ reverbSend: nextSend });
        showDisplayMessage(nextSend > 0 ? 'rb.on' : 'rb.oF');
      } else if (keyIndex === 14) {
        // MENU / PRESETS
        onOpenPresetMenu();
      } else if (keyIndex === 15) {
        // WRITE / SAVE
        onSaveCurrentPreset();
        showDisplayMessage('SAVd');
      }
      return;
    }

    // PATTERN SELECT MODE
    if (isPatternMode) {
      if (keyIndex < 8) {
        showDisplayMessage(`Pt.0${keyIndex + 1}`);
      }
      return;
    }

    // STEP LOOP ROLL MODE
    if (isStepLoopMode) {
      const loopLens = [1, 2, 4, 8, 16];
      const selectedLoop = loopLens[keyIndex % loopLens.length];
      synth.setStepLoop(selectedLoop);
      showDisplayMessage(`LP.${selectedLoop}`);
      return;
    }

    // KEYBOARD 303 ACID PLAY / REC MODE
    if (isKeyboardMode) {
      if (keyIndex <= 12) {
        // Notes C0 to C1
        const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C'];
        const noteName = notes[keyIndex];
        const oct = 2 + activeOctave + (keyIndex === 12 ? 1 : 0);
        const fullNote = `${noteName}${oct}`;
        const midi = 36 + (activeOctave * 12) + keyIndex;

        // Preview sound immediately
        synth.previewVoice('BASS');

        // If recording or targeting active step, record note
        if (targetStep < currentPattern.length) {
          onUpdateBassStep(targetStep, {
            active: true,
            note: fullNote,
            midiNote: midi,
          });
        }
        showDisplayMessage(fullNote);
      } else if (keyIndex === 13) {
        // OCT-
        setActiveOctave((prev) => Math.max(-2, prev - 1));
        showDisplayMessage(`oc.${activeOctave - 1}`);
      } else if (keyIndex === 14) {
        // OCT+
        setActiveOctave((prev) => Math.min(2, prev + 1));
        showDisplayMessage(`oc.${activeOctave + 1}`);
      } else if (keyIndex === 15) {
        // SLIDE toggle on step
        if (targetStep < currentPattern.length) {
          const curSlide = currentPattern.bassSteps[targetStep]?.slide;
          onUpdateBassStep(targetStep, { slide: !curSlide });
          showDisplayMessage(!curSlide ? 'SL.on' : 'SL.oF');
        }
      }
      return;
    }

    // STANDARD TR-REC STEP PROGRAMMING
    if (activeTrack === 'BASS') {
      onToggleBassStep(targetStep);
      const isNowActive = !currentPattern.bassSteps[targetStep]?.active;
      const note = currentPattern.bassSteps[targetStep]?.note || 'C2';
      showDisplayMessage(isNowActive ? note : '----', 2000);
      if (isNowActive) {
        selectedBassStepRef.current = targetStep;
        setSelectedBassStep(targetStep);
        synth.previewVoice('BASS', note);
      }
    } else {
      const track = activeTrack as Exclude<TrackId, 'BASS'>;
      onToggleDrumStep(targetStep);
      const isNowActive = !currentPattern.drumSteps[track]?.[targetStep]?.active;
      showDisplayMessage(isNowActive ? `${track}.${targetStep + 1}` : '----');
    }
  }, [
    isShiftActive,
    currentStepPage,
    currentPattern,
    isPatternMode,
    isStepLoopMode,
    isKeyboardMode,
    activeOctave,
    activeTrack,
    onShuffleChange,
    onChangePatternLength,
    onRandomizeBeat,
    onRandomizeAcid,
    onClearPattern,
    onClearTrack,
    onMasterFxChange,
    onOpenPresetMenu,
    onSaveCurrentPreset,
    onUpdateBassStep,
    onToggleBassStep,
    onToggleDrumStep,
    showDisplayMessage,
  ]);

  // PHYSICAL KEYBOARD LISTENER (Shift Key & Roland T-8 Hardware Shortcuts)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept when user is typing in standard inputs (e.g. BPM or Modal inputs)
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      // SHIFT KEY PRESSED
      if (e.key === 'Shift') {
        setIsShiftActive(true);
        return;
      }

      const hasShift = e.shiftKey || isShiftActive;

      // Spacebar -> Toggle Play / Stop
      if (e.code === 'Space') {
        e.preventDefault();
        onTogglePlay();
        return;
      }

      // Escape -> Reset Shift / Sub-modes (T-8 EXIT button)
      if (e.key === 'Escape') {
        e.preventDefault();
        setIsShiftActive(false);
        setIsPatternMode(false);
        setIsStepLoopMode(false);
        showDisplayMessage('Exit');
        return;
      }

      // Track selection: Alt/Ctrl + 1-5 or F1-F5 (with Shift -> toggle mute)
      if (e.altKey || e.ctrlKey) {
        if (e.key === '1') { e.preventDefault(); handleTrackSelect('BD', hasShift); return; }
        if (e.key === '2') { e.preventDefault(); handleTrackSelect('SD', hasShift); return; }
        if (e.key === '3') { e.preventDefault(); handleTrackSelect('CP', hasShift); return; }
        if (e.key === '4') { e.preventDefault(); handleTrackSelect('CH', hasShift); return; }
        if (e.key === '5') { e.preventDefault(); handleTrackSelect('BASS', hasShift); return; }
      }
      if (e.key === 'F1') { e.preventDefault(); handleTrackSelect('BD', hasShift); return; }
      if (e.key === 'F2') { e.preventDefault(); handleTrackSelect('SD', hasShift); return; }
      if (e.key === 'F3') { e.preventDefault(); handleTrackSelect('CP', hasShift); return; }
      if (e.key === 'F4') { e.preventDefault(); handleTrackSelect('CH', hasShift); return; }
      if (e.key === 'F5') { e.preventDefault(); handleTrackSelect('BASS', hasShift); return; }

      // Bass Step Pitch Tuning:
      // While holding click on a bass step (or with step selected):
      // Arrow Right / Up -> pitch becomes more acute / higher (+1 semitone)
      // Arrow Left / Down -> pitch becomes more grave / lower (-1 semitone)
      if (
        activeTrack === 'BASS' &&
        (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'ArrowDown')
      ) {
        const targetStep = heldBassStepRef.current !== null ? heldBassStepRef.current : selectedBassStepRef.current;
        if (targetStep !== null) {
          e.preventDefault();
          const isUp = e.key === 'ArrowRight' || e.key === 'ArrowUp';
          adjustBassStepPitch(targetStep, isUp ? 1 : -1);
          return;
        }
      }

      // Mode toggles
      if (e.code === 'KeyK' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setIsKeyboardMode((prev) => {
          const next = !prev;
          showDisplayMessage(next ? 'KYbd' : 'StEP');
          return next;
        });
        return;
      }
      if (e.code === 'KeyP' && !hasShift && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setIsPatternMode((prev) => {
          const next = !prev;
          setIsStepLoopMode(false);
          showDisplayMessage(next ? 'PTN' : 'norm');
          return next;
        });
        return;
      }
      if (e.code === 'KeyL' && !hasShift && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setIsStepLoopMode((prev) => {
          const next = !prev;
          setIsPatternMode(false);
          showDisplayMessage(next ? 'LOOP' : 'norm');
          return next;
        });
        return;
      }
      if (e.code === 'KeyR' && !hasShift && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        onToggleRecord();
        return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        setCurrentStepPage((prev) => {
          const next = prev === 0 ? 1 : 0;
          showDisplayMessage(next === 0 ? 'P.1-16' : 'P.17-32');
          return next;
        });
        return;
      }

      // Step / Note key resolution (0-15)
      let targetIndex: number | null = null;

      // Special priority combinations for Clear All & Clear Inst:
      if (hasShift && (e.code === 'Backspace' || e.code === 'Delete')) {
        e.preventDefault();
        handleStepKeyClick(10, true); // PTN CLEAR ALL
        return;
      }

      // Piano Chromatic Keys:
      // Z=0(C), S=1(C#), X=2(D), D=3(D#), C=4(E), V=5(F), G=6(F#), B=7(G)/11(B), H=8(G#), N=9(A), J=10(A#), M=11(B), ,=12(C), .=13(OCT-), /=14(OCT+), '=15(SLIDE)
      switch (e.code) {
        case 'KeyZ': targetIndex = 0; break;
        case 'KeyS': targetIndex = 1; break;
        case 'KeyX': targetIndex = 2; break;
        case 'KeyD': targetIndex = 3; break;
        case 'KeyC': targetIndex = 4; break;
        case 'KeyV': targetIndex = 5; break;
        case 'KeyG': targetIndex = 6; break;
        case 'KeyB':
          // In Shift mode, key 'B' directly matches Roland T-8 step 11: PTN CLEAR INST
          targetIndex = hasShift ? 11 : 7;
          break;
        case 'KeyH': targetIndex = 8; break;
        case 'KeyN': targetIndex = 9; break;
        case 'KeyJ': targetIndex = 10; break; // Step 10 (A#) -> PTN CLEAR ALL in Shift mode!
        case 'KeyM': targetIndex = 11; break; // Step 11 (B) -> PTN CLEAR INST in Shift mode!
        case 'Comma': targetIndex = 12; break;
        case 'Period': targetIndex = 13; break;
        case 'Slash': targetIndex = 14; break;
        case 'Quote': targetIndex = 15; break;

        // Number row (1 to 16)
        case 'Digit1': targetIndex = 0; break;
        case 'Digit2': targetIndex = 1; break;
        case 'Digit3': targetIndex = 2; break;
        case 'Digit4': targetIndex = 3; break;
        case 'Digit5': targetIndex = 4; break;
        case 'Digit6': targetIndex = 5; break;
        case 'Digit7': targetIndex = 6; break;
        case 'Digit8': targetIndex = 7; break;
        case 'Digit9': targetIndex = 8; break;
        case 'Digit0': targetIndex = 9; break;
        case 'Minus': targetIndex = 10; break; // Step 10 (A#) -> PTN CLEAR ALL in Shift mode!
        case 'Equal': targetIndex = 11; break; // Step 11 (B) -> PTN CLEAR INST in Shift mode!
        case 'BracketLeft': targetIndex = 12; break;
        case 'BracketRight': targetIndex = 13; break;
        case 'Backslash': targetIndex = 14; break;
        case 'Enter': targetIndex = 15; break;

        // Direct letter matches:
        case 'KeyA':
          // Roland T-8 step 9 is 'A' (RANDOM BASS) and step 10 is 'A#' (PTN CLEAR ALL)
          targetIndex = 9;
          break;
        case 'KeyR':
          if (hasShift) {
            targetIndex = 8; // RANDOM RHYTHM
          }
          break;
        default:
          break;
      }

      if (targetIndex !== null) {
        e.preventDefault();
        handleStepKeyClick(targetIndex, hasShift);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Shift') {
        setIsShiftActive(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [
    isShiftActive,
    activeTrack,
    adjustBassStepPitch,
    handleStepKeyClick,
    handleTrackSelect,
    onTogglePlay,
    onToggleRecord,
    showDisplayMessage,
  ]);

  // Global pointer up handler to ensure release of held bass step
  useEffect(() => {
    const handleGlobalPointerUp = () => {
      if (heldBassStepRef.current !== null) {
        heldBassStepRef.current = null;
        setHeldBassStep(null);
      }
    };
    window.addEventListener('pointerup', handleGlobalPointerUp);
    return () => {
      window.removeEventListener('pointerup', handleGlobalPointerUp);
    };
  }, []);

  // Compute active step status for 16 buttons
  const stepOffset = currentStepPage * 16;
  const isDrumTrack = activeTrack !== 'BASS';

  return (
    <div
      className="w-full max-w-5xl mx-auto bg-[#141414] rounded-2xl border-2 border-[#262626] shadow-[0_30px_90px_rgba(0,0,0,0.95)] p-4 sm:p-6 flex flex-col gap-4 relative select-none font-sans text-gray-200"
      style={{
        backgroundImage: 'radial-gradient(ellipse at 50% 0%, #1e1e1e 0%, #101010 100%)',
      }}
    >
      {/* ========================================================================= */}
      {/* 1. TOP HARDWARE HEADER: BRANDING, CHARGE LED & TOP 3.5mm JACKS           */}
      {/* ========================================================================= */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        {/* Left: Roland Logo & T-8 Model Badge */}
        <div className="flex items-center gap-3">
          <div className="flex flex-col">
            <span className="font-extrabold tracking-widest text-white text-base sm:text-lg uppercase leading-none font-sans">
              Roland
            </span>
            <span className="font-mono font-bold text-[11px] text-gray-300 tracking-wider">
              T-8
            </span>
          </div>
        </div>

        {/* Center: CHARGE LED Indicator */}
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981]" />
          <span className="text-[8.5px] font-mono text-gray-400 font-bold uppercase tracking-wider">
            CHARGE
          </span>
        </div>

        {/* Right: 3.5mm Jacks & Master Volume Knob */}
        <div className="flex items-center gap-2 sm:gap-4">
          {/* SYNC IN / OUT */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1">
              <div className="w-3.5 h-3.5 rounded-full bg-black border border-gray-600 shadow-inner flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-[#1e1e1e]" />
              </div>
              <div className="w-3.5 h-3.5 rounded-full bg-black border border-gray-600 shadow-inner flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-[#1e1e1e]" />
              </div>
            </div>
            <span className="text-[7.5px] font-mono text-gray-400 font-bold tracking-tight mt-0.5 whitespace-nowrap">
              IN—SYNC—OUT
            </span>
          </div>

          {/* MIX IN / OUT */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1">
              <div className="w-3.5 h-3.5 rounded-full bg-black border border-gray-600 shadow-inner flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-[#1e1e1e]" />
              </div>
              <div className="w-3.5 h-3.5 rounded-full bg-black border border-gray-600 shadow-inner flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-[#1e1e1e]" />
              </div>
            </div>
            <span className="text-[7.5px] font-mono text-gray-400 font-bold tracking-tight mt-0.5 whitespace-nowrap">
              IN—MIX—OUT
            </span>
          </div>

          {/* Headphone Jack */}
          <div className="flex flex-col items-center">
            <div className="w-3.5 h-3.5 rounded-full bg-black border border-gray-600 shadow-inner flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-[#1e1e1e]" />
            </div>
            <span className="text-[8px] text-gray-400 font-bold mt-0.5">🎧</span>
          </div>

          {/* Master Volume Vertical Slider */}
          <div className="flex flex-col items-center">
            <HardwareSlider
              label="VOL"
              value={currentPattern.masterFx.masterVolume}
              min={0}
              max={100}
              height={58}
              color="white"
              defaultValue={85}
              onChange={(val) => {
                onMasterFxChange({ masterVolume: val });
                showDisplayMessage(`v.${Math.round(val)}`);
              }}
            />
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. MAIN CONSOLE MATRIX: LEFT (DISPLAY & TEMPO) + 7 CHANNEL STRIPS          */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-12 gap-1.5 sm:gap-2 md:gap-3 items-start w-full">
        {/* ----------------------------------------------------------------------- */}
        {/* LEFT COLUMN: 7-SEGMENT LED DISPLAY, TEMPO/VALUE SLIDER, SHIFT & TRANSPORT */}
        {/* ----------------------------------------------------------------------- */}
        <div className="col-span-3 flex flex-col items-center gap-1.5 sm:gap-2 bg-[#0d0d0d] p-1.5 sm:p-2.5 md:p-3 rounded-xl border border-white/5 shadow-inner">
          {/* Red 7-Segment Display with Direct Click-to-Type input for BPM */}
          <div className="w-full flex flex-col items-center">
            <SevenSegmentDisplay
              bpm={currentPattern.bpm}
              onBpmChange={(bpm) => {
                onBpmChange(bpm);
                showDisplayMessage(`${bpm.toFixed(1)}`);
              }}
              tempMessage={displayTempMsg}
            />
          </div>

          {/* TEMPO / VALUE Vertical Precision Slider */}
          <div className="flex flex-col items-center mt-0.5 sm:mt-1 touch-none w-full">
            <HardwareSlider
              label="TEMPO / VALUE"
              value={currentPattern.bpm}
              min={40}
              max={300}
              step={0.5}
              height={92}
              color="orange"
              defaultValue={128}
              unit=" BPM"
              onChange={(val) => {
                const rounded = Math.round(val * 10) / 10;
                onBpmChange(rounded);
              }}
              onParamTweak={(name, val) => {
                showDisplayMessage(val);
              }}
            />
          </div>

          {/* Button Row: SHIFT & PATTERN / STEP LOOP */}
          <div className="grid grid-cols-2 gap-1 sm:gap-2 w-full mt-0.5 sm:mt-1">
            {/* SHIFT BUTTON */}
            <button
              onClick={() => {
                const next = !isShiftActive;
                setIsShiftActive(next);
                showDisplayMessage(next ? 'SHFT' : 'norm');
              }}
              className={`py-1 sm:py-1.5 px-1 sm:px-2 rounded text-[8px] sm:text-[10px] font-mono font-bold uppercase tracking-wider border transition-all active:scale-95 flex items-center justify-center touch-manipulation ${
                isShiftActive
                  ? 'bg-[#2a1100] border-orange-500 text-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.5)]'
                  : 'bg-[#181818] border-gray-700 text-gray-300 hover:bg-[#222222]'
              }`}
            >
              SHIFT
            </button>

            {/* PATTERN / STEP LOOP BUTTON */}
            <button
              onClick={() => {
                if (isShiftActive) {
                  // Toggle step loop mode
                  const nextLoop = !isStepLoopMode;
                  setIsStepLoopMode(nextLoop);
                  setIsPatternMode(false);
                  showDisplayMessage(nextLoop ? 'LOOP' : 'norm');
                } else {
                  // Toggle pattern select mode
                  const nextPtn = !isPatternMode;
                  setIsPatternMode(nextPtn);
                  setIsStepLoopMode(false);
                  showDisplayMessage(nextPtn ? 'PTN' : 'norm');
                }
              }}
              className={`py-0.5 sm:py-1 px-0.5 sm:px-1.5 rounded text-[7.5px] sm:text-[9.5px] font-mono font-bold uppercase tracking-tight border transition-all active:scale-95 flex flex-col items-center justify-center leading-tight touch-manipulation ${
                isPatternMode || isStepLoopMode
                  ? 'bg-[#2a1100] border-orange-500 text-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.5)]'
                  : 'bg-[#181818] border-gray-700 text-gray-300 hover:bg-[#222222]'
              }`}
            >
              <span>PTN</span>
              <span className="text-[6px] sm:text-[7.5px] text-gray-400">LOOP</span>
            </button>
          </div>

          {/* Transport Row: PLAY (▶) & REC (●) */}
          <div className="grid grid-cols-2 gap-1 sm:gap-2 w-full mt-0.5 sm:mt-1">
            {/* PLAY BUTTON (▶) */}
            <button
              onClick={onTogglePlay}
              className={`py-1.5 sm:py-2 px-1.5 sm:px-3 rounded border transition-all active:scale-95 flex items-center justify-center gap-1 shadow-md touch-manipulation ${
                isPlaying
                  ? 'bg-emerald-500 text-black border-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.8)]'
                  : 'bg-[#1a1a1a] border-gray-700 text-emerald-400 hover:bg-[#252525] hover:border-emerald-600/50'
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current">
                <polygon points="6,4 20,12 6,20" />
              </svg>
            </button>

            {/* REC BUTTON (●) */}
            <button
              onClick={onToggleRecord}
              title={isRecording ? 'Stop Recording & Save MP3 Audio' : 'Record Live Jam to MP3 (●)'}
              className={`py-1.5 sm:py-2 px-1.5 sm:px-3 rounded border transition-all active:scale-95 flex items-center justify-center gap-1 shadow-md touch-manipulation ${
                isRecording
                  ? 'bg-red-600 text-white border-red-400 shadow-[0_0_15px_rgba(239,68,68,0.8)] animate-pulse'
                  : 'bg-[#1a1a1a] border-gray-700 text-red-500 hover:bg-[#252525] hover:border-red-600/50'
              }`}
            >
              <div className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 rounded-full bg-current" />
            </button>
          </div>
        </div>

        {/* ----------------------------------------------------------------------- */}
        {/* 7 CHANNEL STRIPS: BD, SD, CP/TOM, CH/OH, BASS 1, BASS FILTER 2, FX       */}
        {/* ----------------------------------------------------------------------- */}
        <div className="col-span-9 grid grid-cols-7 gap-0.5 sm:gap-1.5 md:gap-2 items-stretch bg-[#0d0d0d] p-1 sm:p-2 md:p-3 rounded-xl border border-white/5">
          {/* =================================================================== */}
          {/* COLUMN 1: BASS DRUM (BD)                                            */}
          {/* =================================================================== */}
          <div className="flex flex-col items-center justify-between border-r border-white/10 pr-0.5 sm:pr-1 py-0.5 sm:py-1">
            {/* LEVEL (Red Slider) */}
            <HardwareSlider
              label="LEVEL"
              collar="red"
              height={78}
              value={currentPattern.drumParams.BD.level}
              min={0}
              max={100}
              defaultValue={85}
              onChange={(val) => {
                onDrumParamChange('BD', { level: val });
                showDisplayMessage(`L.${Math.round(val)}`);
              }}
            />

            {/* TUNE (Red Accent) */}
            <HardwareSlider
              label="TUNE"
              color="red"
              height={66}
              value={currentPattern.drumParams.BD.tune}
              min={0}
              max={100}
              defaultValue={50}
              onChange={(val) => {
                onDrumParamChange('BD', { tune: val });
                showDisplayMessage(`t.${Math.round(val)}`);
              }}
            />

            {/* DECAY Button */}
            <button
              onClick={() => {
                const nextDecay = currentPattern.drumParams.BD.decay >= 90 ? 30 : currentPattern.drumParams.BD.decay + 25;
                onDrumParamChange('BD', { decay: nextDecay });
                showDisplayMessage(`d.${nextDecay}`);
              }}
              className={`w-full py-0.5 sm:py-1 rounded text-[7px] sm:text-[8px] font-mono font-bold uppercase transition active:scale-95 mt-0.5 sm:mt-1 border touch-manipulation ${
                currentPattern.drumParams.BD.decay > 55
                  ? 'bg-[#2a1100] text-orange-400 border-orange-500/60 shadow-[0_0_6px_rgba(249,115,22,0.4)]'
                  : 'bg-[#1a1a1a] text-gray-400 border-gray-800 hover:bg-[#252525]'
              }`}
            >
              DECAY
            </button>

            {/* BASS DRUM Trigger / Select Pad */}
            <button
              onClick={(e) => handleTrackSelect('BD', isShiftActive || e.shiftKey)}
              className={`w-full py-1.5 sm:py-2.5 rounded text-[7.5px] sm:text-[8.5px] font-mono font-extrabold uppercase leading-tight transition-all active:scale-95 mt-0.5 sm:mt-1 border touch-manipulation ${
                activeTrack === 'BD'
                  ? 'bg-[#ff2a2a] text-black border-red-400 shadow-[0_0_12px_rgba(255,42,42,0.8)]'
                  : 'bg-[#181818] text-gray-300 border-gray-700 hover:bg-[#252525] hover:text-white'
              } ${mutes.BD ? 'opacity-45 ring-1 ring-red-500/70 line-through decoration-red-400' : ''}`}
            >
              <span>BASS</span>
              <br />
              <span>DRUM</span>
            </button>
          </div>

          {/* =================================================================== */}
          {/* COLUMN 2: SNARE DRUM (SD)                                           */}
          {/* =================================================================== */}
          <div className="flex flex-col items-center justify-between border-r border-white/10 pr-0.5 sm:pr-1 py-0.5 sm:py-1">
            {/* LEVEL (Orange Slider) */}
            <HardwareSlider
              label="LEVEL"
              collar="orange"
              height={78}
              value={currentPattern.drumParams.SD.level}
              min={0}
              max={100}
              defaultValue={80}
              onChange={(val) => {
                onDrumParamChange('SD', { level: val });
                showDisplayMessage(`L.${Math.round(val)}`);
              }}
            />

            {/* TUNE */}
            <HardwareSlider
              label="TUNE"
              color="orange"
              height={66}
              value={currentPattern.drumParams.SD.tune}
              min={0}
              max={100}
              defaultValue={50}
              onChange={(val) => {
                onDrumParamChange('SD', { tune: val });
                showDisplayMessage(`t.${Math.round(val)}`);
              }}
            />

            {/* DECAY Button */}
            <button
              onClick={() => {
                const nextDecay = currentPattern.drumParams.SD.decay >= 90 ? 30 : currentPattern.drumParams.SD.decay + 25;
                onDrumParamChange('SD', { decay: nextDecay });
                showDisplayMessage(`d.${nextDecay}`);
              }}
              className={`w-full py-0.5 sm:py-1 rounded text-[7px] sm:text-[8px] font-mono font-bold uppercase transition active:scale-95 mt-0.5 sm:mt-1 border touch-manipulation ${
                currentPattern.drumParams.SD.decay > 55
                  ? 'bg-[#2a1100] text-orange-400 border-orange-500/60 shadow-[0_0_6px_rgba(249,115,22,0.4)]'
                  : 'bg-[#1a1a1a] text-gray-400 border-gray-800 hover:bg-[#252525]'
              }`}
            >
              DECAY
            </button>

            {/* SNARE DRUM Trigger / Select Pad */}
            <button
              onClick={(e) => handleTrackSelect('SD', isShiftActive || e.shiftKey)}
              className={`w-full py-1.5 sm:py-2.5 rounded text-[7.5px] sm:text-[8.5px] font-mono font-extrabold uppercase leading-tight transition-all active:scale-95 mt-0.5 sm:mt-1 border touch-manipulation ${
                activeTrack === 'SD'
                  ? 'bg-[#ff7700] text-black border-orange-400 shadow-[0_0_12px_rgba(255,119,0,0.8)]'
                  : 'bg-[#181818] text-gray-300 border-gray-700 hover:bg-[#252525] hover:text-white'
              } ${mutes.SD ? 'opacity-45 ring-1 ring-red-500/70 line-through decoration-red-400' : ''}`}
            >
              <span>SNARE</span>
              <br />
              <span>DRUM</span>
            </button>
          </div>

          {/* =================================================================== */}
          {/* COLUMN 3: HAND CLAP / TOM                                           */}
          {/* =================================================================== */}
          <div className="flex flex-col items-center justify-between border-r border-white/10 pr-0.5 sm:pr-1 py-0.5 sm:py-1">
            {/* LEVEL (Yellow Slider) */}
            <HardwareSlider
              label="LEVEL"
              collar="yellow"
              height={78}
              value={currentPattern.drumParams.CP.level}
              min={0}
              max={100}
              defaultValue={80}
              onChange={(val) => {
                onDrumParamChange('CP', { level: val });
                onDrumParamChange('LT', { level: val });
                onDrumParamChange('HT', { level: val });
                showDisplayMessage(`L.${Math.round(val)}`);
              }}
            />

            {/* TUNE */}
            <HardwareSlider
              label="TUNE"
              color="yellow"
              height={66}
              value={currentPattern.drumParams.CP.tune}
              min={0}
              max={100}
              defaultValue={50}
              onChange={(val) => {
                onDrumParamChange('CP', { tune: val });
                onDrumParamChange('LT', { tune: val });
                onDrumParamChange('HT', { tune: val });
                showDisplayMessage(`t.${Math.round(val)}`);
              }}
            />

            {/* HAND CLAP Button */}
            <button
              onClick={(e) => handleTrackSelect('CP', isShiftActive || e.shiftKey)}
              className={`w-full py-0.5 sm:py-1 rounded text-[6.5px] sm:text-[8px] font-mono font-bold uppercase transition active:scale-95 mt-0.5 sm:mt-1 border touch-manipulation truncate ${
                activeTrack === 'CP'
                  ? 'bg-[#ffd700] text-black border-yellow-300 shadow-[0_0_10px_rgba(255,215,0,0.8)]'
                  : 'bg-[#1a1a1a] text-gray-400 border-gray-800 hover:bg-[#252525]'
              } ${mutes.CP ? 'opacity-45 ring-1 ring-red-500/70 line-through decoration-red-400' : ''}`}
            >
              HAND CLAP
            </button>

            {/* TOM Button */}
            <button
              onClick={(e) => handleTrackSelect('LT', isShiftActive || e.shiftKey)}
              className={`w-full py-1.5 sm:py-2.5 rounded text-[7.5px] sm:text-[8.5px] font-mono font-extrabold uppercase leading-tight transition-all active:scale-95 mt-0.5 sm:mt-1 border touch-manipulation ${
                activeTrack === 'LT' || activeTrack === 'HT'
                  ? 'bg-[#ffd700] text-black border-yellow-300 shadow-[0_0_12px_rgba(255,215,0,0.8)]'
                  : 'bg-[#181818] text-gray-300 border-gray-700 hover:bg-[#252525] hover:text-white'
              } ${mutes.LT ? 'opacity-45 ring-1 ring-red-500/70 line-through decoration-red-400' : ''}`}
            >
              TOM
            </button>
          </div>

          {/* =================================================================== */}
          {/* COLUMN 4: HIHAT (CH / OH)                                           */}
          {/* =================================================================== */}
          <div className="flex flex-col items-center justify-between border-r border-white/10 pr-0.5 sm:pr-1 py-0.5 sm:py-1">
            {/* LEVEL (White Slider) */}
            <HardwareSlider
              label="LEVEL"
              collar="white"
              height={78}
              value={currentPattern.drumParams.CH.level}
              min={0}
              max={100}
              defaultValue={80}
              onChange={(val) => {
                onDrumParamChange('CH', { level: val });
                onDrumParamChange('OH', { level: val });
                showDisplayMessage(`L.${Math.round(val)}`);
              }}
            />

            {/* DECAY */}
            <HardwareSlider
              label="DECAY"
              color="white"
              height={66}
              value={currentPattern.drumParams.OH.decay}
              min={0}
              max={100}
              defaultValue={60}
              onChange={(val) => {
                onDrumParamChange('CH', { decay: val / 2 });
                onDrumParamChange('OH', { decay: val });
                showDisplayMessage(`d.${Math.round(val)}`);
              }}
            />

            {/* CLOSED HIHAT Button */}
            <button
              onClick={(e) => handleTrackSelect('CH', isShiftActive || e.shiftKey)}
              className={`w-full py-0.5 sm:py-1 rounded text-[6.5px] sm:text-[7.5px] font-mono font-bold uppercase transition active:scale-95 mt-0.5 sm:mt-1 border truncate touch-manipulation ${
                activeTrack === 'CH'
                  ? 'bg-white text-black border-gray-300 shadow-[0_0_10px_rgba(255,255,255,0.8)]'
                  : 'bg-[#1a1a1a] text-gray-400 border-gray-800 hover:bg-[#252525]'
              } ${mutes.CH ? 'opacity-45 ring-1 ring-red-500/70 line-through decoration-red-400' : ''}`}
            >
              CLOSED
            </button>

            {/* OPEN HIHAT Button */}
            <button
              onClick={(e) => handleTrackSelect('OH', isShiftActive || e.shiftKey)}
              className={`w-full py-1.5 sm:py-2.5 rounded text-[7.5px] sm:text-[8.5px] font-mono font-extrabold uppercase leading-tight transition-all active:scale-95 mt-0.5 sm:mt-1 border touch-manipulation ${
                activeTrack === 'OH'
                  ? 'bg-white text-black border-gray-300 shadow-[0_0_12px_rgba(255,255,255,0.8)]'
                  : 'bg-[#181818] text-gray-300 border-gray-700 hover:bg-[#252525] hover:text-white'
              } ${mutes.OH ? 'opacity-45 ring-1 ring-red-500/70 line-through decoration-red-400' : ''}`}
            >
              <span>OPEN</span>
              <br />
              <span>HIHAT</span>
            </button>
          </div>

          {/* =================================================================== */}
          {/* COLUMN 5: BASS (TB-303 SECTION 1)                                   */}
          {/* =================================================================== */}
          <div className="flex flex-col items-center justify-between border-r border-white/10 pr-0.5 sm:pr-1 py-0.5 sm:py-1">
            {/* LEVEL (White Slider) */}
            <HardwareSlider
              label="LEVEL"
              collar="white"
              height={74}
              value={currentPattern.bassParams.level}
              min={0}
              max={100}
              defaultValue={85}
              onChange={(val) => {
                onBassParamChange({ level: val });
                showDisplayMessage(`L.${Math.round(val)}`);
              }}
            />

            {/* PITCH */}
            <HardwareSlider
              label="PITCH"
              color="orange"
              height={62}
              value={currentPattern.bassParams.tuning}
              min={-12}
              max={12}
              defaultValue={0}
              onChange={(val) => {
                onBassParamChange({ tuning: val });
                showDisplayMessage(`P.${val >= 0 ? '+' : ''}${val}`);
              }}
            />

            {/* DECAY */}
            <HardwareSlider
              label="DECAY"
              color="orange"
              height={62}
              value={currentPattern.bassParams.decay}
              min={0.05}
              max={2.5}
              step={0.05}
              defaultValue={0.65}
              onChange={(val) => {
                onBassParamChange({ decay: val });
                showDisplayMessage(`d.${val.toFixed(2)}`);
              }}
            />

            {/* BASS Button */}
            <button
              onClick={(e) => handleTrackSelect('BASS', isShiftActive || e.shiftKey)}
              className={`w-full py-1.5 sm:py-2.5 rounded text-[7.5px] sm:text-[9px] font-mono font-extrabold uppercase leading-tight transition-all active:scale-95 mt-0.5 sm:mt-1 border touch-manipulation ${
                activeTrack === 'BASS'
                  ? 'bg-orange-500 text-black border-orange-400 shadow-[0_0_12px_rgba(249,115,22,0.8)]'
                  : 'bg-[#181818] text-gray-300 border-gray-700 hover:bg-[#252525] hover:text-white'
              } ${mutes.BASS ? 'opacity-45 ring-1 ring-red-500/70 line-through decoration-red-400' : ''}`}
            >
              BASS
            </button>
          </div>

          {/* =================================================================== */}
          {/* COLUMN 6: BASS FILTER / TB-303 SECTION 2                            */}
          {/* =================================================================== */}
          <div className="flex flex-col items-center justify-between border-r border-white/10 pr-0.5 sm:pr-1 py-0.5 sm:py-1">
            {/* CUTOFF */}
            <HardwareSlider
              label="CUTOFF"
              color="orange"
              height={74}
              value={currentPattern.bassParams.cutoff}
              min={40}
              max={8000}
              defaultValue={650}
              formatValue={(v) => `${Math.round(v)}`}
              onChange={(val) => {
                onBassParamChange({ cutoff: val });
                showDisplayMessage(`C.${Math.round(val)}`);
              }}
            />

            {/* RESO */}
            <HardwareSlider
              label="RESO"
              color="orange"
              height={62}
              value={currentPattern.bassParams.resonance}
              min={0.1}
              max={24}
              step={0.2}
              defaultValue={14}
              onChange={(val) => {
                onBassParamChange({ resonance: val });
                showDisplayMessage(`r.${val.toFixed(1)}`);
              }}
            />

            {/* ENV MOD */}
            <HardwareSlider
              label="ENV MOD"
              color="orange"
              height={62}
              value={currentPattern.bassParams.envMod}
              min={0}
              max={100}
              defaultValue={70}
              onChange={(val) => {
                onBassParamChange({ envMod: val });
                showDisplayMessage(`E.${Math.round(val)}`);
              }}
            />

            {/* KYBD Button */}
            <button
              onClick={() => {
                const nextKybd = !isKeyboardMode;
                setIsKeyboardMode(nextKybd);
                showDisplayMessage(nextKybd ? 'KYbd' : 'StEP');
              }}
              className={`w-full py-1.5 sm:py-2.5 rounded text-[7.5px] sm:text-[8.5px] font-mono font-extrabold uppercase leading-tight transition-all active:scale-95 mt-0.5 sm:mt-1 border touch-manipulation ${
                isKeyboardMode
                  ? 'bg-orange-500 text-black border-orange-400 shadow-[0_0_12px_rgba(249,115,22,0.8)]'
                  : 'bg-[#181818] text-gray-300 border-gray-700 hover:bg-[#252525] hover:text-white'
              }`}
            >
              KYBD
            </button>
          </div>

          {/* =================================================================== */}
          {/* COLUMN 7: FX & ACCENT                                               */}
          {/* =================================================================== */}
          <div className="flex flex-col items-center justify-between py-0.5 sm:py-1">
            {/* DELAY */}
            <HardwareSlider
              label="DELAY"
              color="cyan"
              height={74}
              value={currentPattern.masterFx.delaySend}
              min={0}
              max={100}
              defaultValue={35}
              onChange={(val) => {
                onMasterFxChange({ delaySend: val });
                showDisplayMessage(`dL.${Math.round(val)}`);
              }}
            />

            {/* REVERB */}
            <HardwareSlider
              label="REVERB"
              color="cyan"
              height={74}
              value={currentPattern.masterFx.reverbSend}
              min={0}
              max={100}
              defaultValue={40}
              onChange={(val) => {
                onMasterFxChange({ reverbSend: val });
                showDisplayMessage(`rb.${Math.round(val)}`);
              }}
            />

            {/* SPACER */}
            <div className="h-2 sm:h-4" />

            {/* ACCENT Button */}
            <button
              onClick={() => {
                const nextAccent = currentPattern.bassParams.accent >= 90 ? 40 : currentPattern.bassParams.accent + 25;
                onBassParamChange({ accent: nextAccent });
                showDisplayMessage(`AC.${nextAccent}`);
              }}
              className="w-full py-1.5 sm:py-2.5 rounded text-[7.5px] sm:text-[8.5px] font-mono font-extrabold uppercase leading-tight transition-all active:scale-95 mt-0.5 sm:mt-1 border bg-[#181818] text-gray-300 border-gray-700 hover:bg-[#252525] hover:text-white touch-manipulation"
            >
              ACCENT
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. BOTTOM ROW: 16 T-8 ILLUMINATED STEP & KEYBOARD KEYS                     */}
      {/* ========================================================================= */}
      <div className="flex flex-col gap-2 pt-2 border-t-2 border-double border-white/20">
        {/* Step Page Indicator & Mode Bar */}
        <div className="flex items-center justify-between text-[9px] font-mono text-gray-400 px-1">
          <div className="flex items-center gap-2">
            <span className="font-bold text-orange-400">
              {isKeyboardMode ? '303 KEYBOARD MODE' : `TR-REC: ${activeTrack}`}
            </span>
            <span>//</span>
            <span>PAGE {currentStepPage === 0 ? '1-16' : '17-32'}</span>
            {isShiftActive && (
              <span className="px-1.5 py-0.5 rounded bg-orange-950/80 border border-orange-500 text-orange-300 font-extrabold text-[8.5px] animate-pulse">
                SHIFT ACTIVE: A# = CLEAR ALL | B = CLEAR INST | A = RND BASS | G# = RND DRUMS
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowKeyboardGuide((prev) => !prev)}
              className={`px-2 py-0.5 rounded border text-[9px] font-bold transition-all flex items-center gap-1 ${
                showKeyboardGuide
                  ? 'bg-orange-500/20 border-orange-500 text-orange-300'
                  : 'bg-black/60 border-gray-700 hover:border-gray-500 text-gray-400'
              }`}
            >
              <span>⌨️</span>
              <span>KEYBOARD GUIDE</span>
            </button>
            <button
              onClick={() => setCurrentStepPage((prev) => (prev === 0 ? 1 : 0))}
              className="px-2 py-0.5 rounded bg-black border border-gray-700 hover:border-orange-500 text-gray-300 text-[9px] font-bold"
            >
              PAGE {currentStepPage === 0 ? '17-32' : '1-16'}
            </button>
            <button
              onClick={onOpenPresetMenu}
              className="px-2 py-0.5 rounded bg-[#222222] hover:bg-[#333333] text-orange-400 border border-gray-700 text-[9px] font-bold"
            >
              PRESETS
            </button>
          </div>
        </div>

        {/* 303 Bass Pitch Tuning Helper Bar */}
        {activeTrack === 'BASS' && (
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#12181c] px-2.5 py-1.5 rounded-lg border border-cyan-500/30 text-[9px] font-mono text-cyan-300">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
              </span>
              <span className="font-bold text-white tracking-wider">303 PITCH TUNING:</span>
              <span className="text-gray-300">
                Tieni premuto lo step + freccia <kbd className="px-1 py-0.2 bg-black/60 border border-cyan-700/60 rounded text-cyan-200">◄</kbd> (grave) o <kbd className="px-1 py-0.2 bg-black/60 border border-cyan-700/60 rounded text-cyan-200">►</kbd> (acuta)
              </span>
            </div>

            {selectedBassStep !== null && (
              <div className="flex items-center gap-1.5 ml-auto bg-black/80 px-2 py-0.5 rounded border border-cyan-500/40">
                <span className="text-gray-400">Step {selectedBassStep + 1}:</span>
                <span className="text-cyan-300 font-extrabold text-[10.5px] px-1.5 py-0.2 bg-cyan-950/80 rounded border border-cyan-400">
                  {currentPattern.bassSteps[selectedBassStep]?.note || 'C2'}
                </span>
                <div className="flex items-center gap-1 ml-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustBassStepPitch(selectedBassStep, -1);
                    }}
                    className="px-2 py-0.5 rounded bg-[#1e293b] hover:bg-cyan-900 border border-cyan-600/50 text-cyan-200 font-bold active:scale-95 transition-all text-[9.5px]"
                    title="Freccia Sinistra: più grave (-1 semitono)"
                  >
                    ◄ -1
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      adjustBassStepPitch(selectedBassStep, 1);
                    }}
                    className="px-2 py-0.5 rounded bg-[#1e293b] hover:bg-cyan-900 border border-cyan-600/50 text-cyan-200 font-bold active:scale-95 transition-all text-[9.5px]"
                    title="Freccia Destra: più acuta (+1 semitono)"
                  >
                    +1 ►
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* The 16 Keys Grid */}
        <div
          className="gap-1 w-full"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
        >
          {STEP_BUTTONS.map((btn) => {
            const stepIdx = btn.index + stepOffset;
            const isRunningStep = isPlaying && currentStep === stepIdx;

            // Check if step is programmed/active
            let isStepActive = false;
            let hasAccent = false;
            let hasSlide = false;

            if (isDrumTrack) {
              const track = activeTrack as Exclude<TrackId, 'BASS'>;
              const step = currentPattern.drumSteps[track]?.[stepIdx];
              isStepActive = !!step?.active;
              hasAccent = !!step?.accent;
            } else {
              const step = currentPattern.bassSteps[stepIdx];
              isStepActive = !!step?.active;
              hasAccent = !!step?.accent;
              hasSlide = !!step?.slide;
            }

            const isBass = activeTrack === 'BASS';
            const bassStepObj = isBass ? currentPattern.bassSteps[stepIdx] : null;
            const currentBassNote = bassStepObj?.note || 'C2';
            const isHeld = isBass && heldBassStep === stepIdx;
            const isSelected = isBass && selectedBassStep === stepIdx;

            return (
              <div key={btn.index} className="flex flex-col items-center gap-0.5 relative">
                {/* Floating tooltip when holding key to tune pitch */}
                {isHeld && (
                  <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-black border border-cyan-400 text-cyan-300 text-[8px] font-mono font-extrabold px-1.5 py-0.5 rounded shadow-[0_0_12px_rgba(6,182,212,0.9)] pointer-events-none whitespace-nowrap z-40 flex items-center gap-1">
                    <span>◄</span>
                    <span className="text-white text-[9px]">{currentBassNote}</span>
                    <span>►</span>
                  </div>
                )}

                {/* Upper Key Button */}
                <button
                  onPointerDown={() => {
                    if (isBass) {
                      heldBassStepRef.current = stepIdx;
                      setHeldBassStep(stepIdx);
                      selectedBassStepRef.current = stepIdx;
                      setSelectedBassStep(stepIdx);
                      hasChangedPitchRef.current = false;
                      showDisplayMessage(currentBassNote, 2500);
                      synth.previewVoice('BASS', currentBassNote);
                    }
                  }}
                  onPointerUp={() => {
                    if (isBass) {
                      heldBassStepRef.current = null;
                      setHeldBassStep(null);
                      if (hasChangedPitchRef.current) {
                        pitchHandledRef.current = true;
                        hasChangedPitchRef.current = false;
                      }
                    }
                  }}
                  onClick={() => {
                    if (pitchHandledRef.current) {
                      pitchHandledRef.current = false;
                      return;
                    }
                    handleStepKeyClick(btn.index);
                  }}
                  className={`w-full h-10 sm:h-13 rounded flex flex-col items-center justify-between py-1 px-0.5 border transition-all active:scale-90 relative touch-manipulation ${
                    isHeld
                      ? 'bg-cyan-400 text-black border-cyan-200 ring-2 ring-cyan-300 shadow-[0_0_16px_rgba(6,182,212,0.95)] z-20'
                      : isRunningStep
                      ? 'bg-white text-black border-white shadow-[0_0_14px_#ffffff]'
                      : isStepActive
                      ? isBass
                        ? 'bg-[#06b6d4] text-black border-cyan-300 shadow-[0_0_10px_rgba(6,182,212,0.8)]'
                        : 'bg-[#ff7700] text-black border-orange-400 shadow-[0_0_10px_rgba(255,119,0,0.8)]'
                      : isSelected
                      ? 'bg-[#14262d] text-cyan-300 border-cyan-500 ring-1 ring-cyan-400/80'
                      : btn.isSharp
                      ? 'bg-[#181818] text-orange-400 border-gray-800 hover:bg-[#242424]'
                      : 'bg-[#222222] text-gray-200 border-gray-700 hover:bg-[#2c2c2c]'
                  } ${isShiftActive ? 'ring-1 ring-orange-500/30' : ''}`}
                >
                  {/* Note / Function Name */}
                  <span className="font-mono font-extrabold text-[8.5px] sm:text-[10px] leading-tight flex items-center justify-center">
                    {isBass && isStepActive ? currentBassNote : btn.note}
                  </span>

                  {/* Accent / Slide or Active Status LED Dot */}
                  <div
                    className={`w-1.5 h-1.5 rounded-full ${
                      isRunningStep
                        ? 'bg-black'
                        : isStepActive
                        ? hasAccent
                          ? 'bg-red-600 shadow-[0_0_4px_#ff0000]'
                          : hasSlide
                          ? 'bg-cyan-300 shadow-[0_0_4px_#06b6d4]'
                          : 'bg-black/60'
                        : 'bg-black/40'
                    }`}
                  />

                  {/* Keyboard key badge */}
                  <span className="text-[6px] font-mono text-gray-400 leading-none opacity-80">
                    {btn.keyLabel.split(' / ')[0]}
                  </span>
                </button>

                {/* Sub Silkscreen Label under Key */}
                <div className="flex flex-col items-center text-center">
                  {btn.groupSub && (
                    <span className={`text-[6.5px] font-mono font-bold tracking-tighter leading-none ${
                      isShiftActive ? 'text-amber-400' : 'text-gray-500'
                    }`}>
                      {btn.groupSub}
                    </span>
                  )}
                  <span className={`text-[7px] font-mono font-bold uppercase tracking-tight leading-none ${
                    isShiftActive
                      ? btn.index === 10
                        ? 'text-red-400 font-extrabold bg-red-950/80 px-0.5 rounded'
                        : btn.index === 11
                        ? 'text-orange-400 font-extrabold'
                        : 'text-amber-300'
                      : 'text-gray-400'
                  }`}>
                    {btn.sub}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Collapsible Roland T-8 Computer Keyboard Guide */}
        {showKeyboardGuide && (
          <div className="mt-2 p-3 rounded-xl bg-black/80 border border-orange-500/30 text-[10px] font-mono text-gray-300 flex flex-col gap-2">
            <div className="flex items-center justify-between border-b border-gray-800 pb-1.5">
              <span className="font-bold text-orange-400 uppercase tracking-wider flex items-center gap-1.5">
                <span>⌨️</span> ROLAND T-8 COMPUTER KEYBOARD MAPPING
              </span>
              <button
                onClick={() => setShowKeyboardGuide(false)}
                className="text-gray-500 hover:text-white text-xs font-bold"
              >
                ✕ Close
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              {/* Column 1: Shift Combinations (Real T-8 functions) */}
              <div className="flex flex-col gap-1 bg-white/5 p-2 rounded-lg border border-white/5">
                <span className="font-bold text-amber-400 uppercase text-[9px]">
                  SHIFT COMBINATIONS (Hold physical Shift):
                </span>
                <div className="flex items-center justify-between text-gray-300">
                  <span className="text-red-300 font-bold">Shift + A# (J / - / Backspace)</span>
                  <span className="text-red-400 font-extrabold">PTN CLEAR ALL</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-orange-300 font-bold">Shift + B (M / =)</span>
                  <span className="text-orange-400 font-bold">CLEAR INST</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-cyan-300 font-bold">Shift + A (N / 0)</span>
                  <span className="text-cyan-400">RANDOM BASS 303</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-purple-300 font-bold">Shift + G# (H / 9 / R)</span>
                  <span className="text-purple-400">RANDOM RHYTHM</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-emerald-300 font-bold">Shift + D (X / 3)</span>
                  <span className="text-emerald-400">CYCLE SHUFFLE</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-yellow-300 font-bold">Shift + D# (D / 4)</span>
                  <span className="text-yellow-400">LAST STEP (16/32)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-300 font-bold">Shift + E / F (C / V)</span>
                  <span className="text-gray-400">PAGE 1-16 / 17-32</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-300 font-bold">Shift + , / .</span>
                  <span className="text-gray-400">DELAY / REVERB</span>
                </div>
              </div>

              {/* Column 2: 16 Step Keys & 303 Piano Keys */}
              <div className="flex flex-col gap-1 bg-white/5 p-2 rounded-lg border border-white/5">
                <span className="font-bold text-amber-400 uppercase text-[9px]">
                  STEP / 303 KEYBOARD KEYS:
                </span>
                <div className="text-gray-300 leading-relaxed text-[9.5px]">
                  <p><span className="text-white font-bold">White keys:</span> Z(C), X(D), C(E), V(F), B(G), N(A), M(B), ,(C)</p>
                  <p><span className="text-orange-400 font-bold">Black keys:</span> S(C#), D(D#), G(F#), H(G#), J(A#)</p>
                  <p><span className="text-gray-400 font-bold">Number row:</span> 1-9, 0, -, = (Steps 1 to 12)</p>
                  <p><span className="text-gray-400 font-bold">Octave / Slide:</span> .(Oct-), /(Oct+), '(Slide)</p>
                </div>
              </div>

              {/* Column 3: Transport & Global Controls */}
              <div className="flex flex-col gap-1 bg-white/5 p-2 rounded-lg border border-white/5">
                <span className="font-bold text-amber-400 uppercase text-[9px]">
                  TRANSPORT & MODES:
                </span>
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold">Spacebar</span>
                  <span className="text-emerald-400">PLAY / STOP</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold">K</span>
                  <span className="text-orange-400">303 KEYBOARD MODE</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold">R</span>
                  <span className="text-red-400">RECORD TOGGLE</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold">Tab</span>
                  <span className="text-gray-300">SWITCH STEP PAGE</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold">F1 - F5 or Alt+1..5</span>
                  <span className="text-gray-300">SELECT TRACK (BD-BASS)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-white font-bold">Escape</span>
                  <span className="text-gray-400">EXIT / RESET SHIFT</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
