import { AGENT_ID, AGENT_REGISTRY, AGENT_WALLET, CHAIN, SITE_URL, TENDLY } from "@/lib/config";

// Tendly's ERC-8004 registration file: the agentURI its Identity Registry entry points to.
export const dynamic = "force-static";

export function GET() {
  const caip = (a: string) => `eip155:${CHAIN.id}:${a}`;
  return Response.json({
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: "Tendly",
    description:
      "Always-on agent that pays a child's recurring allowance in cNGN on Celo, set up from one plain sentence. " +
      "It acts from the parent's non-custodial Altana smart wallet under a session key that can only call pay() on the " +
      "TendlyAllowance contract: the child, amount, schedule and end date are fixed onchain, and the parent revokes it in one transaction.",
    image: `${SITE_URL}/logo.svg`,
    services: [
      { name: "web", endpoint: SITE_URL },
      ...(AGENT_WALLET ? [{ name: "wallet", endpoint: caip(AGENT_WALLET) }] : []),
      ...(TENDLY ? [{ name: "contract", endpoint: caip(TENDLY) }] : []),
    ],
    x402Support: false,
    active: true,
    supportedTrust: ["reputation"],
    registrations: AGENT_ID ? [{ agentId: Number(AGENT_ID), agentRegistry: caip(AGENT_REGISTRY) }] : [],
  });
}
