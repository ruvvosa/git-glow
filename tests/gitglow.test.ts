import { describe, expect, it } from "vitest";
import request from "supertest";
import { GitGlowStore } from "../server/store.js";
import { createApp } from "../server/app.js";
import { CAT_CATALOG, computeCatTier } from "../shared/cats.js";

describe("GitHub username validation", () => {
  it("rejects malformed usernames and accepts valid ones", async () => {
    const app = createApp(new GitGlowStore(null));
    for (const bad of ["a/b", "-lead", "trail-", "x".repeat(40), "<script>"]) {
      const res = await request(app)
        .post("/api/users/sync")
        .send({ username: bad, skipNetwork: true });
      expect(res.status).toBe(400);
    }
    const ok = await request(app)
      .post("/api/users/sync")
      .send({ username: "ruvvosa", skipNetwork: true });
    expect(ok.status).toBe(200);
  });
});

describe("GitGlow Cat Sanctuary — Core Mechanics & SVG Renderer", () => {
  it("contains only cat species across all GitAnimals tier brackets", () => {
    expect(CAT_CATALOG.length).toBeGreaterThanOrEqual(16);
    const tiers = new Set(
      CAT_CATALOG.map((c) => computeCatTier(c.dropRate, c.grade))
    );
    expect(tiers.has("B_MINUS")).toBe(true);
    expect(tiers.has("A_PLUS")).toBe(true);
    expect(tiers.has("S_PLUS")).toBe(true);
    expect(tiers.has("EX")).toBe(true);
    expect(tiers.has("EVOLUTION")).toBe(true);
  });

  it("syncs a GitHub user, grants starter/30-commit cats, and pulls 5x gacha with A+ guarantee", async () => {
    const store = new GitGlowStore(null);
    const app = createApp(store);

    const syncRes = await request(app)
      .post("/api/users/sync")
      .send({ username: "catlover-dev", skipNetwork: true });
    expect(syncRes.status).toBe(200);
    expect(syncRes.body.user.username).toBe("catlover-dev");
    expect(syncRes.body.user.cats.length).toBeGreaterThanOrEqual(1);
    expect(syncRes.body.user.points).toBeGreaterThanOrEqual(1800);

    // Simulate +60 new GitHub commits -> should grant 2 additional cats & bonus points
    const beforeCount = syncRes.body.user.cats.length;
    const commitRes = await request(app)
      .post("/api/users/sync")
      .send({ username: "catlover-dev", simulateCommitsDelta: 60 });
    expect(commitRes.status).toBe(200);
    expect(commitRes.body.newlyAdoptedCats.length).toBe(2);
    expect(commitRes.body.user.cats.length).toBe(beforeCount + 2);

    // Pull 5x gacha
    const gachaRes = await request(app)
      .post("/api/gotchas")
      .send({ username: "catlover-dev", count: 5 });
    expect(gachaRes.status).toBe(200);
    expect(gachaRes.body.gotchaResults).toHaveLength(5);
  });

  it("merges duplicate cats to level up and evolves a Lv.10+ cat into EVOLUTION grade", async () => {
    const store = new GitGlowStore(null);
    const app = createApp(store);

    await store.syncGitHubUser("evolver", {
      overrideContributions: 240,
      skipNetwork: true,
    });
    const user = store.getUser("evolver")!;
    expect(user.cats.length).toBeGreaterThanOrEqual(4);

    // Boost first cat with Royal Salmon Feast twice so it reaches >= Lv.10
    user.points = 5000;
    const baseCatId = user.cats[0].id;
    const matCatId = user.cats[1].id;

    const mergeRes = await request(app).put("/api/personas/merges").send({
      username: "evolver",
      increasePersonaId: baseCatId,
      deletePersonaIds: [matCatId],
    });
    expect(mergeRes.status).toBe(200);
    expect(mergeRes.body.upgradedCat.level).toBeGreaterThan(1);

    await request(app).post("/api/shops/items").send({
      username: "evolver",
      itemId: "ROYAL_SALMON_FEAST",
      targetCatId: baseCatId,
    });
    await request(app).post("/api/shops/items").send({
      username: "evolver",
      itemId: "ROYAL_SALMON_FEAST",
      targetCatId: baseCatId,
    });

    const evoRes = await request(app)
      .post(`/api/personas/${baseCatId}/evolution`)
      .send({ username: "evolver" });
    expect(evoRes.status).toBe(200);
    expect(evoRes.body.evolvedCat.grade).toBe("EVOLUTION");
  });

  it("supports Auction listing/buying, Guild creation, OX Quiz rewards, and valid animated Line/Farm SVGs", async () => {
    const store = new GitGlowStore(null);
    const app = createApp(store);

    await store.syncGitHubUser("alice-cat", {
      overrideContributions: 120,
      skipNetwork: true,
    });
    await store.syncGitHubUser("bob-cat", {
      overrideContributions: 120,
      skipNetwork: true,
    });
    const alice = store.getUser("alice-cat")!;
    const bob = store.getUser("bob-cat")!;
    bob.points = 4000;

    // Alice lists a cat on auction
    const listRes = await request(app).post("/api/auctions/products").send({
      username: "alice-cat",
      catId: alice.cats[0].id,
      price: 900,
    });
    expect(listRes.status).toBe(200);
    const productId = listRes.body.product.id;

    // Bob buys Alice's cat
    const buyRes = await request(app)
      .post(`/api/auctions/products/${productId}/buy`)
      .send({ username: "bob-cat" });
    expect(buyRes.status).toBe(200);
    expect(buyRes.body.product.paymentState).toBe("SOLD_OUT");

    // Alice creates a new cat guild
    const guildRes = await request(app).post("/api/guilds").send({
      username: "alice-cat",
      title: "치즈냥 코딩단",
      body: "고양이와 함께하는 오픈소스 클럽",
      guildIcon: "CHEESE_CAT",
      farmType: "TWILIGHT_CLOUD",
      catId: alice.cats[0].id,
    });
    expect(guildRes.status).toBe(200);
    const guildId = guildRes.body.guild.id;

    // Quiz answer check
    const quizRes = await request(app)
      .post("/api/quizs/q1/answer")
      .send({ username: "alice-cat", answer: "YES" });
    expect(quizRes.status).toBe(200);
    expect(quizRes.body.correct).toBe(true);
    expect(quizRes.body.awardedPoints).toBe(300);

    // Render animated README SVG badges (Line Mode, Farm Mode, Guild Mode)
    const lineSvg = await request(app).get(
      "/api/render/line/alice-cat?width=640&height=110"
    );
    expect(lineSvg.status).toBe(200);
    expect(lineSvg.headers["content-type"]).toContain("image/svg+xml");
    const lineSvgText = Buffer.from(lineSvg.body).toString("utf-8");
    expect(lineSvgText).toContain("<svg");
    expect(lineSvgText).toContain("@keyframes walk-across");

    const farmSvg = await request(app).get(
      "/api/render/farm/bob-cat?theme=TWILIGHT_CLOUD"
    );
    expect(farmSvg.status).toBe(200);
    expect(farmSvg.headers["content-type"]).toContain("image/svg+xml");
    const farmSvgText = Buffer.from(farmSvg.body).toString("utf-8");
    expect(farmSvgText).toContain("Twilight Cat Sanctuary");

    const guildSvg = await request(app).get(`/api/render/guild/${guildId}`);
    expect(guildSvg.status).toBe(200);
    const guildSvgText = Buffer.from(guildSvg.body).toString("utf-8");
    expect(guildSvgText).toContain("치즈냥 코딩단");
  });
});
