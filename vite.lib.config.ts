import { defineConfig } from "vite";

export default defineConfig({
  // The library build must not copy the demo's public/ assets (favicons,
  // manifest) into the package output.
  publicDir: false,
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
