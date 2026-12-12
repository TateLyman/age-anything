import { defineConfig } from "tsdown";

export default defineConfig({
  entry: { cli: "src/cli.ts", index: "src/index.ts", "sim/index": "src/sim/index.ts" },
  format: "esm",
  platform: "node",
  target: "node22",
  dts: true,
  clean: true,
  fixedExtension: false,
  // Runtime dependencies stay external (installed by npm).
  external: ["playwright-core", "fast-png", "gifenc", "mediabunny", /^@modelcontextprotocol\//, "zod"],
});
