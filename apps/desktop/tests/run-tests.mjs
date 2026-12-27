import { build } from "esbuild";
import { mkdir } from "node:fs/promises";
import { spawnSync } from "node:child_process";

await mkdir(".test-output", { recursive: true });
await build({
  entryPoints: [
    "tests/manager.test.ts",
    "tests/membership.test.ts",
    "tests/rank-order.test.ts",
    "tests/bot-sync.test.ts",
  ],
  outdir: ".test-output",
  bundle: true,
  platform: "node",
  format: "cjs",
  outExtension: { ".js": ".cjs" },
  tsconfig: "tsconfig.json",
  banner: {
    js: "globalThis.window = { localStorage: { getItem: () => null }, addEventListener() {}, removeEventListener() {} };",
  },
  plugins: [
    {
      name: "isolate-desktop-services",
      setup(build) {
        build.onResolve({ filter: /^(@tauri-apps\/|@\/metrics$|@\/utils\/crypto$)/ }, args => ({
          path: args.path,
          namespace: "desktop-mock",
        }));
        build.onLoad({ filter: /.*/, namespace: "desktop-mock" }, () => ({
          contents: `
      export const emit = async () => {};
      export const invoke = async () => {};
      export const getVersion = async () => "test";
      export const type = async () => "windows";
      export const hash = async value => value;
      export const fetch = async () => { throw new Error("Network must not be used by these tests"); };
      export const track = () => {};
      export const trackEvent = () => {};
      export const Metric = {};
      export default class WebSocket { static connect() { throw new Error("No real Discord connection in tests"); } }
    `,
          loader: "js",
        }));
      },
    },
  ],
});
const result = spawnSync(
  process.execPath,
  [
    "--test",
    ".test-output/manager.test.cjs",
    ".test-output/membership.test.cjs",
    ".test-output/rank-order.test.cjs",
    ".test-output/bot-sync.test.cjs",
  ],
  { stdio: "inherit" }
);
process.exitCode = result.status ?? 1;
