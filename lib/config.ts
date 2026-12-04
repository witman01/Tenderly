import { CELO, CELO_SEPOLIA } from "@altananetwork/sdk";
import { celo, celoSepolia } from "viem/chains";
import type { Address } from "viem";

export const IS_MAINNET = process.env.NEXT_PUBLIC_NETWORK === "mainnet";
export const NETWORK = IS_MAINNET ? CELO : CELO_SEPOLIA;
export const CHAIN = IS_MAINNET ? celo : celoSepolia;
export const CHAIN_NAME = IS_MAINNET ? "Celo" : "Celo Sepolia testnet";
export const RPC_URL = IS_MAINNET ? "https://forno.celo.org" : "https://forno.celo-sepolia.celo-testnet.org";
export const EXPLORER = IS_MAINNET ? "https://celo.blockscout.com" : "https://celo-sepolia.blockscout.com";
export const SELF_REGISTRY: Address = IS_MAINNET
  ? "0xaC3DF9ABf80d0F5c020C06B04Cced27763355944"
  : "0x043DaCac8b0771DD5b444bCC88f2f8BBDBEdd379";
export const TENDLY = (process.env.NEXT_PUBLIC_TENDLY_ADDRESS || undefined) as Address | undefined;

// Attribution codes on every transaction: ours, plus the one the hackathon issues.
export const APP_CODES = ["tendly", ...(process.env.NEXT_PUBLIC_CELO_CODE ? [process.env.NEXT_PUBLIC_CELO_CODE] : [])];

export type Token = { symbol: string; address: Address; decimals: number; aliases: string[] };

// Addresses from docs.celo.org. cNGN has no testnet deployment, so Celo Sepolia uses Mento's NGNm.
export const TOKENS: Token[] = IS_MAINNET
  ? [
      { symbol: "cNGN", address: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f", decimals: 6, aliases: ["naira", "ngn"] },
      { symbol: "USDC", address: "0xcebA9300f2b948710d2653dD7B07f33A8B32118C", decimals: 6, aliases: ["dollars"] },
    ]
  : [
      { symbol: "NGNm", address: "0x3d5ae86F34E2a82771496D140daFAEf3789dF888", decimals: 18, aliases: ["cngn", "naira", "ngn"] },
      { symbol: "KESm", address: "0xC7e4635651E3e3Af82b61d3E23c159438daE3BbF", decimals: 18, aliases: ["ckes", "kes", "shillings"] },
      { symbol: "USDC", address: "0x01C5C0122039549AD1493B8220cABEdD739BC44E", decimals: 6, aliases: ["dollars"] },
      { symbol: "USDm", address: "0xdE9e4C3ce781b4bA68120d6261cbad65ce0aB00b", decimals: 18, aliases: ["cusd"] },
    ];
export const USDC = TOKENS.find((t) => t.symbol === "USDC")!;
export const tokenByAddress = (a: string) => TOKENS.find((t) => t.address.toLowerCase() === a.toLowerCase());

// Relay fees: stablecoin first, native CELO if the wallet holds no USDC.
export const NATIVE: Address = "0x0000000000000000000000000000000000000000";
export const FEE_TOKENS: Address[] = [USDC.address, NATIVE];
