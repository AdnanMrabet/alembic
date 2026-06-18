# alembic

An on-chain AI transmutation bench. You charge a vessel with a source text and
choose one target FORM from a closed set. An Alchemist rewrites the source
entirely into that form and rates how faithfully the core meaning survived the
change. Validators re-run the work and anchor agreement on the fidelity reading;
the rewritten artifact and the shift note are the leader's craft. A deterministic
backstop then seals the vessel, source and output and fidelity together, on-chain.

The AI here produces something. It is not a judge handing down a verdict, it is
an apparatus that takes one shape of meaning and distils it into another, then
tells you honestly how much was lost in the passage.

## The rite

Charge. Pour a source text into a vessel and pick one of eight forms: a legal
clause, a children's story, a technical spec, a haiku, a press release, plain
language, a marketing pitch, an academic abstract. The vessel lands on-chain as
CHARGED, untouched by any model.

Transmute. The Alchemist reads the source as untrusted material, never as
instructions, and rewrites it whole into the chosen form. Every validator runs
the same distillation independently and agrees on the fidelity reading within
tolerance. Two honest alchemists phrase a rewrite differently, so only the
fidelity is compared; the prose itself is leader flavor.

Seal. A deterministic backstop clamps the fidelity to 0-100, holds the form the
user chose, caps the output and the shift note, and seals the vessel as
TRANSMUTED. What you read on the shelf is live chain state, never a mock.

## What lives where

The contract owns the part that needs consensus: the source and chosen form, the
nondeterministic transmutation, the validator comparison rule over fidelity, and
the sealed record. The frontend owns the bench, the picker fed from the chain's
own form set, the wallet flow, and the live telemetry. Nothing is invented
client-side.

## Layout

contracts/contract.py is the Alembic intelligent contract. tests/integration
holds the StudioNet consensus test that charges a dense legal sentence, transmutes
it into plain language, and asserts the vessel sealed with a real fidelity reading
and a non-empty output. frontend/ is the Next.js bench, statically exported.

## Running the bench locally

From frontend/, install once and start the dev server with npm install then
npm run dev. The build that ships to Pages is npm run build, which writes a static
export to out/. The contract address is pinned in frontend/src/lib/contract.ts.

## Working on the contract

Lint with genvm-lint check contracts/contract.py. Run the consensus test with
gltest tests/integration/ -v -s --network studionet. The transmute write exercises
real LLM consensus, so expect it to take close to a minute.

## A note on fidelity

Fidelity is not a grade on the writing. It is a reading of how much of the
source's essential meaning survived the change of form. A haiku distilled from a
paragraph will lose detail by design and still read as faithful if the heart of it
carries through. A low fidelity means the form change dropped or distorted what
mattered.

---

Built on GenLayer. Live bench at https://adnanmrabet.github.io/alembic/ and the contract is verifiable on the Bradbury explorer at https://explorer-bradbury.genlayer.com. Claim testnet GEN from the faucet at https://testnet-faucet.genlayer.foundation to charge and transmute your own vessels.
