import React, { useRef, useEffect } from 'react';
import { synth } from '../audio/synthEngine';

interface AudioVisualizerProps {
  isPlaying: boolean;
}

export const AudioVisualizer: React.FC<AudioVisualizerProps> = ({ isPlaying }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = (canvas.width = canvas.parentElement?.clientWidth || 240);
    let height = (canvas.height = canvas.parentElement?.clientHeight || 80);

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
    };

    window.addEventListener('resize', handleResize);

    const render = () => {
      const data = synth.getVisualizerData();

      // Clear with slight dark fade for phosphor trail persistence
      ctx.fillStyle = 'rgba(8, 8, 8, 0.35)';
      ctx.fillRect(0, 0, width, height);

      // Grid Lines
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      // Center horizontal line
      ctx.moveTo(0, height / 2);
      ctx.lineTo(width, height / 2);
      // Vertical quadrant lines
      ctx.moveTo(width * 0.25, 0);
      ctx.lineTo(width * 0.25, height);
      ctx.moveTo(width * 0.5, 0);
      ctx.lineTo(width * 0.5, height);
      ctx.moveTo(width * 0.75, 0);
      ctx.lineTo(width * 0.75, height);
      ctx.stroke();

      if (data && isPlaying) {
        const { timeDomain, frequency } = data;

        // 1. Draw Spectrum Bars in Background
        const barCount = 32;
        const barWidth = width / barCount;
        for (let i = 0; i < barCount; i++) {
          const freqIndex = Math.floor((i / barCount) * (frequency.length * 0.5));
          const val = frequency[freqIndex] / 255;
          const barHeight = val * height * 0.65;

          ctx.fillStyle = `rgba(249, 115, 22, ${0.15 + val * 0.4})`;
          ctx.fillRect(i * barWidth + 1, height - barHeight, barWidth - 2, barHeight);
        }

        // 2. Draw Oscilloscope Waveform Line
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#f97316';
        ctx.shadowColor = '#ea580c';
        ctx.shadowBlur = 8;
        ctx.beginPath();

        const sliceWidth = width / timeDomain.length;
        let x = 0;

        for (let i = 0; i < timeDomain.length; i++) {
          const v = timeDomain[i] / 128.0; // 0 to 2, 1 is center
          const y = (v * height) / 2;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }

        ctx.stroke();
        ctx.shadowBlur = 0; // reset shadow
      } else {
        // Idle flatline with subtle pulse
        ctx.strokeStyle = 'rgba(249, 115, 22, 0.4)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    animFrameRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isPlaying]);

  return (
    <div className="relative w-full h-full rounded-lg overflow-hidden border border-white/10 bg-[#080808] shadow-inner flex items-center justify-center">
      <canvas ref={canvasRef} className="w-full h-full block" />
      <div className="absolute top-1 left-2 text-[9px] font-mono font-semibold text-orange-500/80 pointer-events-none tracking-widest uppercase">
        CRT SCOPE // AIRA DSP
      </div>
    </div>
  );
};
