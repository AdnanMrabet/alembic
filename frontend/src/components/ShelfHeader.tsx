'use client';

import { FAUCET, shortAddr } from '@/lib/contract';
import type { WalletState } from '@/hooks/useWallet';
import CopyChip from './CopyChip';

// The header is a slim APOTHECARY shelf-label band. The brand sits as an
// engraved apothecary label dead center; the wallet hangs as a small bottle-tag
// aside on the right. Not brand-left / wallet-right.
export default function ShelfHeader({ wallet }: { wallet: WalletState }) {
  const { address, onChain, balance, connecting, hasProvider, connect, disconnect } = wallet;

  return (
    <header className="relative border-b border-brass/20 bg-panel/50 backdrop-blur">
      {/* engraved rule lines that read as a shelf edge */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-brass/25" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-brass/15" />

      <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3">
        {/* left rule ornament */}
        <div className="hidden items-center gap-2 sm:flex">
          <span className="mono text-[10px] uppercase tracking-[0.22em] text-faint">est. on</span>
          <span className="mono text-[10px] uppercase tracking-[0.22em] text-brass">
            bradbury testnet
          </span>
        </div>

        {/* center apothecary label */}
        <div className="flex flex-col items-center text-center">
          <div className="rounded-sm border border-brass/40 bg-bg/40 px-5 py-1.5 glow-brass">
            <p className="display text-2xl leading-none tracking-[0.06em] text-brass engrave">
              alembic
            </p>
          </div>
          <p className="mono mt-1 text-[9px] uppercase tracking-[0.28em] text-faint">
            an ai transmutation bench
          </p>
        </div>

        {/* right wallet bottle-tag */}
        <div className="flex items-center justify-end">
          <div className="flex items-center gap-2 rounded-sm border border-brass/25 bg-bg/40 px-3 py-1.5">
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${
                onChain ? 'bg-reagent' : 'bg-ember'
              }`}
              aria-hidden="true"
            />
            {address ? (
              <div className="flex flex-col items-end leading-tight">
                <CopyChip value={address} label={shortAddr(address)} className="text-muted" />
                <span className="mono text-[9px] text-faint">
                  {onChain ? 'bradbury' : 'wrong chain'} - {balance ?? '--'} GEN
                </span>
              </div>
            ) : (
              <span className="mono text-[10px] text-faint">no bottle-tag</span>
            )}
            {address ? (
              <button
                onClick={disconnect}
                className="mono ml-1 rounded-xs border px-2 py-0.5 text-[10px] text-muted transition-colors hover:text-ink hairline"
              >
                unhook
              </button>
            ) : (
              <button
                onClick={connect}
                disabled={connecting}
                className="mono ml-1 rounded-xs border border-brass/50 bg-brass/10 px-2 py-0.5 text-[10px] font-600 text-brass transition-colors hover:bg-brass/20"
              >
                {connecting ? 'hooking...' : hasProvider ? 'connect' : 'connect'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* faucet hint baseline */}
      {!address ? (
        <div className="mx-auto max-w-6xl px-4 pb-2 text-center sm:text-right">
          <a
            href={FAUCET}
            target="_blank"
            rel="noopener noreferrer"
            className="mono text-[10px] text-brass underline decoration-dotted underline-offset-2 hover:text-reagent"
          >
            need GEN? claim from the faucet
          </a>
        </div>
      ) : null}
    </header>
  );
}
