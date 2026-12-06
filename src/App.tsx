import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BassStep, BassSynthParams, DrumStep, DrumTrackParams, MasterFxParams, Pattern, TrackId } from './types';
import { synth } from './audio/synthEngine';
import {
  PRESET_PATTERNS,
  createEmptyBassSteps,
  createEmptyDrumSteps,
  generateRandomAcidBass,
  generateRandomBeat,
} from './data/presets';
import { T8Console } from './components/T8Console';
import { AudioVisualizer } from './components/AudioVisualizer';
import { PresetLibraryModal } from './components/PresetLibraryModal';

export default function App() {
  // Patterns state
  const [patterns, setPatterns] = useState<Pattern[]>(PRESET_PATTERNS);
  const [currentPatternIndex, setCurrentPatternIndex] = useState<number>(0);
  const currentPattern = patterns[currentPatternIndex] || PRESET_PATTERNS[0];

  // Active track selection
  const [activeTrack, setActiveTrack] = useState<TrackId>('BD');

  // Sequencer & Playback state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [currentStep, setCurrentStep] = useState<number>(0);

  // Preset modal
  const [isPresetModalOpen, setIsPresetModalOpen] = useState<boolean>(false);
  const [showScope, setShowScope] = useState<boolean>(false);

  // Mute & Solo Matrix state
  const [mutes, setMutes] = useState<Record<TrackId, boolean>>(synth.mutes);
  const [solos, setSolos] = useState<Record<TrackId, boolean>>(synth.solos);

  // Synchronize audio engine with current pattern whenever it changes
  useEffect(() => {
    synth.setPattern(currentPattern);
  }, [currentPattern]);

  // iOS Safari Web Audio Auto-Unlock on first user interaction & tab visibility change
  useEffect(() => {
    const unlockEvents = ['touchstart', 'touchend', 'pointerdown', 'mousedown', 'keydown', 'click'];
    const handleUnlock = () => {
      synth.unlockAudio();
    };

    unlockEvents.forEach((ev) => {
      window.addEventListener(ev, handleUnlock, { capture: true, passive: true });
    });

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        synth.unlockAudio();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      unlockEvents.forEach((ev) => {
        window.removeEventListener(ev, handleUnlock, { capture: true });
      });
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Register AudioEngine playback and step event listeners
  useEffect(() => {
    synth.setCallbacks(
      (step: number) => {
        setCurrentStep(step);
      },
      (playing: boolean) => {
        setIsPlaying(playing);
      },
      (recording: boolean) => {
        setIsRecording(recording);
      }
    );

    return () => {
      synth.stop();
    };
  }, []);

  // Pattern Updaters
  const updateCurrentPattern = useCallback((updater: (prev: Pattern) => Pattern) => {
    setPatterns((prevPatterns) => {
      const next = [...prevPatterns];
      const updated = updater(next[currentPatternIndex]);
      next[currentPatternIndex] = updated;
      return next;
    });
  }, [currentPatternIndex]);

  // Track select
  const handleSelectTrack = (track: TrackId) => {
    setActiveTrack(track);
  };

  // Track mute toggle
  const handleToggleMute = useCallback((track: TrackId) => {
    setMutes((prev) => {
      const nextMuted = !prev[track];
      const next = { ...prev, [track]: nextMuted };
      synth.setTrackMute(track, nextMuted);
      if (track === 'LT') {
        next.HT = nextMuted;
        synth.setTrackMute('HT', nextMuted);
      }
      return next;
    });
  }, []);

  // Master FX updates
  const handleMasterFxChange = (fxUpdates: Partial<MasterFxParams>) => {
    updateCurrentPattern((pattern) => {
      const newFx = { ...pattern.masterFx, ...fxUpdates };
      synth.updateMasterFx(newFx);
      return { ...pattern, masterFx: newFx };
    });
  };

  // Drum parameter updates
  const handleDrumParamChange = (track: Exclude<TrackId, 'BASS'>, params: Partial<DrumTrackParams>) => {
    updateCurrentPattern((pattern) => ({
      ...pattern,
      drumParams: {
        ...pattern.drumParams,
        [track]: {
          ...pattern.drumParams[track],
          ...params,
        },
      },
    }));
  };

  // Bass TB-303 parameter updates
  const handleBassParamChange = (params: Partial<BassSynthParams>) => {
    updateCurrentPattern((pattern) => ({
      ...pattern,
      bassParams: {
        ...pattern.bassParams,
        ...params,
      },
    }));
  };

  // Sequencer Drum step toggle & update
  const handleToggleDrumStep = (stepIndex: number) => {
    if (activeTrack === 'BASS') return;
    const track = activeTrack as Exclude<TrackId, 'BASS'>;

    updateCurrentPattern((pattern) => {
      const steps = [...(pattern.drumSteps[track] || createEmptyDrumSteps(pattern.length)[track])];
      const cur = steps[stepIndex] || { active: false, accent: false, subStep: 1, probability: 100 };
      steps[stepIndex] = {
        ...cur,
        active: !cur.active,
      };

      return {
        ...pattern,
        drumSteps: {
          ...pattern.drumSteps,
          [track]: steps,
        },
      };
    });
  };

  const handleUpdateDrumStep = (stepIndex: number, stepUpdates: Partial<DrumStep>) => {
    if (activeTrack === 'BASS') return;
    const track = activeTrack as Exclude<TrackId, 'BASS'>;

    updateCurrentPattern((pattern) => {
      const steps = [...(pattern.drumSteps[track] || createEmptyDrumSteps(pattern.length)[track])];
      steps[stepIndex] = {
        ...steps[stepIndex],
        ...stepUpdates,
      };

      return {
        ...pattern,
        drumSteps: {
          ...pattern.drumSteps,
          [track]: steps,
        },
      };
    });
  };

  // Sequencer Bass TB-303 step toggle & update
  const handleToggleBassStep = (stepIndex: number) => {
    updateCurrentPattern((pattern) => {
      const steps = [...(pattern.bassSteps || createEmptyBassSteps(pattern.length))];
      const cur = steps[stepIndex] || {
        active: false,
        note: 'C2',
        midiNote: 36,
        octaveOffset: 0,
        accent: false,
        slide: false,
        gateLength: 0.85,
      };

      steps[stepIndex] = {
        ...cur,
        active: !cur.active,
      };

      return {
        ...pattern,
        bassSteps: steps,
      };
    });
  };

  const handleUpdateBassStep = (stepIndex: number, stepUpdates: Partial<BassStep>) => {
    updateCurrentPattern((pattern) => {
      const steps = [...(pattern.bassSteps || createEmptyBassSteps(pattern.length))];
      steps[stepIndex] = {
        ...steps[stepIndex],
        ...stepUpdates,
      };

      return {
        ...pattern,
        bassSteps: steps,
      };
    });
  };

  // Randomizer and generative algorithms
  const handleRandomizeAcid = () => {
    const newBassSteps = generateRandomAcidBass('C', 'acid');
    updateCurrentPattern((pattern) => ({
      ...pattern,
      bassSteps: newBassSteps,
    }));
  };

  const handleRandomizeBeat = (style: 'techno' | 'house' | 'electro') => {
    const newDrumSteps = generateRandomBeat(style);
    updateCurrentPattern((pattern) => ({
      ...pattern,
      drumSteps: newDrumSteps,
    }));
  };

  // Clear track
  const handleClearTrack = () => {
    if (activeTrack === 'BASS') {
      updateCurrentPattern((pattern) => ({
        ...pattern,
        bassSteps: createEmptyBassSteps(pattern.length),
      }));
    } else {
      const track = activeTrack as Exclude<TrackId, 'BASS'>;
      updateCurrentPattern((pattern) => ({
        ...pattern,
        drumSteps: {
          ...pattern.drumSteps,
          [track]: Array.from({ length: pattern.length }, () => ({
            active: false,
            accent: false,
            subStep: 1,
            probability: 100,
          })),
        },
      }));
    }
  };

  // Clear entire pattern
  const handleClearPattern = () => {
    updateCurrentPattern((pattern) => ({
      ...pattern,
      drumSteps: createEmptyDrumSteps(pattern.length),
      bassSteps: createEmptyBassSteps(pattern.length),
    }));
  };

  // Select pattern from presets
  const handleSelectPattern = (patternId: string) => {
    const idx = patterns.findIndex((p) => p.id === patternId);
    if (idx !== -1) {
      setCurrentPatternIndex(idx);
    }
  };

  // Pattern length change (16 / 32 steps)
  const handleChangePatternLength = (length: number) => {
    updateCurrentPattern((pattern) => {
      // Extend or truncate steps
      const newDrumSteps = { ...pattern.drumSteps };
      (Object.keys(newDrumSteps) as Exclude<TrackId, 'BASS'>[]).forEach((t) => {
        const cur = newDrumSteps[t] || [];
        if (cur.length < length) {
          const added = Array.from({ length: length - cur.length }, () => ({
            active: false,
            accent: false,
            subStep: 1,
            probability: 100,
          }));
          newDrumSteps[t] = [...cur, ...added];
        }
      });

      let newBass = [...pattern.bassSteps];
      if (newBass.length < length) {
        const added = createEmptyBassSteps(length - newBass.length);
        newBass = [...newBass, ...added];
      }

      return {
        ...pattern,
        length,
        drumSteps: newDrumSteps,
        bassSteps: newBass,
      };
    });
  };

  // Save new user pattern
  const handleSaveCurrentAsPreset = (name: string, genre: string) => {
    const newId = `user-ptn-${Date.now()}`;
    const newPattern: Pattern = {
      ...currentPattern,
      id: newId,
      name,
      genre,
    };
    setPatterns((prev) => [...prev, newPattern]);
    setCurrentPatternIndex(patterns.length);
  };

  const handleImportPatterns = (imported: Pattern[]) => {
    setPatterns(imported);
    setCurrentPatternIndex(0);
  };

  return (
    <div className="min-h-screen bg-[#080808] text-gray-200 py-1.5 sm:py-4 md:py-6 px-1 sm:px-3 md:px-6 flex flex-col items-center justify-center select-none overscroll-none">
      {/* Roland T-8 Main Hardware Console (Horizontal layout preservation) */}
      <div className="w-full max-w-5xl overflow-x-auto overflow-y-hidden touch-pan-x flex justify-start sm:justify-center py-1">
        <div className="min-w-[620px] sm:min-w-0 w-full">
          <T8Console
            currentPattern={currentPattern}
            isPlaying={isPlaying}
            isRecording={isRecording}
            currentStep={currentStep}
            activeTrack={activeTrack}
            mutes={mutes}
            onSelectTrack={handleSelectTrack}
            onToggleMute={handleToggleMute}
            onBpmChange={(bpm) => {
              updateCurrentPattern((p) => ({ ...p, bpm }));
            }}
            onShuffleChange={(shuffle) => {
              updateCurrentPattern((p) => ({ ...p, shuffle }));
            }}
            onDrumParamChange={handleDrumParamChange}
            onBassParamChange={handleBassParamChange}
            onMasterFxChange={handleMasterFxChange}
            onToggleDrumStep={handleToggleDrumStep}
            onUpdateDrumStep={handleUpdateDrumStep}
            onToggleBassStep={handleToggleBassStep}
            onUpdateBassStep={handleUpdateBassStep}
            onTogglePlay={() => synth.togglePlay()}
            onToggleRecord={() => synth.toggleRecording()}
            onRandomizeAcid={handleRandomizeAcid}
            onRandomizeBeat={() => handleRandomizeBeat('techno')}
            onClearTrack={handleClearTrack}
            onClearPattern={handleClearPattern}
            onChangePatternLength={handleChangePatternLength}
            onOpenPresetMenu={() => setIsPresetModalOpen(true)}
            onSaveCurrentPreset={() => {
              handleSaveCurrentAsPreset(`User Ptn ${patterns.length + 1}`, 'Electronic');
            }}
          />
        </div>
      </div>

      {/* Auxiliary Oscilloscope & Sound Analyzer Toggle */}
      <div className="w-full max-w-5xl mt-2 sm:mt-3 flex flex-col items-center gap-1.5 sm:gap-2">
        <div className="flex items-center justify-between w-full px-2 text-[9px] sm:text-[10px] font-mono text-gray-500">
          <span>ROLAND AIRA COMPACT T-8 BEAT MACHINE</span>
          <button
            onClick={() => setShowScope(!showScope)}
            className="hover:text-orange-400 underline cursor-pointer"
          >
            {showScope ? 'HIDE SCOPE' : 'SHOW AUDIO SCOPE'}
          </button>
        </div>

        {showScope && (
          <div className="w-full h-20 sm:h-24 bg-black rounded-lg border border-white/10 p-2 shadow-xl">
            <AudioVisualizer isPlaying={isPlaying} />
          </div>
        )}
      </div>

      {/* Preset Library & Pattern Management Modal */}
      <PresetLibraryModal
        isOpen={isPresetModalOpen}
        activePatternId={currentPattern.id}
        onClose={() => setIsPresetModalOpen(false)}
        onSelectPattern={(p) => {
          const idx = patterns.findIndex((item) => item.id === p.id);
          if (idx !== -1) {
            setCurrentPatternIndex(idx);
          } else {
            setPatterns((prev) => [...prev, p]);
            setCurrentPatternIndex(patterns.length);
          }
        }}
        onSaveCurrentAsPreset={handleSaveCurrentAsPreset}
        onImportPatterns={handleImportPatterns}
      />

      {/* Footer */}
      <div className="text-[9.5px] text-gray-600 font-mono text-center mt-3 uppercase tracking-wider">
        Roland AIRA Compact T-8 Digital Emulation // TR Analog Modeling &amp; TB-303 Acid Bass Synthesizer // Web Audio DSP
      </div>
    </div>
  );
}
