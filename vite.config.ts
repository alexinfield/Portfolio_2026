import vinext from "vinext";
import { defineConfig } from "vite";

const localBindingConfig = {
  main: "./worker/index.ts",
  compatibility_flags: ["nodejs_compat"],
};

export default defineConfig(async () => {
  process.env.WRANGLER_WRITE_LOGS ??= "false";
  process.env.WRANGLER_LOG_PATH ??= ".wrangler/logs";
  process.env.MINIFLARE_REGISTRY_PATH ??= ".wrangler/registry";

  // Wrangler snapshots its log path while the Cloudflare plugin is imported.
  const { cloudflare } = await import("@cloudflare/vite-plugin");

  return {
    // The five text pages are native. PORTFOLIO_NATIVE=false builds the old slide pages again.
    define: { "process.env.PORTFOLIO_NATIVE": JSON.stringify(process.env.PORTFOLIO_NATIVE ?? "true") },
    cacheDir: ".vite-cache",
    build: { copyPublicDir: process.env.PORTFOLIO_DRAFT_LINK_MEDIA !== "true" },
    plugins: [
      vinext(),
      cloudflare({
        viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
        config: localBindingConfig,
      }),
    ],
  };
});
