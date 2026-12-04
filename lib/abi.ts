import { parseAbi } from "viem";

export const FREQ = { daily: 0, weekly: 1, monthly: 2 } as const;
export const FREQ_NAMES = ["daily", "weekly", "monthly"] as const;

export const tendlyAbi = parseAbi([
  "struct Rule { address parent; uint64 nextDue; address child; uint64 expiry; address token; uint8 frequency; uint8 monthDay; bool active; address agent; uint256 amount; }",
  "function getRule(uint256 id) view returns (Rule)",
  "function ruleCount() view returns (uint256)",
  "function registry() view returns (address)",
  "function createRule(address child, address token, uint256 amount, uint8 frequency, uint64 firstDue, uint64 expiry, address agent) returns (uint256)",
  "function pay(uint256 id)",
  "function cancelRule(uint256 id)",
  "event RuleCreated(uint256 indexed id, address indexed parent, address indexed child, address token, uint256 amount, uint8 frequency, uint64 firstDue, uint64 expiry, address agent)",
  "event AllowancePaid(uint256 indexed id, address indexed parent, address indexed child, address token, uint256 amount, uint64 nextDue)",
  "error BadRule()", "error NotParent()", "error Inactive()", "error NotDue(uint64 nextDue)",
  "error Expired()", "error AgentNotVerified()", "error TransferFailed()",
]);

export const registryAbi = parseAbi([
  "function getAgentId(bytes32) view returns (uint256)",
  "function isVerifiedAgent(bytes32) view returns (bool)",
  "function isProofFresh(uint256) view returns (bool)",
  "function ownerOf(uint256) view returns (address)",
]);
