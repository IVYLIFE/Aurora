import { defineConfig } from "vite";

export default defineConfig({
  build: {
    target: "es2020",
    outDir: "dist-lib",
    emptyOutDir: false,
    lib: {
      entry: "src/core/index.ts",
      formats: ["es"],
      fileName: () => "index.js",
    },
  },
});
