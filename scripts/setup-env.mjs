// Creates .env.local with fresh TESTNET-ONLY secrets. Never overwrites an existing file.
import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";

if (existsSync(".env.local")) {
  console.log(".env.local already exists, leaving it alone.");
} else {
  const pk = generatePrivateKey();
  writeFileSync(".env.local", [
    "# Testnet-only. Do not send real money to this key.",
    `DEPLOYER_PRIVATE_KEY=${pk}`,
    "# Encrypts agent keys at rest",
    `AGENT_KEY_SECRET=${randomBytes(32).toString("hex")}`,
    "# Filled in by: npm run deploy:contract",
    "NEXT_PUBLIC_TENDLY_ADDRESS=",
    "# celo_... code from your hackathon registration",
    "NEXT_PUBLIC_CELO_CODE=",
    "",
  ].join("\n"));
  console.log("Created .env.local. Fund this address with test CELO:", privateKeyToAccount(pk).address);
}
