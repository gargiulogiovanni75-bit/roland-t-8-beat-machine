import React from 'react';
import { HardwareSlider, SliderColor } from './HardwareSlider';

export type CollarColor = 'red' | 'orange' | 'yellow' | 'white' | 'none';

interface HardwareKnobProps {
  label?: string;
  subLabel?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  size?: 'sm' | 'md' | 'lg' | 'tempo';
  collar?: CollarColor;
  onChange: (val: number) => void;
  onParamTweak?: (name: string, val: string) => void;
  formatValue?: (val: number) => string;
  disabled?: boolean;
}

export const HardwareKnob: React.FC<HardwareKnobProps> = ({
  label,
  subLabel,
  value,
  min,
  max,
  step = 1,
  defaultValue,
  size = 'sm',
  collar = 'none',
  onChange,
  onParamTweak,
  formatValue,
  disabled = false,
}) => {
  // Translate size to vertical slider travel height
  const height = size === 'tempo' ? 96 : size === 'lg' ? 88 : size === 'md' ? 80 : 72;

  const sliderColor: SliderColor =
    collar === 'red'
      ? 'red'
      : collar === 'orange'
      ? 'orange'
      : collar === 'yellow'
      ? 'yellow'
      : collar === 'white'
      ? 'white'
      : 'orange';

  return (
    <HardwareSlider
      label={label}
      subLabel={subLabel}
      value={value}
      min={min}
      max={max}
      step={step}
      defaultValue={defaultValue}
      height={height}
      collar={sliderColor}
      onChange={onChange}
      onParamTweak={onParamTweak}
      formatValue={formatValue}
      disabled={disabled}
    />
  );
};
