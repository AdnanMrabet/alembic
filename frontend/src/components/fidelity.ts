// Fidelity reading helpers, shared across the bench. Fidelity is how well the
// core meaning of the source survived the transmutation into the target form.

export function fidelityBand(v: number): string {
  if (v >= 90) return 'TRUE TO SOURCE';
  if (v >= 75) return 'FAITHFUL';
  if (v >= 55) return 'RECOGNISABLE';
  if (v >= 35) return 'LOOSE';
  return 'TRANSMUTED AWAY';
}

// Brass reads as a faithful distillation; ember warns the meaning drifted.
// No neon: every stop is warm and alchemical.
export function fidelityColor(v: number): string {
  if (v >= 75) return 'rgb(var(--reagent-rgb))'; // distilled teal, the clean reagent
  if (v >= 45) return 'rgb(var(--brass-rgb))'; // brass, holding together
  return 'rgb(var(--ember-rgb))'; // ember, the meaning burned off
}

export function fidelityGlow(v: number): string {
  const c = fidelityColor(v);
  return `0 0 18px ${c}`;
}
