import React, { useRef, useState, useCallback } from 'react';

export type SliderColor = 'red' | 'orange' | 'yellow' | 'white' | 'cyan' | 'emerald' | 'none';

interface HardwareSliderProps {
  label?: string;
  subLabel?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  height?: number;
  collar?: SliderColor;
  color?: SliderColor;
  showValue?: boolean;
  unit?: string;
  onChange: (val: number) => void;
  onParamTweak?: (name: string, val: string) => void;
  formatValue?: (val: number) => string;
  disabled?: boolean;
}

export const HardwareSlider: React.FC<HardwareSliderProps> = ({
  label,
  subLabel,
  value,
  min,
  max,
  step = 1,
  defaultValue,
  height = 76,
  collar = 'none',
  color,
  showValue = true,
  unit = '',
  onChange,
  onParamTweak,
  formatValue,
  disabled = false,
}) => {
  const activeColor = color || (collar !== 'none' ? collar : 'orange');
  const trackRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  // Normalized 0 to 1 (0 = bottom = min, 1 = top = max)
  const normalized = Math.max(0, Math.min(1, (value - min) / (max - min || 1)));

  // Color schemes for track, thumb LED, glow & accents
  const colorMap: Record<SliderColor, {
    led: string;
    glow: string;
    thumbBorder: string;
    trackFill: string;
    text: string;
    badgeBg: string;
  }> = {
    red: {
      led: '#ff2a2a',
      glow: 'rgba(255, 42, 42, 0.7)',
      thumbBorder: 'border-red-500/80',
      trackFill: 'bg-gradient-to-t from-red-950/60 to-red-500/80',
      text: 'text-red-400',
      badgeBg: 'bg-red-950/80 border-red-500/40 text-red-300',
    },
    orange: {
      led: '#ff7700',
      glow: 'rgba(255, 119, 0, 0.7)',
      thumbBorder: 'border-orange-500/80',
      trackFill: 'bg-gradient-to-t from-orange-950/60 to-orange-500/80',
      text: 'text-orange-400',
      badgeBg: 'bg-orange-950/80 border-orange-500/40 text-orange-300',
    },
    yellow: {
      led: '#ffd700',
      glow: 'rgba(255, 215, 0, 0.7)',
      thumbBorder: 'border-yellow-400/80',
      trackFill: 'bg-gradient-to-t from-yellow-950/60 to-yellow-400/80',
      text: 'text-yellow-300',
      badgeBg: 'bg-yellow-950/80 border-yellow-500/40 text-yellow-300',
    },
    white: {
      led: '#e4e4e7',
      glow: 'rgba(255, 255, 255, 0.6)',
      thumbBorder: 'border-zinc-300/80',
      trackFill: 'bg-gradient-to-t from-zinc-800 to-zinc-200/90',
      text: 'text-zinc-200',
      badgeBg: 'bg-zinc-900 border-zinc-500/40 text-zinc-200',
    },
    cyan: {
      led: '#06b6d4',
      glow: 'rgba(6, 182, 212, 0.7)',
      thumbBorder: 'border-cyan-400/80',
      trackFill: 'bg-gradient-to-t from-cyan-950/60 to-cyan-400/80',
      text: 'text-cyan-400',
      badgeBg: 'bg-cyan-950/80 border-cyan-500/40 text-cyan-300',
    },
    emerald: {
      led: '#10b981',
      glow: 'rgba(16, 185, 129, 0.7)',
      thumbBorder: 'border-emerald-400/80',
      trackFill: 'bg-gradient-to-t from-emerald-950/60 to-emerald-400/80',
      text: 'text-emerald-400',
      badgeBg: 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300',
    },
    none: {
      led: '#9ca3af',
      glow: 'rgba(156, 163, 175, 0.4)',
      thumbBorder: 'border-gray-500/60',
      trackFill: 'bg-gradient-to-t from-gray-900 to-gray-400/70',
      text: 'text-gray-300',
      badgeBg: 'bg-black/80 border-gray-700 text-gray-300',
    },
  };

  const scheme = colorMap[activeColor] || colorMap.orange;

  const updateFromPointer = useCallback(
    (clientY: number, isFine: boolean) => {
      if (!trackRef.current) return;
      const rect = trackRef.current.getBoundingClientRect();
      // Calculate ratio from bottom (0 = bottom, 1 = top)
      const ratio = Math.max(0, Math.min(1, (rect.bottom - clientY) / (rect.height || 1)));
      let newVal = min + ratio * (max - min);

      if (isFine && step) {
        // Fine mode
        const fineStep = step < 1 ? step / 2 : 0.5;
        newVal = Math.round(newVal / fineStep) * fineStep;
      } else if (step) {
        newVal = Math.round(newVal / step) * step;
      }

      newVal = Math.max(min, Math.min(max, newVal));
      onChange(newVal);

      if (onParamTweak && label) {
        const valStr = formatValue ? formatValue(newVal) : `${Math.round(newVal)}${unit}`;
        onParamTweak(label, valStr);
      }
    },
    [min, max, step, onChange, onParamTweak, label, formatValue, unit]
  );

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    e.preventDefault();
    setIsDragging(true);
    updateFromPointer(e.clientY, e.shiftKey);
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging || disabled) return;
    updateFromPointer(e.clientY, e.shiftKey);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (disabled) return;
    e.preventDefault();
    const delta = -Math.sign(e.deltaY) * (e.shiftKey ? (step || 1) * 0.5 : (step || 1) * 2);
    let newVal = value + delta;
    newVal = Math.max(min, Math.min(max, newVal));
    onChange(newVal);
    if (onParamTweak && label) {
      const valStr = formatValue ? formatValue(newVal) : `${Math.round(newVal)}${unit}`;
      onParamTweak(label, valStr);
    }
  };

  const handleDoubleClick = () => {
    if (disabled || defaultValue === undefined) return;
    onChange(defaultValue);
    if (onParamTweak && label) {
      const valStr = formatValue ? formatValue(defaultValue) : `${Math.round(defaultValue)}${unit}`;
      onParamTweak(label, valStr);
    }
  };

  const displayVal = formatValue ? formatValue(value) : `${Math.round(value * 10) / 10}${unit}`;

  return (
    <div
      className="flex flex-col items-center select-none group my-0.5 touch-none w-full max-w-[48px]"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Parameter Label (LEVEL, TUNE, CUTOFF, etc.) */}
      {label && (
        <span className="text-[7.5px] sm:text-[8.5px] font-bold text-gray-400 uppercase tracking-tight mb-0.5 group-hover:text-gray-200 transition-colors truncate max-w-full text-center font-mono pointer-events-none leading-none">
          {label}
        </span>
      )}

      {/* Numerical Value Readout Badge */}
      {showValue && (
        <div
          className={`text-[7px] sm:text-[7.5px] font-mono font-bold px-1 py-0.2 rounded border transition-all pointer-events-none mb-1 leading-tight text-center truncate max-w-full ${
            isDragging || isHovered
              ? `${scheme.badgeBg} shadow-[0_0_6px_${scheme.glow}] scale-105`
              : 'bg-black/60 border-white/5 text-gray-400'
          }`}
        >
          {displayVal}
        </div>
      )}

      {/* Vertical Slider Assembly */}
      <div className="flex items-center justify-center gap-1">
        {/* Left Calibrated Scale Ticks (Roland Silkscreen) */}
        <div
          className="flex flex-col justify-between py-1 pointer-events-none select-none opacity-40 group-hover:opacity-75 transition-opacity"
          style={{ height: `${height}px` }}
        >
          <span className="w-1.5 h-[1px] bg-gray-400" />
          <span className="w-1 h-[1px] bg-gray-600" />
          <span className="w-2 h-[1.5px] bg-gray-300" />
          <span className="w-1 h-[1px] bg-gray-600" />
          <span className="w-1.5 h-[1px] bg-gray-400" />
        </div>

        {/* The Track Container */}
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onDoubleClick={handleDoubleClick}
          className={`relative w-4 sm:w-5 rounded-full cursor-ns-resize touch-none flex items-center justify-center transition-all ${
            isDragging ? 'ring-1 ring-white/30' : ''
          }`}
          style={{
            height: `${height}px`,
            backgroundColor: '#0a0a0a',
            boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.9), 0 1px 2px rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.08)',
          }}
          title={`${label || 'Slider'}: ${displayVal} (Drag to adjust, Shift for fine, 2x click to reset)`}
        >
          {/* Inner Groove Slot */}
          <div className="absolute top-1.5 bottom-1.5 w-1 rounded-full bg-[#050505] border border-black/80 pointer-events-none" />

          {/* LED Illuminated Fill Level */}
          <div
            className={`absolute bottom-1.5 w-1 rounded-full pointer-events-none transition-all duration-75 ${scheme.trackFill}`}
            style={{
              height: `calc(${normalized * 100}% - 3px)`,
              boxShadow: isDragging || isHovered ? `0 0 8px ${scheme.glow}` : 'none',
            }}
          />

          {/* Center Zero Detent Indicator (if bipolar e.g. -12 to +12) */}
          {min < 0 && max > 0 && (
            <div
              className="absolute left-0 right-0 h-[1.5px] bg-gray-500/60 pointer-events-none z-10"
              style={{ bottom: `${((-min) / (max - min)) * 100}%` }}
            />
          )}

          {/* Ergonomic Fader Cap / Slider Thumb */}
          <div
            className={`absolute left-0.5 right-0.5 h-4 sm:h-4.5 rounded-[3px] pointer-events-none flex flex-col items-center justify-center transition-transform ${
              isDragging
                ? `bg-[#242424] border ${scheme.thumbBorder} shadow-[0_2px_8px_rgba(0,0,0,0.9),0_0_8px_${scheme.glow}] scale-105`
                : isHovered
                ? `bg-[#202020] border border-gray-500/90 shadow-[0_2px_6px_rgba(0,0,0,0.85)]`
                : 'bg-[#181818] border border-gray-700/80 shadow-[0_2px_4px_rgba(0,0,0,0.8)]'
            }`}
            style={{
              bottom: `calc(${normalized * 100}% - 9px)`,
              zIndex: 20,
            }}
          >
            {/* Top Grip Ridges */}
            <div className="w-2.5 h-[1px] bg-white/20 mb-0.5" />

            {/* Glowing Center Line Indicator */}
            <div
              className="w-full h-[2px] transition-colors"
              style={{
                backgroundColor: scheme.led,
                boxShadow: isDragging || isHovered ? `0 0 6px ${scheme.glow}` : `0 0 2px ${scheme.glow}`,
              }}
            />

            {/* Bottom Grip Ridges */}
            <div className="w-2.5 h-[1px] bg-black/50 mt-0.5" />
          </div>
        </div>

        {/* Right Calibrated Scale Ticks */}
        <div
          className="flex flex-col justify-between py-1 pointer-events-none select-none opacity-40 group-hover:opacity-75 transition-opacity"
          style={{ height: `${height}px` }}
        >
          <span className="w-1.5 h-[1px] bg-gray-400" />
          <span className="w-1 h-[1px] bg-gray-600" />
          <span className="w-2 h-[1.5px] bg-gray-300" />
          <span className="w-1 h-[1px] bg-gray-600" />
          <span className="w-1.5 h-[1px] bg-gray-400" />
        </div>
      </div>

      {/* Sub-label (if provided) */}
      {subLabel && (
        <span className="text-[6.5px] sm:text-[7px] font-bold text-gray-500 uppercase tracking-tight mt-0.5 font-mono pointer-events-none leading-none">
          {subLabel}
        </span>
      )}
    </div>
  );
};
