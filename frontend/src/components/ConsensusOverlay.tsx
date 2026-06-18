'use client';

import { AnimatePresence, motion } from 'framer-motion';
import type { LeaderDraft } from '@/lib/contract';
import { FORM_META, type Form } from '@/lib/contract';
import { fidelityBand, fidelityColor } from './fidelity';

// Honest, informative status names. Leader rotation/timeout is NOT an error;
// the network simply rotates and keeps distilling.
const STATUS_COPY: Record<string, string> = {
  PENDING: 'Vessel queued. Waiting for a leader to pick up the distillation.',
  PROPOSING: 'The Alchemist is drafting the transmuted artifact.',
  COMMITTING: 'Validators are committing their independent fidelity readings.',
  REVEALING: 'Validators are revealing and anchoring on fidelity.',
  LEADER_TIMEOUT: 'Leader rotated. A fresh alchemist takes the bench. Still distilling.',
  VALIDATORS_TIMEOUT: 'Validator set is rotating. Consensus continues. Still distilling.',
  ACCEPTED: 'Consensus reached. Sealing the vessel.',
  FINALIZED: 'Sealed on-chain.',
};

// The distillation column: reagent rises and condenses while consensus runs.
function Column({ fidelity }: { fidelity?: number }) {
  const v = typeof fidelity === 'number' ? Math.max(0, Math.min(100, fidelity)) : 22;
  const color = fidelityColor(v);
  return (
    <div className="relative grid place-items-center" style={{ width: 120, height: 160 }}>
      {/* glass column */}
      <div className="rising relative h-[150px] w-9 overflow-hidden rounded-full border border-brass/40 bg-panel/60">
        <div
          className="absolute inset-x-0 bottom-0 rounded-b-full"
          style={{
            height: `${Math.max(12, v)}%`,
            background: 'linear-gradient(to top, rgba(122,208,196,0.6), rgba(216,162,62,0.4))',
            transition: 'height 1.1s cubic-bezier(0.22,1,0.36,1)',
          }}
        />
      </div>
      {/* condensing droplet at the spout */}
      <motion.span
        className="absolute -right-1 top-3 h-2 w-2 rounded-full"
        style={{ background: color, boxShadow: `0 0 8px ${color}` }}
        animate={{ y: [0, 6, 0], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
        aria-hidden="true"
      />
    </div>
  );
}

export default function ConsensusOverlay({
  active,
  status,
  draft,
  elapsed,
  hash,
  explorer,
  form,
}: {
  active: boolean;
  status: string;
  draft: LeaderDraft | null;
  elapsed: number;
  hash: string | null;
  explorer: string;
  form: Form | null;
}) {
  const copy = STATUS_COPY[status] ?? 'Working through consensus. Still distilling.';
  const fid = draft?.fidelity;
  const meta = form ? FORM_META[form] : null;

  return (
    <AnimatePresence>
      {active ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] grid place-items-center bg-bg/85 px-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Transmuting the source under validator consensus"
        >
          <motion.div
            initial={{ scale: 0.96, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            className="glasspane w-full max-w-lg rounded-vessel p-6"
          >
            <div className="flex items-center gap-4">
              <Column fidelity={fid} />
              <div className="min-w-0 flex-1">
                <p className="display text-xl text-brass text-glow-brass">Distilling</p>
                <p className="mono mt-1 text-[11px] uppercase tracking-[0.18em] text-faint">
                  {status} - {elapsed}s elapsed
                </p>
                <p className="mt-2 text-sm text-muted">{copy}</p>
                {meta ? (
                  <p className="mono mt-2 text-[10px] uppercase tracking-[0.14em] text-faint">
                    into {meta.label}
                  </p>
                ) : null}
              </div>
            </div>

            {/* leader draft peek - the forming output + fidelity */}
            <div className="mt-5 rounded-sm border bg-bg/50 p-3 hairline">
              <div className="flex items-center justify-between">
                <span className="mono text-[10px] uppercase tracking-[0.18em] text-faint">
                  leader draft peek
                </span>
                {typeof fid === 'number' ? (
                  <span
                    className="tnum mono text-xs font-600"
                    style={{ color: fidelityColor(fid) }}
                  >
                    fidelity ~{fid} - {fidelityBand(fid)}
                  </span>
                ) : (
                  <span className="mono text-[10px] text-faint">forming...</span>
                )}
              </div>
              <div className="mt-2">
                {draft && draft.output ? (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="max-h-32 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-reagent"
                  >
                    {draft.output}
                  </motion.p>
                ) : (
                  <p className="mono text-xs text-faint">
                    The artifact has not condensed yet. The leader is still rewriting the source.
                  </p>
                )}
              </div>
            </div>

            <p className="mt-4 text-center text-[11px] text-faint">
              A transmutation can take one to five minutes. Leave this open; the sealed vessel
              renders the moment consensus settles.
            </p>
            {hash ? (
              <p className="mono mt-2 text-center text-[10px]">
                <a
                  href={`${explorer}/tx/${hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-brass underline decoration-dotted underline-offset-2"
                >
                  track tx on explorer
                </a>
              </p>
            ) : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
