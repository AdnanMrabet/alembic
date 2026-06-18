import { createClient } from 'genlayer-js';
import { testnetBradbury } from 'genlayer-js/chains';

// alembic intelligent contract on GenLayer Bradbury Testnet.
// PARENT: overwrite CONTRACT_ADDRESS (and optionally DEPLOY_TX) after deploy.
export const CONTRACT_ADDRESS = '0x382A56180Ed2C61EEe82822204c5626268Bd1C39';
// PARENT: optionally set the deploy tx hash here (typed string, not a literal).
export const DEPLOY_TX: string = '0xd8822f5af24db3399e64291e6becd98a1c4c861c40b0c59fe1043497bae22821';

// A string-typed zero so the literal comparison below never trips TS2367.
const ZERO: string = '0x0000000000000000000000000000000000000000';
export const IS_DEPLOYED: boolean = CONTRACT_ADDRESS !== ZERO;

export const EXPLORER = 'https://explorer-bradbury.genlayer.com';
export const FAUCET = 'https://testnet-faucet.genlayer.foundation/';

export const BRADBURY_PARAMS = {
  chainId: '0x107D', // 4221
  chainName: 'GenLayer Bradbury Testnet',
  nativeCurrency: { name: 'GEN', symbol: 'GEN', decimals: 18 },
  rpcUrls: ['https://rpc-bradbury.genlayer.com'],
  blockExplorerUrls: ['https://explorer-bradbury.genlayer.com/'],
};

export const readClient = createClient({ chain: testnetBradbury });

export const makeWalletClient = (account: `0x${string}`) =>
  createClient({ chain: testnetBradbury, account });

export type WalletClient = ReturnType<typeof makeWalletClient>;

const ADDRESS = CONTRACT_ADDRESS as `0x${string}`;

export const shortAddr = (a: string, lead = 6, tail = 4): string => {
  const s = String(a ?? '');
  if (s.length <= lead + tail + 1) return s;
  return `${s.slice(0, lead)}\u2026${s.slice(-tail)}`;
};

// ---- closed sets and bounds mirrored from the contract -------------------

export const FORMS = [
  'LEGAL_CLAUSE',
  'CHILDRENS_STORY',
  'TECHNICAL_SPEC',
  'HAIKU',
  'PRESS_RELEASE',
  'PLAIN_LANGUAGE',
  'MARKETING_PITCH',
  'ACADEMIC_ABSTRACT',
] as const;
export type Form = (typeof FORMS)[number];

// Human label + one-line gloss for each closed form, in alembic's voice.
export const FORM_META: Record<Form, { label: string; gloss: string }> = {
  LEGAL_CLAUSE: { label: 'Legal Clause', gloss: 'binding, precise, defensible' },
  CHILDRENS_STORY: { label: "Children's Story", gloss: 'warm, simple, told aloud' },
  TECHNICAL_SPEC: { label: 'Technical Spec', gloss: 'exact, structured, testable' },
  HAIKU: { label: 'Haiku', gloss: 'distilled to a breath' },
  PRESS_RELEASE: { label: 'Press Release', gloss: 'announced, on the record' },
  PLAIN_LANGUAGE: { label: 'Plain Language', gloss: 'stripped of jargon' },
  MARKETING_PITCH: { label: 'Marketing Pitch', gloss: 'sharp, persuasive, alive' },
  ACADEMIC_ABSTRACT: { label: 'Academic Abstract', gloss: 'formal, hedged, cited' },
};

export const LIMITS = {
  source: { min: 1, max: 600 },
  output: { max: 800 },
  note: { max: 200 },
} as const;

export type Status = 'CHARGED' | 'TRANSMUTED' | '';

export interface Vessel {
  id: string;
  source: string;
  form: Form;
  status: Status;
  author: string;
  created: string;
  fidelity: number;
  output: string;
  shift_note: string;
}

export interface Stats {
  vessels: number;
  transmuted: number;
}

// ---- resilient reads -----------------------------------------------------

