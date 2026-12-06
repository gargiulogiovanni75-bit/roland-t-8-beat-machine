import React from 'react';
import { MasterFxParams } from '../types';
import { InteractiveKnob } from './InteractiveKnob';
import { Disc, Radio, Sliders, Waves, Zap } from 'lucide-react';

interface MasterEffectsPanelProps {
  masterFx: MasterFxParams;
  onFxChange: (fx: Partial<MasterFxParams>) => void;
  onParamTweak: (name: string, value: string) => void;
}

export const MasterEffectsPanel: React.FC<MasterEffectsPanelProps> = ({
  masterFx,
  onFxChange,
  onParamTweak,
}) => {
  const delayTimes = ['1/16', '1/8', '1/8d', '1/4', '1/4d'];

  return (
    <div className="w-full bg-[#161616] border border-white/5 rounded-lg p-3 sm:p-4 shadow-xl select-none">
      <div className="flex items-center justify-between border-b border-white/5 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-orange-500 shadow-[0_0_8px_#f97316]" />
          <h3 className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
            MASTER FX // SPATIAL &amp; PUMP PROCESSING
          </h3>
        </div>
        <span className="text-[9px] text-gray-600 font-mono">
DELAY + REVERB (BASS ONLY) // BD SIDECHAIN
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* 1. DELAY SECTION */}
        <div className="bg-[#111111] p-2.5 rounded border border-white/5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider font-mono">
              BASS SYNCED DELAY
            </span>
            <div className="flex bg-black border border-gray-800 rounded p-0.5">
              {delayTimes.map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    onFxChange({ delayTime: t });
                    onParamTweak('DELAY TIME', t);
                  }}
                  className={`px-1.5 py-0.5 text-[8px] font-mono font-bold rounded transition ${
                    masterFx.delayTime === t
                      ? 'bg-orange-600 text-black shadow-[0_0_6px_#f97316]'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <InteractiveKnob
              label="FEEDBACK"
              value={masterFx.delayFeedback}
              min={0}
              max={85}
              step={1}
              unit="%"
              defaultValue={35}
              size="sm"
              color="orange"
              onChange={(val) => {
                onFxChange({ delayFeedback: val });
                onParamTweak('DELAY FEEDBACK', `${val}%`);
              }}
            />
            <InteractiveKnob
              label="SEND LEVEL"
              value={masterFx.delaySend}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={25}
              size="sm"
              color="orange"
              onChange={(val) => {
                onFxChange({ delaySend: val });
                onParamTweak('DELAY SEND', `${val}%`);
              }}
            />
          </div>
        </div>

        {/* 2. REVERB SECTION */}
        <div className="bg-[#111111] p-2.5 rounded border border-white/5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider font-mono">
              BASS SPATIAL REVERB
            </span>
            <span className="text-[8px] text-gray-600 font-mono">BASS ONLY // ROOM SIM</span>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <InteractiveKnob
              label="ROOM SIZE"
              value={masterFx.reverbSize}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={40}
              size="sm"
              color="orange"
              onChange={(val) => {
                onFxChange({ reverbSize: val });
                onParamTweak('REVERB SIZE', `${val}%`);
              }}
            />
            <InteractiveKnob
              label="SEND LEVEL"
              value={masterFx.reverbSend}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={20}
              size="sm"
              color="orange"
              onChange={(val) => {
                onFxChange({ reverbSend: val });
                onParamTweak('REVERB SEND', `${val}%`);
              }}
            />
          </div>
        </div>

        {/* 3. SIDECHAIN PUMP DUCKING */}
        <div className="bg-[#111111] p-2.5 rounded border border-white/5 flex flex-col justify-between space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-wider font-mono">
              BD SIDECHAIN PUMP
            </span>
            <span className="text-[8px] text-gray-600 font-mono">VCA DUCKING</span>
          </div>

          <div className="flex items-center justify-center pt-1">
            <InteractiveKnob
              label="PUMP DEPTH"
              value={masterFx.sidechainDepth}
              min={0}
              max={100}
              step={1}
              unit="%"
              defaultValue={60}
              size="sm"
              color="orange"
              onChange={(val) => {
                onFxChange({ sidechainDepth: val });
                onParamTweak('SIDECHAIN PUMP', `${val}%`);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
