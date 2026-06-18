'use client';

import type { Vessel } from '@/lib/contract';
import VesselCard from './VesselCard';

function SkeletonVessel() {
  return (
    <div className="glasspane rounded-vessel p-4">
      <div className="skeleton h-3 w-1/3" />
      <div className="skeleton mt-3 h-3 w-5/6" />
      <div className="skeleton mt-2 h-3 w-2/3" />
    </div>
  );
}

export default function VesselShelf({
  vessels,
  loading,
  activeId,
  onSelect,
  onTransmute,
  transmutingId,
  canWrite,
}: {
  vessels: Vessel[];
  loading: boolean;
  activeId: string | null;
  onSelect: (v: Vessel) => void;
  onTransmute: (v: Vessel) => void;
  transmutingId: string | null;
  canWrite: boolean;
}) {
  return (
    <section aria-labelledby="shelf-h">
      <div className="flex items-baseline justify-between">
        <h2 id="shelf-h" className="display text-xl text-ink engrave">
          The apothecary shelf
        </h2>
        <span className="mono text-[11px] text-faint">newest first</span>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {loading && vessels.length === 0 ? (
          <>
            <SkeletonVessel />
            <SkeletonVessel />
            <SkeletonVessel />
            <SkeletonVessel />
          </>
        ) : vessels.length === 0 ? (
          <div className="glasspane col-span-full rounded-vessel border-dashed p-10 text-center">
            <p className="display text-xl text-brass text-glow-brass">The shelf stands empty</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted">
              No vessel has been charged on this bench yet. Pour in a source above, pick a form, and
              the first transmutation will take its place on the shelf, sealed under consensus.
            </p>
          </div>
        ) : (
          vessels.map((v) => (
            <VesselCard
              key={v.id}
              vessel={v}
              active={v.id === activeId}
              onSelect={() => onSelect(v)}
              onTransmute={() => onTransmute(v)}
              transmuting={transmutingId === v.id}
              canWrite={canWrite}
            />
          ))
        )}
      </div>
    </section>
  );
}
