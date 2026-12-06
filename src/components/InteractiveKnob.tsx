import React from 'react';
import { HardwareSlider, SliderColor } from './HardwareSlider';

interface InteractiveKnobProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  defaultValue?: number;
  size?: 'sm' | 'md' | 'lg';
  color?: 'emerald' | 'amber' | 'cyan' | 'red' | 'orange';
  onChange: (val: number) => void;
  formatValue?: (val: number) => string;
  disabled?: boolean;
}

export const InteractiveKnob: React.FC<InteractiveKnobProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  defaultValue,
  size = 'md',
  color = 'emerald',
  onChange,
  formatValue,
  disabled = false,
}) => {
  const height = size === 'lg' ? 90 : size === 'sm' ? 68 : 78;

  const sliderColor: SliderColor =
    color === 'red'
      ? 'red'
      : color === 'amber'
      ? 'yellow'
      : color === 'cyan'
      ? 'cyan'
      : color === 'emerald'
      ? 'emerald'
      : 'orange';

  return (
    <HardwareSlider
      label={label}
      value={value}
      min={min}
      max={max}
      step={step}
      unit={unit}
      defaultValue={defaultValue}
      height={height}
      color={sliderColor}
      onChange={onChange}
      formatValue={formatValue}
      disabled={disabled}
    />
  );
};
