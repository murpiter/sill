import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";

const CSP = "default-src 'self'; img-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'";

// Dev needs Vite's inline refresh preamble, so the policy is added to the built page only.
const csp: Plugin = {
  name: "sill-csp",
  apply: "build",
  transformIndexHtml: () => [{ tag: "meta", attrs: { "http-equiv": "Content-Security-Policy", content: CSP }, injectTo: "head-prepend" }],
};

export default defineConfig({
  plugins: [react(), csp],
  build: { assetsInlineLimit: 0 },
  test: { environment: "jsdom", setupFiles: ["src/test-setup.ts"] },
});
