import path from "path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "~": path.resolve(import.meta.dirname, "./app"),
    },
  },
  test: {
    coverage: {
      provider: "istanbul",
      exclude: ["node_modules", "build"],
      reporter: ["text"], //  You can add more reporters like 'html', 'lcov', etc.
    },
    exclude: ["node_modules", "build"],
  },
});
