import React, { useState, useRef, useEffect } from 'react';

interface SevenSegmentDisplayProps {
  bpm: number;
  onBpmChange: (newBpm: number) => void;
  tempMessage?: string | null; // e.g. "C650", "PT01", "128.0"
  onParamTweak?: (name: string, val: string) => void;
}

// 7-segment LED segment mappings (a, b, c, d, e, f, g)
//   a
// f   b
//   g
// e   c
//   d
const SEGMENTS_MAP: Record<string, boolean[]> = {
  '0': [true, true, true, true, true, true, false],
  '1': [false, true, true, false, false, false, false],
  '2': [true, true, false, true, true, false, true],
  '3': [true, true, true, true, false, false, true],
  '4': [false, true, true, false, false, true, true],
  '5': [true, false, true, true, false, true, true],
  '6': [true, false, true, true, true, true, true],
  '7': [true, true, true, false, false, false, false],
  '8': [true, true, true, true, true, true, true],
  '9': [true, true, true, true, false, true, true],
  '-': [false, false, false, false, false, false, true],
  ' ': [false, false, false, false, false, false, false],
  'A': [true, true, true, false, true, true, true],
  'B': [false, false, true, true, true, true, true],
  'C': [true, false, false, true, true, true, false],
  'D': [false, true, true, true, true, false, true],
  'E': [true, false, false, true, true, true, true],
  'F': [true, false, false, false, true, true, true],
  'G': [true, false, true, true, true, true, false],
  'H': [false, true, true, false, true, true, true],
  'L': [false, false, false, true, true, true, false],
  'N': [false, false, true, false, true, false, true],
  'O': [true, true, true, true, true, true, false],
  'P': [true, true, false, false, true, true, true],
  'R': [false, false, false, false, true, false, true],
  'S': [true, false, true, true, false, true, true],
  'T': [false, false, false, true, true, true, true],
  'U': [false, true, true, true, true, true, false],
  'Y': [false, true, true, true, false, true, true],
};

interface DigitProps {
  char: string;
  hasDot?: boolean;
}

const Digit: React.FC<DigitProps> = ({ char, hasDot }) => {
  const upper = char.toUpperCase();
  const segs = SEGMENTS_MAP[upper] || SEGMENTS_MAP[' '];

  return (
    <div className="relative w-5 h-9 sm:w-6 sm:h-10 mx-0.5 flex-shrink-0">
      {/* SVG 7 Segment display for razor-sharp hardware look */}
      <svg
        viewBox="0 0 26 44"
        className="w-full h-full"
        style={{ filter: 'drop-shadow(0 0 4px rgba(239, 68, 68, 0.7))' }}
      >
        {/* Segment a (top) */}
        <polygon
          points="4,3 20,3 17,6 7,6"
          fill={segs[0] ? '#ff2a2a' : '#220808'}
          style={segs[0] ? { filter: 'drop-shadow(0 0 3px #ff2222)' } : undefined}
        />
        {/* Segment b (top right) */}
        <polygon
          points="21,4 23,6 20,20 18,18 20,6"
          fill={segs[1] ? '#ff2a2a' : '#220808'}
          style={segs[1] ? { filter: 'drop-shadow(0 0 3px #ff2222)' } : undefined}
        />
        {/* Segment c (bottom right) */}
        <polygon
          points="18,24 20,22 23,36 21,38 18,36"
          fill={segs[2] ? '#ff2a2a' : '#220808'}
          style={segs[2] ? { filter: 'drop-shadow(0 0 3px #ff2222)' } : undefined}
        />
        {/* Segment d (bottom) */}
        <polygon
          points="7,38 17,38 20,41 4,41"
          fill={segs[3] ? '#ff2a2a' : '#220808'}
          style={segs[3] ? { filter: 'drop-shadow(0 0 3px #ff2222)' } : undefined}
        />
        {/* Segment e (bottom left) */}
        <polygon
          points="3,38 5,36 7,24 4,22 2,36"
          fill={segs[4] ? '#ff2a2a' : '#220808'}
          style={segs[4] ? { filter: 'drop-shadow(0 0 3px #ff2222)' } : undefined}
        />
        {/* Segment f (top left) */}
        <polygon
          points="3,6 5,4 7,18 4,20 2,6"
          fill={segs[5] ? '#ff2a2a' : '#220808'}
          style={segs[5] ? { filter: 'drop-shadow(0 0 3px #ff2222)' } : undefined}
        />
        {/* Segment g (middle) */}
        <polygon
          points="5,21 19,21 17,23 7,23"
          fill={segs[6] ? '#ff2a2a' : '#220808'}
          style={segs[6] ? { filter: 'drop-shadow(0 0 3px #ff2222)' } : undefined}
        />
        {/* Decimal point */}
        <circle
          cx="24"
          cy="40"
          r="1.8"
          fill={hasDot ? '#ff2a2a' : '#220808'}
          style={hasDot ? { filter: 'drop-shadow(0 0 3px #ff2222)' } : undefined}
        />
      </svg>
    </div>
  );
};