export async function withRpcRetry<T>(fn: () => Promise<T>, tries = 4): Promise<T> {
  let last: unknown;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (e) {
      last = e;
      // "not found" is included: a freshly deployed contract or a just-sent tx
      // can briefly read as missing while the node catches up.
      if (!/rate limit|429|timeout|network|fetch|too many|not found/i.test(String(e))) throw e;
      // backoff: 2.5s, 5s, 10s, 20s
      await new Promise((r) => setTimeout(r, 2500 * 2 ** i));
    }
  }
  throw last;
}

function toRecord<T>(value: unknown): T {
  if (value instanceof Map) {
    const obj: Record<string, unknown> = {};
    for (const [k, v] of value.entries()) obj[String(k)] = normalize(v);
    return obj as T;
  }
  return value as T;
}

function normalize(value: unknown): unknown {
  if (value instanceof Map) return toRecord(value);
  if (Array.isArray(value)) return value.map(normalize);
  if (typeof value === 'bigint') return value.toString();
  return value;
}

function num(v: unknown): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'bigint') return Number(v);
  const n = Number(String(v ?? '0'));
  return Number.isFinite(n) ? n : 0;
}

function str(v: unknown): string {
  return String(v ?? '');
}

function asStatus(v: unknown): Status {
  const s = str(v).toUpperCase();
  return s === 'CHARGED' || s === 'TRANSMUTED' ? (s as Status) : '';
}

export function asForm(v: unknown): Form {
  const s = str(v).toUpperCase();
  return (FORMS as readonly string[]).includes(s) ? (s as Form) : 'PLAIN_LANGUAGE';
}

export function asVessel(raw: unknown): Vessel {
  const r = toRecord<Record<string, unknown>>(raw);
  return {
    id: str(r.id),
    source: str(r.source),
    form: asForm(r.form),
    status: asStatus(r.status),
    author: str(r.author),
    created: str(r.created),
    fidelity: num(r.fidelity),
    output: str(r.output),
    shift_note: str(r.shift_note),
  };
}

export async function fetchVessels(start = 0): Promise<Vessel[]> {
  const raw = await withRpcRetry(() =>
    readClient.readContract({ address: ADDRESS, functionName: 'get_vessels', args: [BigInt(start)] }),
  );
  const arr = (normalize(raw) as unknown[]) ?? [];
  return arr.map(asVessel);
}

export async function fetchVessel(vesselId: string): Promise<Vessel | null> {
  const raw = await withRpcRetry(() =>
    readClient.readContract({ address: ADDRESS, functionName: 'get_vessel', args: [vesselId] }),
  );
  const r = toRecord<Record<string, unknown>>(normalize(raw));
  if (!r || !r.id) return null;
  return asVessel(r);
}

export async function fetchStats(): Promise<Stats> {
  const raw = await withRpcRetry(() =>
    readClient.readContract({ address: ADDRESS, functionName: 'get_stats', args: [] }),
  );
  const r = toRecord<Record<string, unknown>>(normalize(raw));
  return {
    vessels: num(r.vessels),
    transmuted: num(r.transmuted),
  };
}

// Read the closed FORMS set from chain so the picker mirrors the contract.
export async function fetchForms(): Promise<Form[]> {
  const raw = await withRpcRetry(() =>
    readClient.readContract({ address: ADDRESS, functionName: 'get_forms', args: [] }),
  );
  const arr = (normalize(raw) as unknown[]) ?? [];
  const seen = arr.map(asForm);
  // Preserve the on-chain ordering but guard against an empty/garbled read by
  // falling back to the locally mirrored closed set.
  return seen.length > 0 ? seen : ([...FORMS] as Form[]);
}

// ---- writes --------------------------------------------------------------

export function chargeVessel(client: WalletClient, source: string, targetForm: string) {
  return client.writeContract({
    address: ADDRESS,
    functionName: 'charge',
    args: [source, targetForm],
    value: 0n,
  });
}

export function transmuteVessel(client: WalletClient, vesselId: string) {
  return client.writeContract({
    address: ADDRESS,
    functionName: 'transmute',
    args: [vesselId],
    value: 0n,
  });
}

// ---- transaction polling -------------------------------------------------

