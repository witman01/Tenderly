import { defineConfig } from "hardhat/config";

export default defineConfig({
  paths: { sources: "./src" },
  solidity: { version: "0.8.28", settings: { optimizer: { enabled: true, runs: 500 }, evmVersion: "cancun" } },
});
