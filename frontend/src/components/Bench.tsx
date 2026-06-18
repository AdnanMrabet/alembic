'use client';

import { motion } from 'framer-motion';
import type { Vessel } from '@/lib/contract';
import { FORM_META } from '@/lib/contract';
import FidelityDial from './FidelityDial';
import { fidelityBand, fidelityColor } from './fidelity';

// The hero IS the live vessel: a two-vessel bench. The source glass sits left,
// the transmuted glass sits right, and a distillation column with the fidelity
// dial bridges them. When a transmutation is settling, reagent rises up the
// column and condenses into the output glass.

function GlassVessel({
  title,
  children,
  active = false,
}: {
  title: string;
  children: React.ReactNode;
  active?: boolean;
}) {
  return (
    <div
      className={`glasspane relative flex min-h-[230px] flex-1 flex-col rounded-vessel p-4 ${
        active ? 'glow-reagent' : ''
      }`}
    >
      {/* brass neck + stopper */}
      <div className="pointer-events-none absolute left-1/2 top-0 h-3 w-16 -translate-x-1/2 -translate-y-1/2 rounded-full border border-brass/40 bg-panel2/80" />
      <span className="mono text-[10px] uppercase tracking-[0.22em] text-faint">{title}</span>
      <div className="mt-2 flex-1">{children}</div>
    </div>
  );
}

export default function Bench({
  vessel,
  settling,
  draftOutput,
  draftFidelity,
}: {
  vessel: Vessel | null;
  settling: boolean;
  draftOutput?: string;
  draftFidelity?: number;
}) {
  const meta = vessel ? FORM_META[vessel.form] : null;
  const sealed = vessel?.status === 'TRANSMUTED';
  const shownOutput = settling ? draftOutput ?? '' : vessel?.output ?? '';
  const shownFidelity = settling
    ? draftFidelity ?? 0
    : vessel?.fidelity ?? 0;
  const color = fidelityColor(shownFidelity);

  return (
    <section aria-label="Transmutation bench" className="relative">
      <div className="grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr]">
        {/* source vessel (left) */}
        <GlassVessel title="source vessel">
          {vessel ? (
            <p className="text-sm leading-relaxed text-ink/90">{vessel.source}</p>
          ) : (
            <p className="text-sm text-faint">
              An empty flask, waiting to be charged. Drop a source text below and choose what it
              should become.
            </p>
          )}
          {vessel ? (
            <p className="mono mt-3 text-[10px] text-faint">{vessel.source.length}/600 chars</p>
          ) : null}
        </GlassVessel>

        {/* distillation column (middle) */}
        <div className="relative flex flex-col items-center justify-center gap-3 px-1">
          <div
            className={`relative h-20 w-7 overflow-hidden rounded-full border border-brass/30 bg-panel/60 ${
              settling ? 'rising' : ''
            }`}
            aria-hidden="true"
          >
            <div
              className="absolute inset-x-0 bottom-0 rounded-b-full"
              style={{
                height: `${Math.max(8, shownFidelity)}%`,
                background:
                  'linear-gradient(to top, rgba(122,208,196,0.55), rgba(216,162,62,0.35))',
                transition: 'height 1.1s cubic-bezier(0.22,1,0.36,1)',
              }}
            />
          </div>
          <FidelityDial value={shownFidelity} settling={settling} />
          {meta ? (
            <span
              className="rounded-full border px-3 py-1 text-[10px] uppercase tracking-[0.14em]"
              style={{ borderColor: 'rgba(216,162,62,0.4)', color: 'rgb(var(--brass-rgb))' }}
            >
              {meta.label}
            </span>
          ) : null}
        </div>

        {/* transmuted vessel (right) */}
        <GlassVessel title="transmuted vessel" active={settling || sealed}>
          {settling ? (
            shownOutput ? (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-sm leading-relaxed text-reagent text-glow-reagent"
              >
                {shownOutput}
              </motion.p>
            ) : (
              <p className="mono text-sm text-faint">
                The reagent is rising. The Alchemist is still forming the artifact...
              </p>
            )
          ) : sealed && vessel ? (
            <>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink/95">
                {vessel.output}
              </p>
              {vessel.shift_note ? (
                <p className="mono mt-3 text-[11px] italic text-muted">what shifted: {vessel.shift_note}</p>
              ) : null}
              <p
                className="mono mt-3 text-[10px] uppercase tracking-[0.14em]"
                style={{ color }}
              >
                {fidelityBand(vessel.fidelity)} - fidelity {vessel.fidelity}
              </p>
            </>
          ) : (
            <p className="text-sm text-faint">
              Nothing has condensed here yet. Charge a vessel and transmute it to watch the source
              redistil into its target form.
            </p>
          )}
        </GlassVessel>
      </div>
    </section>
  );
}
