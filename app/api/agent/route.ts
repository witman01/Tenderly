import { randomBytes } from "node:crypto";
import { requestRegistration } from "@selfxyz/agent-sdk";
import { isAddress, pad, zeroAddress } from "viem";
import type { Address } from "viem";
import { registryAbi } from "@/lib/abi.ts";
import { IS_MAINNET, SELF_REGISTRY } from "@/lib/config.ts";
import { publicClient } from "@/lib/server/agent.ts";
import { all, run } from "@/lib/server/db.ts";
import type { AgentRow } from "@/lib/server/db.ts";
import { bearerAgent, fail } from "@/lib/server/http.ts";

/** The chain is the only source of truth: these are the same checks the contract makes. */
async function isVerified(agent: string, parent: string) {
  if (agent === zeroAddress) return false;
  const read = { address: SELF_REGISTRY, abi: registryAbi } as const;
  const key = pad(agent as Address);
  if (!(await publicClient.readContract({ ...read, functionName: "isVerifiedAgent", args: [key] }))) return false;
  const id = await publicClient.readContract({ ...read, functionName: "getAgentId", args: [key] });
  const [fresh, owner] = await Promise.all([
    publicClient.readContract({ ...read, functionName: "isProofFresh", args: [id] }),
    publicClient.readContract({ ...read, functionName: "ownerOf", args: [id] }),
  ]);
  return fresh && owner.toLowerCase() === parent.toLowerCase();
}

async function add(parent: string, address: string) {
  const id = randomBytes(24).toString("hex");
  await run("INSERT INTO agents (id, parent, address) VALUES (?, ?, ?)", id, parent, address);
  return { id, address };
}

/** Starts a Self Agent ID registration, or reuses the one this wallet already has. */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parent = String(body.parent).toLowerCase();
    if (!isAddress(parent)) return fail("Invalid wallet address", 400);
    // Age confirmed without Self: an API identity only. Its rules carry no Self proof.
    if (body.self === false) return Response.json({ ...(await add(parent, zeroAddress)), verified: false });

    const known = await all<Pick<AgentRow, "address">>(
      "SELECT address FROM agents WHERE parent = ? AND address != ? GROUP BY address ORDER BY MAX(rowid) DESC LIMIT 5", parent, zeroAddress);
    for (const { address } of known)
      if (await isVerified(address, parent)) return Response.json({ ...(await add(parent, address)), verified: true });

    const s = await requestRegistration({
      mode: "smartwallet",
      network: IS_MAINNET ? "mainnet" : "testnet",
      humanAddress: parent,
      disclosures: { minimumAge: 18 },
    });
    return Response.json({ ...(await add(parent, s.agentAddress)), verified: false, scanUrl: s.scanUrl, deepLink: s.deepLink });
  } catch (e) {
    return fail(e);
  }
}

export async function GET(req: Request) {
  try {
    const agent = await bearerAgent(req);
    if (!agent) return fail("Unknown agent", 401);
    return Response.json({ verified: await isVerified(agent.address, agent.parent) });
  } catch (e) {
    return fail(e);
  }
}
