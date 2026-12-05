import os from "node:os";
import path from "node:path";
import { GitGlowStore } from "../server/store.js";
import { createApp } from "../server/app.js";

const dbPath = path.join(os.tmpdir(), "gitcat-db.json");
const store = new GitGlowStore(dbPath);
const app = createApp(store, "__vercel_static_dist__");

export default app;
