import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // The default worker pools crash on Node 26 / Windows in this setup
    // ("Cannot read properties of undefined (reading 'config')"). vmThreads works.
    pool: "vmThreads",
  },
});
