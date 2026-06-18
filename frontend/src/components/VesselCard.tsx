'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import type { Vessel } from '@/lib/contract';
import { FORM_META, shortAddr } from '@/lib/contract';
import { fidelityBand, fidelityColor } from './fidelity';

// A VESSEL, not a uniform grid card. A form-label tag and a small fidelity ring
// sit on the front; the card flips to toggle between the source and the
// transmuted result. Charged vessels show a transmute action instead of a flip.

function MiniRing({ value, size = 44 }: { value: number; size?: number }) {
  const v = Math.max(0, Math.min(100, value));
  const stroke = 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = fidelityColor(v);
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(216,162,62,0.16)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          style={{ filter: `drop-shadow(0 0 4px ${color})` }}
        />
      </svg>
      <span className="tnum absolute mono text-[11px] font-600" style={{ color }}>
        {v}
      </span>
    </div>
  );
}

export default function VesselCard({
  vessel,
  active,
  onSelect,
  onTransmute,
  transmuting,
  canWrite,
}: {
  vessel: Vessel;
  active: boolean;
  onSelect: () => void;
  onTransmute: () => void;
  transmuting: boolean;
  canWrite: boolean;
}) {
  const [showResult, setShowResult] = useState(false);
  const meta = FORM_META[vessel.form];
  const sealed = vessel.status === 'TRANSMUTED';
  const color = fidelityColor(vessel.fidelity);
  const face = sealed && showResult ? 'result' : 'source';

  return (
    <motion.div
      layout
      onClick={onSelect}
      className={`glasspane cursor-pointer rounded-vessel p-4 transition-shadow ${
        active ? 'glow-brass' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mono text-[10px] text-faint">{vessel.id}</span>
            <span
              className="rounded-full border px-2 py-0.5 text-[9px] uppercase tracking-[0.12em]"
              style={{ borderColor: 'rgba(216,162,62,0.4)', color: 'rgb(var(--brass-rgb))' }}
            >
              {meta.label}
            </span>
            <span
              className="mono text-[9px] uppercase tracking-wider"
              style={{ color: sealed ? color : 'rgb(var(--muted-rgb))' }}
            >
              {sealed ? fidelityBand(vessel.fidelity) : 'CHARGED'}
            </span>
          </div>
        </div>
        {sealed ? <MiniRing value={vessel.fidelity} /> : null}
      </div>

      <motion.div
        key={face}
        initial={{ rotateX: 12, opacity: 0 }}
        animate={{ rotateX: 0, opacity: 1 }}
        transition={{ duration: 0.28 }}
        className="mt-3"
      >
        {face === 'result' && sealed ? (
          <>
            <p className="mono text-[9px] uppercase tracking-[0.16em] text-reagent">transmuted</p>
            <p className="mt-1 line-clamp-5 whitespace-pre-line text-sm leading-relaxed text-ink/95">
              {vessel.output}
            </p>
            {vessel.shift_note ? (
              <p className="mono mt-2 line-clamp-2 text-[10px] italic text-muted">
                what shifted: {vessel.shift_note}
              </p>
            ) : null}
          </>
        ) : (
          <>
            <p className="mono text-[9px] uppercase tracking-[0.16em] text-faint">source</p>
            <p className="mt-1 line-clamp-4 text-sm leading-relaxed text-ink/85">{vessel.source}</p>
          </>
        )}
      </motion.div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="mono text-[10px] text-faint">by {shortAddr(vessel.author)}</span>
        {sealed ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowResult((s) => !s);
            }}
            className="mono rounded-xs border px-2.5 py-1 text-[11px] text-muted transition-colors hover:text-brass hairline"
          >
            {showResult ? 'show source' : 'show result'}
          </button>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onTransmute();
            }}
            disabled={!canWrite || transmuting}
            className="rounded-xs border border-reagent/50 bg-reagent/10 px-3 py-1 text-[11px] font-600 text-reagent transition-colors hover:bg-reagent/20 disabled:opacity-40"
          >
            {transmuting ? 'transmuting...' : 'Transmute'}
          </button>
        )}
      </div>
    </motion.div>
  );
}