const STATUS_NAME: Record<string, string> = {
  '1': 'PENDING',
  '2': 'PROPOSING',
  '3': 'COMMITTING',
  '4': 'REVEALING',
  '5': 'ACCEPTED',
  '6': 'UNDETERMINED',
  '7': 'FINALIZED',
  '8': 'CANCELED',
  '12': 'VALIDATORS_TIMEOUT',
  '13': 'LEADER_TIMEOUT',
};

export const statusName = (s: unknown): string =>
  STATUS_NAME[String(s)] ?? String(s ?? 'PENDING').toUpperCase();

// LEADER_TIMEOUT / VALIDATORS_TIMEOUT are intentionally absent: the network
// rotates the leader and retries, so keep polling through them.
const TERMINAL = new Set(['ACCEPTED', 'FINALIZED', 'UNDETERMINED', 'CANCELED']);

export interface LeaderDraft {
  fidelity?: number;
  output?: string;
  shift_note?: string;
}

function pick(obj: unknown, key: string): unknown {
  if (obj instanceof Map) return obj.get(key);
  if (obj && typeof obj === 'object') return (obj as Record<string, unknown>)[key];
  return undefined;
}

export function extractLeaderDraft(tx: unknown): LeaderDraft | null {
  try {
    const receipts = pick(pick(tx, 'consensus_data'), 'leader_receipt');
    const first = Array.isArray(receipts) ? receipts[0] : receipts;
    const b64 = pick(pick(first, 'eq_outputs'), '0');
    if (typeof b64 !== 'string' || b64.length === 0) return null;
    const text = atob(b64);
    for (let i = text.length - 1; i >= 0; i--) {
      if (text[i] !== '{') continue;
      try {
        const obj = JSON.parse(text.slice(i)) as Record<string, unknown>;
        if (
          obj &&
          typeof obj === 'object' &&
          ('fidelity' in obj || 'output' in obj || 'shift_note' in obj)
        ) {
          return {
            fidelity: obj.fidelity !== undefined ? num(obj.fidelity) : undefined,
            output: obj.output !== undefined ? str(obj.output) : undefined,
            shift_note: obj.shift_note !== undefined ? str(obj.shift_note) : undefined,
          };
        }
      } catch {
        /* keep scanning toward the start for a parseable object */
      }
    }
    return null;
  } catch {
    return null;
  }
}

export async function pollUntilDecided(
  client: WalletClient,
  hash: `0x${string}`,
  onUpdate?: (status: string, draft: LeaderDraft | null) => void,
): Promise<{ status: string; draft: LeaderDraft | null }> {
  let draft: LeaderDraft | null = null;
  for (let i = 0; i < 150; i++) {
    const tx = await client
      .getTransaction({ hash } as Parameters<typeof client.getTransaction>[0])
      .catch(() => null);
    const status = statusName(tx ? (tx as { status?: unknown }).status : 'PENDING');
    draft = extractLeaderDraft(tx) ?? draft;
    onUpdate?.(status, draft);
    if (TERMINAL.has(status)) return { status, draft };
    await new Promise((r) => setTimeout(r, 8000));
  }
  return { status: 'TIMEOUT', draft };
}

// ---- friendly error mapping ----------------------------------------------

export function friendlyError(e: unknown): string {
  const msg = String((e as { message?: string })?.message ?? e ?? '');
  if (/LackOfFundForMaxFee|insufficient funds|max fee/i.test(msg))
    return 'Not enough GEN to cover network fees. Claim testnet GEN from the faucet and retry.';
  if (/reject|denied|4001|user rejected/i.test(msg)) return 'You cancelled the request.';
  if (/rate limit|429|too many/i.test(msg))
    return 'The bench is rate limiting requests. Wait a moment and retry.';
  if (/timeout/i.test(msg))
    return 'The request timed out. The transmutation may still seal; check again shortly.';
  if (/not found/i.test(msg))
    return 'Contract not found at this address yet. It may still be propagating.';
  if (/execution reverted|reverted/i.test(msg))
    return 'The bench rejected this action. Check the source and target form, then try again.';
  return msg.slice(0, 200) || 'Something went wrong. Please retry.';
}
