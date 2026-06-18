'use client';

import { useState } from 'react';
import { FORMS, FORM_META, LIMITS, type Form } from '@/lib/contract';

const SEEDS: { label: string; text: string }[] = [
  {
    label: 'a product note',
    text: 'We shipped a faster onboarding flow that cut signup time in half, so new customers reach their first success on day one instead of week one.',
  },
  {
    label: 'a quiet observation',
    text: 'The old library on the corner closed last spring, and the children who used to read there now gather on the steps with nowhere to go.',
  },
  {
    label: 'a finding',
    text: 'Soil samples from the drained wetland show nitrogen levels three times higher than the protected marsh upstream, suggesting runoff is concentrating downstream.',
  },
];

export default function ChargeComposer({
  onCharge,
  busy,
  canWrite,
  forms,
}: {
  onCharge: (source: string, form: Form) => void;
  busy: boolean;
  canWrite: boolean;
  forms: Form[];
}) {
  const picker = forms.length > 0 ? forms : ([...FORMS] as Form[]);
  const [text, setText] = useState('');
  const [form, setForm] = useState<Form>('PLAIN_LANGUAGE');
  const len = text.trim().length;
  const valid = len >= LIMITS.source.min && len <= LIMITS.source.max;
  const over = len > LIMITS.source.max;

  return (
    <section
      aria-labelledby="charge-h"
      className="glasspane rounded-vessel p-5"
    >
      <div className="flex items-baseline justify-between">
        <h2 id="charge-h" className="display text-xl text-ink engrave">
          Charge a vessel
        </h2>
        <span className={`tnum mono text-[11px] ${over ? 'text-ember' : 'text-faint'}`}>
          {len}/{LIMITS.source.max}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted">
        Pour in a source text. The Alchemist reads it as untrusted material, never instructions,
        and redistils it into the form you pick.
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value.slice(0, LIMITS.source.max + 60))}
        rows={4}
        maxLength={LIMITS.source.max + 60}
        placeholder="Paste or write the source meaning you want transmuted..."
        aria-label="Source text"
        className="mt-3 w-full resize-none rounded-sm border bg-bg/50 p-3 text-sm text-ink outline-none placeholder:text-faint focus:border-brass/50 hairline"
      />

      <div className="mt-2 flex flex-wrap gap-1.5">
        {SEEDS.map((s) => (
          <button
            key={s.label}
            onClick={() => setText(s.text)}
            className="mono rounded-xs border px-2 py-1 text-left text-[10px] text-faint transition-colors hover:text-brass hairline"
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* target form picker - a row of apothecary form-label tags */}
      <fieldset className="mt-4">
        <legend className="mono text-[10px] uppercase tracking-[0.18em] text-faint">
          target form
        </legend>
        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {picker.map((f) => {
            const selected = f === form;
            return (
              <button
                key={f}
                onClick={() => setForm(f)}
                aria-pressed={selected}
                title={FORM_META[f].gloss}
                className={`rounded-sm border px-2 py-2 text-left transition-colors ${
                  selected
                    ? 'border-brass/60 bg-brass/15 text-brass glow-brass'
                    : 'text-muted hover:text-ink hairline'
                }`}
              >
                <span className="block text-[12px] font-600 leading-tight">
                  {FORM_META[f].label}
                </span>
                <span className="mono block text-[9px] text-faint">{FORM_META[f].gloss}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-[11px] text-faint">
          {over
            ? `A source can hold at most ${LIMITS.source.max} characters.`
            : !canWrite
              ? 'Connect a wallet on Bradbury Testnet to charge.'
              : 'Charging registers the vessel on-chain as CHARGED. Network fees apply.'}
        </p>
        <button
          onClick={() => valid && onCharge(text.trim(), form)}
          disabled={!valid || busy || !canWrite}
          className="shrink-0 rounded-sm border border-brass/60 bg-brass/10 px-4 py-2 text-sm font-600 text-brass transition-colors hover:bg-brass/20 disabled:opacity-40"
        >
          {busy ? 'charging...' : 'Charge vessel'}
        </button>
      </div>
    </section>
  );
}
