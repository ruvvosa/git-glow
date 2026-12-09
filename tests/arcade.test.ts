import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, it } from "vitest";
import { GitGlowStore } from "../server/store.js";
import {
  decodeProfileSnapshot,
  encodeProfileSnapshot,
} from "../server/auth.js";
import { deck } from "../shared/arcade.js";

it("discards an entire failed settlement and permits the same run to retry", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gitglow-run-"));
  const file = path.join(dir, "db.json");
  try {
    const store = new GitGlowStore(file);
    await store.syncGitHubUser("player", { skipNetwork: true });
    const { runId, seed } = store.startMinigame("player", "CARD_MATCH");
    const cards = deck(seed);
    const inputs = Array.from({ length: 8 }, (_, i) => [
      [0, cards.indexOf(i)],
      [0, cards.lastIndexOf(i)],
    ]).flat();
    const before = structuredClone(store.getUser("player"));
    expect(() =>
      store.submitMinigameResult("player", "CARD_MATCH", runId, [[0, 25]]),
    ).toThrow();
    fs.writeFileSync(file + ".lock", "");
    expect(() =>
      store.submitMinigameResult("player", "CARD_MATCH", runId, inputs),
    ).toThrow();
    expect(store.getUser("player")).toEqual(before);
    fs.unlinkSync(file + ".lock");
    const settled = store.submitMinigameResult(
      "player",
      "CARD_MATCH",
      runId,
      inputs,
    );
    const cold = new GitGlowStore(file);
    expect(
      cold.submitMinigameResult("player", "CARD_MATCH", runId, inputs),
    ).toEqual(settled);
    const profile = settled.user;
    const snapshot = () =>
      decodeProfileSnapshot(encodeProfileSnapshot(profile)!)!;
    expect(snapshot().minigame?.lastPlayedAtMs).toBe(
      profile.minigame!.lastPlayedAtMs,
    );
    delete profile.minigame!.lastPlayedAtMs;
    expect(snapshot().minigame).not.toHaveProperty("lastPlayedAtMs");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
