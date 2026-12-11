import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "local-integration-manifest",
      generateBundle(_options, bundle) {
        const chunks = Object.values(bundle)
          // Pedaço só de CSS (folha usada por várias telas) vira JS vazio que o Vite apaga depois: não entra na lista
          .filter((entry): entry is Extract<typeof entry, { type: "chunk" }> => {
            if (entry.type !== "chunk") return false;
            const ids = Object.keys(entry.modules);
            return entry.isEntry || !ids.length || !ids.every((id) => /\.css(\?|$)/.test(id));
          })
          .map((entry) => ({
            file: entry.fileName,
            modules: Object.keys(entry.modules)
              .filter(
                (id) => id.includes("/src/") && !id.includes("/node_modules/"),
              )
              .map((id) =>
                path.relative(process.cwd(), id).split(path.sep).join("/"),
              ),
          }));
        this.emitFile({
          type: "asset",
          fileName: "local-integration.json",
          source: JSON.stringify(
            { framework: "React", remoteFrontends: false, chunks },
            null,
            2,
          ),
        });
      },
    },
  ],
  base: "./",
  html: process.env.WORKSPACE_CSP_NONCE
    ? { cspNonce: process.env.WORKSPACE_CSP_NONCE }
    : undefined,
  server: { host: "127.0.0.1", port: 5178, strictPort: true },
  build: { sourcemap: false },
});
