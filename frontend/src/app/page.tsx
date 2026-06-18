'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CONTRACT_ADDRESS,
  EXPLORER,
  FAUCET,
  FORMS,
  IS_DEPLOYED,
  chargeVessel,
  fetchForms,
  fetchVessels,
  friendlyError,
  makeWalletClient,
  shortAddr,
  transmuteVessel,
  type Form,
  type LeaderDraft,
  type Vessel,
} from '@/lib/contract';
import { useWallet } from '@/hooks/useWallet';
import { useToasts } from '@/components/Toasts';
import ShelfHeader from '@/components/ShelfHeader';
import Bench from '@/components/Bench';
import ChargeComposer from '@/components/ChargeComposer';
import VesselShelf from '@/components/VesselShelf';
import ConsensusOverlay from '@/components/ConsensusOverlay';
import ConfirmDialog from '@/components/ConfirmDialog';
import ErrorBoundary from '@/components/ErrorBoundary';

type Pending =
  | { kind: 'charge'; source: string; form: Form }
  | { kind: 'transmute'; vessel: Vessel }
  | null;

const POLL_MS = 90_000;
const CONFIRM_BODY =
  'This submits a transaction on Bradbury Testnet. Network fees apply. Continue?';

export default function Page() {
  const wallet = useWallet();
  const toasts = useToasts();

  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [forms, setForms] = useState<Form[]>([...FORMS]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [chargeBusy, setChargeBusy] = useState(false);
  const [transmutingId, setTransmutingId] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);

  // consensus overlay state
  const [consActive, setConsActive] = useState(false);
  const [consStatus, setConsStatus] = useState('PENDING');
  const [consDraft, setConsDraft] = useState<LeaderDraft | null>(null);
  const [consElapsed, setConsElapsed] = useState(0);
  const [consHash, setConsHash] = useState<string | null>(null);
  const [consForm, setConsForm] = useState<Form | null>(null);

  const inFlight = useRef(false);
  const elapsedTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const canWrite = !!wallet.address && wallet.onChain && IS_DEPLOYED;

  const stats = useMemo(() => {
    const total = vessels.length;
    const sealed = vessels.filter((v) => v.status === 'TRANSMUTED');
    const readings = sealed.map((v) => v.fidelity);
    const avg = readings.length
      ? Math.round(readings.reduce((a, b) => a + b, 0) / readings.length)
      : 0;
    const peak = readings.length ? Math.max(...readings) : 0;
    return { total, transmuted: sealed.length, avg, peak };
  }, [vessels]);

  const active = useMemo(
    () => vessels.find((v) => v.id === activeId) ?? null,
    [vessels, activeId],
  );

  const load = useCallback(
    async (silent = false) => {
      if (!IS_DEPLOYED) {
        setLoading(false);
        return;
      }
      if (inFlight.current) return;
      if (!silent) setLoading(true);
      try {
        const list = await fetchVessels(0);
        setVessels(list);
        setActiveId((cur) => {
          if (cur && list.some((v) => v.id === cur)) return cur;
          const firstSealed = list.find((v) => v.status === 'TRANSMUTED');
          return firstSealed ? firstSealed.id : list[0]?.id ?? cur;
        });
      } catch (e) {
        if (!silent) toasts.push({ kind: 'warn', title: 'Read failed', body: friendlyError(e) });
      } finally {
        setLoading(false);
      }
    },
    [toasts],
  );

  useEffect(() => {
    load();
  }, [load]);

  // The picker is fed from chain: read the closed FORMS set once on mount.
  useEffect(() => {
    if (!IS_DEPLOYED) return;
    let cancelled = false;
    fetchForms()
      .then((f) => {
        if (!cancelled && f.length > 0) setForms(f);
      })
      .catch(() => {
        /* keep the locally mirrored fallback set */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // poll every 90s, paused while a tx is in flight
  useEffect(() => {
    const id = setInterval(() => {
      if (!inFlight.current) load(true);
    }, POLL_MS);
    return () => clearInterval(id);
  }, [load]);

  const startElapsed = () => {
    setConsElapsed(0);
    const t0 = Date.now();
    elapsedTimer.current = setInterval(() => {
      setConsElapsed(Math.floor((Date.now() - t0) / 1000));
    }, 1000);
  };
  const stopElapsed = () => {
    if (elapsedTimer.current) clearInterval(elapsedTimer.current);
    elapsedTimer.current = null;
  };

  // ---- charge flow -------------------------------------------------------
  const runCharge = useCallback(
    async (source: string, form: Form) => {
      if (!wallet.address) return;
      setChargeBusy(true);
      inFlight.current = true;
      try {
        const client = makeWalletClient(wallet.address);
        const hash = (await chargeVessel(client, source, form)) as `0x${string}`;
        toasts.push({
          kind: 'info',
          title: 'Vessel submitted',
          body: 'Charging the vessel on-chain.',
          href: `${EXPLORER}/tx/${hash}`,
          hrefLabel: 'view tx',
        });
        const { pollUntilDecided } = await import('@/lib/contract');
        await pollUntilDecided(client, hash);
        toasts.push({
          kind: 'good',
          title: 'Vessel charged',
          body: 'It is CHARGED and ready to transmute.',
        });
        await load(true);
        wallet.refreshBalance();
      } catch (e) {
        toasts.push({ kind: 'warn', title: 'Could not charge', body: friendlyError(e) });
      } finally {
        setChargeBusy(false);
        inFlight.current = false;
      }
    },
    [wallet, toasts, load],
  );

  // ---- transmute flow ----------------------------------------------------
  const runTransmute = useCallback(
    async (vessel: Vessel) => {
      if (!wallet.address) return;
      setTransmutingId(vessel.id);
      setActiveId(vessel.id);
      inFlight.current = true;
      setConsDraft(null);
      setConsStatus('PENDING');
      setConsHash(null);
      setConsForm(vessel.form);
      setConsActive(true);
      startElapsed();
      try {
        const client = makeWalletClient(wallet.address);
        const hash = (await transmuteVessel(client, vessel.id)) as `0x${string}`;
        setConsHash(hash);
        toasts.push({
          kind: 'info',
          title: 'Transmutation submitted',
          body: 'Validators are convening at the bench.',
          href: `${EXPLORER}/tx/${hash}`,
          hrefLabel: 'view tx',
        });

        const { pollUntilDecided } = await import('@/lib/contract');
        const { status } = await pollUntilDecided(client, hash, (s, d) => {
          setConsStatus(s);
          if (d) setConsDraft(d);
        });

        if (status === 'ACCEPTED' || status === 'FINALIZED') {
          await load(true);
          toasts.push({
            kind: 'good',
            title: 'Vessel sealed',
            body: 'The transmuted artifact is on-chain.',
          });
        } else if (status === 'UNDETERMINED') {
          toasts.push({
            kind: 'warn',
            title: 'Consensus undetermined',
            body: 'Validators could not agree this round. You can transmute it again.',
          });
        } else {
          toasts.push({
            kind: 'warn',
            title: 'Still sealing',
            body: 'The transmutation is taking longer than expected. It may seal shortly.',
          });
          await load(true);
        }
        wallet.refreshBalance();
      } catch (e) {
        toasts.push({ kind: 'warn', title: 'Transmutation failed', body: friendlyError(e) });
      } finally {
        stopElapsed();
        setConsActive(false);
        setTransmutingId(null);
        inFlight.current = false;
      }
    },
    [wallet, toasts, load],
  );

  useEffect(() => () => stopElapsed(), []);

  // ---- confirm gate ------------------------------------------------------
  const confirm = () => {
    const p = pending;
    setPending(null);
    if (!p) return;
    if (p.kind === 'charge') runCharge(p.source, p.form);
    else runTransmute(p.vessel);
  };

  const draftFidelity = consDraft?.fidelity;
  const draftOutput = consDraft?.output;

  return (
    <ErrorBoundary>
      <ShelfHeader wallet={wallet} />

      <main className="relative min-h-screen pb-20">
        {/* live telemetry strip */}
        <div className="mx-auto mt-6 flex max-w-3xl flex-wrap items-center justify-center gap-x-8 gap-y-2 px-4 text-center">
          <Stat label="vessels" value={stats.total} />
          <Stat label="transmuted" value={stats.transmuted} accent />
          <Stat label="avg fidelity" value={stats.avg} accent />
          <Stat label="peak" value={stats.peak} />
        </div>

        {/* ===== the bench (live) - the hero IS the live vessel ===== */}
        <section aria-label="Live bench" className="mx-auto mt-6 max-w-5xl px-4">
          {!IS_DEPLOYED ? (
            <AwaitingDeploy />
          ) : (
            <Bench
              vessel={active}
              settling={consActive}
              draftOutput={draftOutput}
              draftFidelity={draftFidelity}
            />
          )}
        </section>

        {/* ===== charge composer ===== */}
        <div className="mx-auto mt-8 max-w-5xl px-4">
          <ChargeComposer
            onCharge={(source, form) => setPending({ kind: 'charge', source, form })}
            busy={chargeBusy}
            canWrite={canWrite}
            forms={forms}
          />
          {!IS_DEPLOYED ? (
            <p className="mono mt-2 text-[11px] text-brass">
              Reads and writes activate once the contract address is set in lib/contract.ts.
            </p>
          ) : !wallet.address ? (
            <p className="mono mt-2 text-[11px] text-faint">
              Need GEN? Claim from the{' '}
              <a
                href={FAUCET}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brass underline decoration-dotted underline-offset-2"
              >
                faucet
              </a>
              .
            </p>
          ) : null}
        </div>

        {/* ===== the apothecary shelf ===== */}
        <div className="mx-auto mt-10 max-w-5xl px-4">
          <VesselShelf
            vessels={vessels}
            loading={loading}
            activeId={activeId}
            onSelect={(v) => setActiveId(v.id)}
            onTransmute={(v) => setPending({ kind: 'transmute', vessel: v })}
            transmutingId={transmutingId}
            canWrite={canWrite}
          />
        </div>

        {/* ===== the rite (how it works) ===== */}
        <section aria-labelledby="rite-h" className="mx-auto mt-12 max-w-5xl px-4">
          <h2 id="rite-h" className="display text-xl text-ink engrave">
            The rite of transmutation
          </h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Rite
              n="i"
              t="Charge"
              d="Pour a source text into a vessel and pick one target form. It lands on-chain as CHARGED, untouched by any model."
            />
            <Rite
              n="ii"
              t="Transmute"
              d="An Alchemist rewrites the source entirely into the chosen form. Validators re-run it and anchor agreement on the fidelity reading within tolerance. The rewrite and note are leader flavor."
            />
            <Rite
              n="iii"
              t="Seal"
              d="A deterministic backstop clamps fidelity, holds the chosen form, caps the output, and seals the vessel as TRANSMUTED on-chain."
            />
          </div>
        </section>

        {/* ===== engraved footer baseline ===== */}
        <footer className="mx-auto mt-12 max-w-5xl px-4">
          <p className="mono border-t border-brass/15 pt-5 text-center text-[10px] uppercase tracking-[0.18em] text-faint">
            alembic // {IS_DEPLOYED ? shortAddr(CONTRACT_ADDRESS) : 'contract pending deploy'} //
            bradbury testnet // {stats.total} vessels charged // an ai transmutation bench, sealed
            under consensus
          </p>
        </footer>
      </main>

      <ConsensusOverlay
        active={consActive}
        status={consStatus}
        draft={consDraft}
        elapsed={consElapsed}
        hash={consHash}
        explorer={EXPLORER}
        form={consForm}
      />

      <ConfirmDialog
        open={!!pending}
        title={pending?.kind === 'transmute' ? 'Transmute this vessel?' : 'Charge this vessel?'}
        body={CONFIRM_BODY}
        confirmLabel={pending?.kind === 'transmute' ? 'Transmute it' : 'Charge it'}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      />
    </ErrorBoundary>
  );
}

function Stat({ label, value, accent }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className="flex flex-col items-center">
      <span
        className={`tnum display text-3xl leading-none ${
          accent ? 'text-brass text-glow-brass' : 'text-ink'
        }`}
      >
        {value}
      </span>
      <span className="mono mt-1 text-[10px] uppercase tracking-[0.16em] text-faint">{label}</span>
    </div>
  );
}

function Rite({ n, t, d }: { n: string; t: string; d: string }) {
  return (
    <div className="glasspane rounded-vessel p-4">
      <span className="mono text-[11px] lowercase text-brass">{n}</span>
      <p className="display mt-1 text-lg text-ink">{t}</p>
      <p className="mt-1 text-sm text-muted">{d}</p>
    </div>
  );
}

function AwaitingDeploy() {
  return (
    <div className="glasspane mx-auto max-w-xl rounded-vessel border-dashed p-10 text-center">
      <p className="display text-xl text-brass text-glow-brass">Awaiting deploy</p>
      <p className="mt-2 text-sm text-muted">
        The bench is wired to the alembic contract but the on-chain address has not been set yet.
        Once deployed, every vessel you see here is live chain data, never a mock.
      </p>
    </div>
  );
}