export const SevenSegmentDisplay: React.FC<SevenSegmentDisplayProps> = ({
  bpm,
  onBpmChange,
  tempMessage,
  onParamTweak,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [typedValue, setTypedValue] = useState(bpm.toString());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isEditing) {
      setTypedValue(bpm.toString());
    }
  }, [bpm, isEditing]);

  const handleStartEdit = () => {
    setIsEditing(true);
    setTypedValue(bpm.toString());
    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 20);
  };

  const handleCommitEdit = () => {
    setIsEditing(false);
    const parsed = parseFloat(typedValue.replace(',', '.'));
    if (!isNaN(parsed) && parsed >= 40 && parsed <= 300) {
      const rounded = Math.round(parsed * 10) / 10;
      onBpmChange(rounded);
      if (onParamTweak) {
        onParamTweak('TEMPO', `${rounded} BPM`);
      }
    } else {
      setTypedValue(bpm.toString());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleCommitEdit();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setTypedValue(bpm.toString());
    }
  };

  // Format string for 4 digits (e.g. "128.0" or "PT01" or temp message like "C#2")
  let displayStr = tempMessage || (bpm % 1 === 0 ? `${bpm}.0` : bpm.toFixed(1));
  if (displayStr.length > 6) {
    displayStr = displayStr.slice(0, 6);
  }

  // Parse digits, dots and musical sharp (#)
  const digits: { char: string; hasDot: boolean }[] = [];
  for (let i = 0; i < displayStr.length; i++) {
    const ch = displayStr[i];
    if (ch === '.' || ch === '#') {
      if (digits.length > 0) {
        digits[digits.length - 1].hasDot = true;
      }
    } else {
      digits.push({ char: ch, hasDot: false });
    }
  }

  // Pad to 4 characters
  while (digits.length < 4) {
    digits.unshift({ char: ' ', hasDot: false });
  }

  return (
    <div className="flex flex-col items-center select-none">
      {/* 7 Segment Display Frame with Red Filter Window & Direct Click-To-Type */}
      <div
        onClick={handleStartEdit}
        title="Click to type BPM directly"
        className="relative cursor-pointer group bg-[#080202] border-2 border-[#1f0a0a] rounded px-2 py-1.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.9),0_0_12px_rgba(239,68,68,0.2)] flex items-center justify-center transition-all hover:border-red-600/60"
        style={{ minWidth: '108px', minHeight: '52px' }}
      >
        {/* Subtle LED Scanline grid overlay */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,0,0,0.03)_1px,transparent_1px)] bg-[size:100%_3px] pointer-events-none rounded" />

        {isEditing ? (
          /* Direct Numerical Input Overlay */
          <div className="flex items-center justify-center w-full">
            <input
              ref={inputRef}
              type="text"
              inputMode="decimal"
              value={typedValue}
              onChange={(e) => setTypedValue(e.target.value)}
              onBlur={handleCommitEdit}
              onKeyDown={handleKeyDown}
              className="w-24 text-center bg-black/90 text-red-500 font-mono font-extrabold text-xl px-1 py-0.5 rounded border border-red-500 shadow-[0_0_10px_#ef4444] focus:outline-none tracking-widest"
              autoFocus
            />
          </div>
        ) : (
          /* 7-Segment Rendered Digits */
          <div className="flex items-center justify-center">
            {digits.slice(0, 4).map((d, idx) => (
              <Digit key={idx} char={d.char} hasDot={d.hasDot} />
            ))}
          </div>
        )}

        {/* Hover Hint Overlay */}
        <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <span className="text-[7px] font-mono text-red-400/80 bg-black/90 px-1 py-0.2 rounded border border-red-900/50 whitespace-nowrap">
            CLICK TO TYPE
          </span>
        </div>
      </div>
    </div>
  );
};
