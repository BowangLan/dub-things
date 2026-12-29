import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // Existing deployments can keep their publishable key during the migration.
  process.env.VITE_CLERK_PUBLISHABLE_KEY ??=
    env.VITE_CLERK_PUBLISHABLE_KEY ?? env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  return {
    server: {
      port: 3000,
      allowedHosts: env.DUB_DEV_HOST ? [env.DUB_DEV_HOST] : [],
    },
    resolve: { tsconfigPaths: true },
    plugins: [tanstackStart({ srcDirectory: "app" }), react(), nitro()],
  };
});
