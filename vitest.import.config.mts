import { fileURLToPath } from "node:url";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

/** `npm run content:import` — imports a reviewed test.json as a DRAFT (src/test/import/content-import.run.ts). */
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "server-only": fileURLToPath(new URL("./src/test/server-only-stub.ts", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/test/import/*.run.ts"],
    env: loadEnv("test", process.cwd(), ""),
    // A remote import sends hundreds of statements; a timeout must never cut a real import short.
    testTimeout: 30 * 60_000,
    disableConsoleIntercept: true,
  },
});
