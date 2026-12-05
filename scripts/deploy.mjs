// Deploys TendlyAllowance, wired to the real Self registry, and saves its address.
// Testnet: npm run deploy:contract (saves to .env.local). Mainnet: npm run deploy:mainnet (saves to .env.mainnet).
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, formatEther, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { CHAIN, EXPLORER, IS_MAINNET, RPC_URL, SELF_REGISTRY } from "../lib/config.ts";

const OUT = process.argv[2] || ".env.local";
const { abi, bytecode } = JSON.parse(readFileSync("contracts/artifacts/src/TendlyAllowance.sol/TendlyAllowance.json", "utf8"));
const account = privateKeyToAccount(process.env.DEPLOYER_PRIVATE_KEY);
const pub = createPublicClient({ chain: CHAIN, transport: http(RPC_URL) });
const wallet = createWalletClient({ account, chain: CHAIN, transport: http(RPC_URL) });

const balance = await pub.getBalance({ address: account.address });
console.log(`${CHAIN.name} · deployer ${account.address} · ${formatEther(balance)} CELO`);
if (balance === 0n) {
  console.error(IS_MAINNET
    ? `No CELO on mainnet. Send about 1 CELO to ${account.address} and run this again.`
    : "No CELO. Get some at https://faucet.celo.org/celo-sepolia and run this again.");
  process.exit(1);
}
const hash = await wallet.deployContract({ abi, bytecode, args: [SELF_REGISTRY] });
const { contractAddress, status } = await pub.waitForTransactionReceipt({ hash });
if (status !== "success") throw new Error(`Deploy reverted: ${hash}`);

const env = readFileSync(OUT, "utf8");
const line = `NEXT_PUBLIC_TENDLY_ADDRESS=${contractAddress}`;
writeFileSync(OUT, /^NEXT_PUBLIC_TENDLY_ADDRESS=/m.test(env)
  ? env.replace(/^NEXT_PUBLIC_TENDLY_ADDRESS=.*$/m, line)
  : `${env.trimEnd()}\n${line}\n`);
console.log(`Deployed: ${EXPLORER}/address/${contractAddress}`);
console.log(`Saved to ${OUT}. Restart the website and the agent.`);
