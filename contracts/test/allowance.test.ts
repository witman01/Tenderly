import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { network } from "hardhat";
import { createPublicClient, createTestClient, createWalletClient, custom, type Address } from "viem";
import { hardhat } from "viem/chains";

const art = (file: string, name: string) =>
  JSON.parse(readFileSync(new URL(`../artifacts/src/${file}.sol/${name}.json`, import.meta.url), "utf8"));

const DAY = 86400;
const at = (iso: string) => BigInt(Date.parse(iso) / 1000);
// Thursday, well in the future so the test chain can be moved to it.
const START = at("2031-01-30T12:00:00Z");

async function setup() {
  const { provider } = await network.create();
  const transport = custom(provider as never);
  const pub = createPublicClient({ chain: hardhat, transport, pollingInterval: 5 });
  const chain = createTestClient({ chain: hardhat, mode: "hardhat", transport });
  const w = createWalletClient({ chain: hardhat, transport });
  const [parent, child, agent, stranger] = await w.getAddresses();

  const deploy = async (file: string, name: string, args: unknown[] = []) => {
    const { abi, bytecode } = art(file, name);
    const hash = await w.deployContract({ abi, bytecode, args, account: parent });
    const address = (await pub.waitForTransactionReceipt({ hash })).contractAddress as Address;
    const send = async (from: Address, functionName: string, a: unknown[] = []) => {
      const { request } = await pub.simulateContract({ address, abi, functionName, args: a, account: from });
      await pub.waitForTransactionReceipt({ hash: await w.writeContract(request) });
    };
    const read = (functionName: string, a: unknown[] = []) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      pub.readContract({ address, abi, functionName, args: a }) as Promise<any>;
    return { address, send, read };
  };
  const registry = await deploy("Mocks", "MockRegistry");
  const token = await deploy("Mocks", "MockToken");
  const tendly = await deploy("TendlyAllowance", "TendlyAllowance", [registry.address]);
  await token.send(parent, "mint", [parent, 1000n]);
  await token.send(parent, "approve", [tendly.address, 1000n]);
  await registry.send(parent, "set", [agent, parent]);

  const warp = async (t: bigint) => { await chain.setNextBlockTimestamp({ timestamp: t }); await chain.mine({ blocks: 1 }); };
  await warp(START);
  const create = (freq: number, first: bigint, o: { child?: Address; from?: Address; expiry?: bigint; agent?: Address } = {}) =>
    tendly.send(o.from ?? parent, "createRule", [o.child ?? child, token.address, 100n, freq, first, o.expiry ?? first + BigInt(90 * DAY), o.agent ?? agent]);
  const bal = () => token.read("balanceOf", [child]);
  return { parent, child, agent, stranger, registry, token, tendly, warp, create, bal };
}

test("weekly: pays once per period, only the child, and only when due", async () => {
  const c = await setup();
  const first = at("2031-01-31T08:00:00Z");
  await c.create(1, first);
  await assert.rejects(c.tendly.send(c.parent, "pay", [1n]), /NotDue/);
  await c.warp(first);
  await c.tendly.send(c.parent, "pay", [1n]);
  assert.equal(await c.bal(), 100n);
  await assert.rejects(c.tendly.send(c.parent, "pay", [1n]), /NotDue/);
  assert.equal((await c.tendly.read("getRule", [1n])).nextDue, first + BigInt(7 * DAY));
});

test("missed periods are skipped, not paid in bulk", async () => {
  const c = await setup();
  const first = at("2031-01-31T08:00:00Z");
  await c.create(1, first);
  await c.warp(first + BigInt(22 * DAY));
  await c.tendly.send(c.parent, "pay", [1n]);
  await assert.rejects(c.tendly.send(c.parent, "pay", [1n]), /NotDue/);
  assert.equal(await c.bal(), 100n);
  assert.equal((await c.tendly.read("getRule", [1n])).nextDue, first + BigInt(28 * DAY));
});

test("monthly keeps the same day across short months and year end", async () => {
  const c = await setup();
  const first = at("2031-02-28T08:00:00Z");
  await c.create(2, first, { expiry: at("2033-01-01T00:00:00Z") });
  for (const [now, next] of [
    ["2031-02-28T08:00:00Z", "2031-03-28T08:00:00Z"],
    ["2031-03-29T08:00:00Z", "2031-04-28T08:00:00Z"],
    ["2031-12-30T08:00:00Z", "2032-01-28T08:00:00Z"],
    ["2032-02-28T07:00:00Z", "2032-02-28T08:00:00Z"],
    ["2032-02-28T08:00:00Z", "2032-03-28T08:00:00Z"],
  ]) {
    await c.warp(at(now));
    await c.tendly.send(c.parent, "pay", [1n]);
    assert.equal((await c.tendly.read("getRule", [1n])).nextDue, at(next));
  }
  await assert.rejects(c.create(2, at("2032-03-31T08:00:00Z")), /BadRule/);
});

test("strangers cannot pay or cancel; cancel and expiry stop payments", async () => {
  const c = await setup();
  const first = START + 100n;
  await c.create(0, first, { expiry: first + BigInt(2 * DAY) });
  await c.create(0, first);
  await c.warp(first);
  await assert.rejects(c.tendly.send(c.stranger, "pay", [1n]), /NotParent/);
  await assert.rejects(c.tendly.send(c.stranger, "cancelRule", [1n]), /NotParent/);
  await c.tendly.send(c.parent, "cancelRule", [2n]);
  await assert.rejects(c.tendly.send(c.parent, "pay", [2n]), /Inactive/);
  await c.warp(first + BigInt(2 * DAY));
  await assert.rejects(c.tendly.send(c.parent, "pay", [1n]), /Expired/);
  assert.equal(await c.bal(), 0n);
});

test("Self proof is required to create, and again at every payment", async () => {
  const c = await setup();
  const first = START + 100n;
  await assert.rejects(c.create(0, first, { agent: c.stranger }), /AgentNotVerified/);
  await assert.rejects(c.create(0, first, { from: c.stranger }), /AgentNotVerified/); // someone else's agent
  await c.create(0, first);
  await c.warp(first);
  await c.registry.send(c.parent, "expire", [c.agent]);
  await assert.rejects(c.tendly.send(c.parent, "pay", [1n]), /AgentNotVerified/);
});

test("a rule without a Self proof still pays, and the registry is never consulted", async () => {
  const c = await setup();
  const first = START + 100n;
  await c.registry.send(c.parent, "expire", [c.agent]); // even with no live proof anywhere
  await c.create(0, first, { agent: "0x0000000000000000000000000000000000000000" });
  await c.warp(first);
  await c.tendly.send(c.parent, "pay", [1n]);
  assert.equal(await c.bal(), 100n);
  await assert.rejects(c.tendly.send(c.parent, "pay", [1n]), /NotDue/);
});

test("rejects malformed rules", async () => {
  const c = await setup();
  await assert.rejects(c.create(0, START + 100n, { child: c.parent }), /BadRule/);
  await assert.rejects(c.create(0, START - 100n), /BadRule/);
  await assert.rejects(c.create(0, START + 100n, { expiry: START + 100n }), /BadRule/);
});
