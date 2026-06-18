'use client';

import { motion } from 'framer-motion';
import { fidelityBand, fidelityColor } from './fidelity';

// A brass-rimmed fidelity dial. The reagent arc sweeps to the settled reading
// of how well the source meaning survived the transmutation. Sits in the
// distillation column between the two vessels.
export default function FidelityDial({
  value,
  size = 150,
  settling = false,
}: {
  value: number;
  size?: number;
  settling?: boolean;
}) {
  const v = Math.max(0, Math.min(100, value));
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const dash = (v / 100) * c;
  const color = fidelityColor(v);

  return (
    <div
      className="relative grid place-items-center"
      style={{ width: size, height: size }}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      aria-label={`Fidelity ${v} of 100, ${fidelityBand(v)}`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(216,162,62,0.14)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - dash }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
          style={{ filter: `drop-shadow(0 0 7px ${color})` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span
          className="tnum display text-4xl leading-none"
          style={{ color, textShadow: `0 0 18px ${color}` }}
        >
          {v}
        </span>
        <span className="mono mt-1 text-[9px] uppercase tracking-[0.2em] text-faint">
          {settling ? 'sealing' : 'fidelity'}
        </span>
        <span
          className="mono mt-1 text-[9px] uppercase tracking-[0.12em]"
          style={{ color }}
        >
          {fidelityBand(v)}
        </span>
      </div>
    </div>
  );
}
