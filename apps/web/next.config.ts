import path from "node:path";
import type { NextConfig } from "next";
import { apiUrl } from "./src/lib/api-url";

const config: NextConfig = {
  turbopack: { root: path.join(import.meta.dirname, "../..") },
  // The browser only ever talks to this site, so the session cookie stays first-party.
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiUrl}/:path*` }];
  },
};

export default config;
