import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import viteReact from "@vitejs/plugin-react";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";

// Plain Vite config (previously wrapped by @lovable.dev/vite-tanstack-config).
// This replicates what that wrapper did for a normal, self-hosted setup:
//   - Tailwind v4 + tsconfig path aliases
//   - TanStack Start (SSR framework) + TanStack Router codegen
//   - React plugin
//   - Nitro build target (build-only) — defaults to a Node server; change
//     `preset` below if you deploy to Cloudflare/Vercel/etc.
//   - "@" -> src alias, React dedupe, dev server on port 8080
// Left out on purpose: Lovable's sandbox-only dev tooling (asset proxy, HMR
// bridge, component tagger, error-reporting patches) — none of that does
// anything outside Lovable's own hosted editor.
export default defineConfig(async ({ command, mode }) => {
  const plugins = [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
      server: { entry: "server" },
      importProtection: {
        behavior: "error",
        client: {
          files: ["**/server/**"],
          specifiers: ["server-only"],
        },
      },
    }),
    viteReact(),
  ];

  if (command === "build") {
    const { nitro } = await import("nitro/vite");
    plugins.push(
      nitro({
        // Change this preset if you deploy elsewhere, e.g. "vercel", "netlify", "cloudflare-module".
        preset: "node-server",
      }),
    );
  }

  if (mode === "development") {
    const { devtools } = await import("@tanstack/devtools-vite");
    plugins.push(
      devtools({
        logging: false,
        eventBusConfig: { enabled: false },
        enhancedLogs: { enabled: false },
        consolePiping: { enabled: false },
        removeDevtoolsOnBuild: false,
        injectSource: { enabled: true },
      }),
    );
  }

  // Expose VITE_* env vars to import.meta.env (Vite already does this from
  // .env files automatically; this also covers ones injected at build time
  // via the shell/CI environment).
  const define: Record<string, string> = {};
  for (const [key, value] of Object.entries(loadEnv(mode, process.cwd(), "VITE_"))) {
    define[`import.meta.env.${key}`] = JSON.stringify(value);
  }

  return {
    define,
    css: { transformer: "lightningcss" },
    resolve: {
      alias: { "@": `${process.cwd()}/src` },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    optimizeDeps: {
      include: ["react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime"],
      ignoreOutdatedRequests: true,
    },
    server: { host: "::", port: 8080 },
    plugins,
  };
});
