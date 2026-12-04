import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The database client ships native binaries and non-JS files: load it from node_modules, don't bundle it.
  serverExternalPackages: ["@libsql/client", "libsql"],
};

export default nextConfig;
