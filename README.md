# Tendly

An always-on agent that pays a child's allowance from one plain sentence: "Send 15,000 cNGN every Friday to Ada."
The parent keeps the wallet. The limits live onchain, so the agent can't change them.

## How it works

1. **Wallet.** The parent creates an Altana passkey wallet. No seed phrase, and Tendly never holds its key.
2. **Age.** The parent confirms they are 18+. Optionally they add a Self badge: one scan creates a Self Agent ID that proves a unique adult (not parenthood). A typed age proves nothing; a Self badge does.
3. **Instruct.** A deterministic parser reads the sentence and repeats it back. If anything is unclear, it asks.
4. **Approve.** The first passkey prompt writes the rule to `TendlyAllowance`. The second gives the agent an Altana session key.
5. **Pay.** The agent checks every 30 seconds and calls `pay(id)` when a payment is due.
6. **Stop.** One transaction cancels the rule and takes back the token approval. A second removes the agent's key.

## Why there is a contract

An Altana session key can be limited to a contract and a function, but not to a transfer's recipient.
A key allowed to call `transfer` could therefore pay anyone, up to its cap.

| Limit | Enforced by |
| --- | --- |
| Agent may only call `pay(uint256)` | Altana session permissions |
| Child, token, amount and schedule are fixed | `TendlyAllowance` |
| One payment per period; missed periods are skipped | `TendlyAllowance` |
| If the rule has a Self badge: the parent's proof is valid, checked at creation and every payment | `TendlyAllowance` and the Self registry |
| Network fees: at most 1 USDC and 1 CELO a day (plus the payment itself if it is in USDC) | Altana spend caps |
| End date | Both |

`TendlyAllowance` has no owner and never holds funds.

## Run it

Needs Node 24.

```bash
npm install
npm --prefix contracts install
npm run setup            # creates .env.local with new test keys
npm run test:contract    # contract tests on a local chain
npm run deploy:contract  # needs test CELO in the deployer address it prints
npm run dev              # http://localhost:3333
npm run agent            # in a second terminal: the always-on agent
```

Set `NEXT_PUBLIC_CELO_CODE` in `.env.local` to the attribution code the hackathon gives you. Every Altana transaction is tagged with it.

Testnet notes:

- Test money: https://faucet.celo.org/celo-sepolia
- The Self badge on testnet accepts mock passports only: Self app → Settings → Manage ID documents → Generate Mock Document.
- cNGN has no testnet deployment, so "cNGN" and "naira" mean Mento's NGNm on Celo Sepolia.

## Hosting

- **Website and API:** Vercel. Set `NEXT_PUBLIC_TENDLY_ADDRESS`, `AGENT_KEY_SECRET` and `CRON_SECRET`.
- **Database:** Turso (hosted SQLite), via `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`. Without them the app uses the local file `data/tendly.db`.
- **Agent:** `/api/cron` runs one pass over every active allowance. The GitHub Actions workflow in `.github/workflows/agent.yml` calls it every 5 minutes. It needs the repository secrets `APP_URL` and `CRON_SECRET`. Locally, `npm run agent` runs the same pass every 30 seconds.

## Current limits

- Payments use Mento's NGNm on testnet; there is no currency swap (FX) yet.
- Session keys in the agent's database are encrypted with AES-256-GCM.
- The contract has not been audited.
