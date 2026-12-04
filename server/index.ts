import path from "node:path";
import fs from "node:fs";
import { createServer as createViteServer } from "vite";
import { GitGlowStore } from "./store.js";
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.argv.includes("--prod") || process.env.NODE_ENV === "production";

async function start() {
  const dbPath = path.resolve(process.cwd(), "data", "db.json");
  const distDir = path.resolve(process.cwd(), "dist");
  const store = new GitGlowStore(dbPath);

  if (isProd && fs.existsSync(path.join(distDir, "index.html"))) {
    const app = createApp(store, distDir);
    app.listen(PORT, () => {
      console.log(`🐾 GitGlow server running at http://localhost:${PORT}`);
    });
    return;
  }

  // Unified single-port dev server: Express API/SVG + Vite HMR on http://localhost:3000
  const app = createApp(store, "__non_existent_dist__");
  const vite = await createViteServer({
    server: { middlewareMode: true },
    appType: "spa",
  });
  app.use(vite.middlewares);

  app.listen(PORT, () => {
    console.log(`🐾 GitGlow unified dev server running at http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start GitGlow server:", err);
  process.exit(1);
});
