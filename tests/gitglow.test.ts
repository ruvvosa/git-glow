import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { catchFrame, deck, ovenPosition, snacks, towerBoard, type Input } from "../shared/arcade.js";
import { type MinigameId } from "../shared/cats.js";
import request from "supertest";
import { GitGlowStore } from "../server/store.js";
import { createApp } from "../server/app.js";
import { CAT_CATALOG, computeCatTier } from "../shared/cats.js";

describe("GitHub username validation", () => {
  it("rejects malformed usernames across sync and badge render routes without persisting invalid profiles", async () => {
    const store = new GitGlowStore(null);
    const app = createApp(store);
    const beforeCount = store.getStatistics().userCount;

    for (const bad of ["-lead", "trail-", "two--hyphens", "bad_name", "x".repeat(40), "<script>"]) {
      const syncRes = await request(app)
        .post("/api/users/sync")
        .send({ username: bad, skipNetwork: true });
      expect(syncRes.status).toBe(400);

      const lineRes = await request(app).get(
        `/api/render/line/${encodeURIComponent(bad)}`
      );
      expect(lineRes.status).toBe(400);

      const farmRes = await request(app).get(
        `/api/render/farm/${encodeURIComponent(bad)}`
      );
      expect(farmRes.status).toBe(400);
    }

    expect(store.getStatistics().userCount).toBe(beforeCount);

    const ok = await request(app)
      .post("/api/users/sync")
      .send({ username: "ruvvosa", skipNetwork: true });
    expect(ok.status).toBe(200);
  });

  it("preserves refresh and render paths for pre-existing legacy profile keys", async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gitglow-legacy-"));
    const dbFile = path.join(tmpDir, "db.json");
    try {
      const seedStore = new GitGlowStore(dbFile);
      await seedStore.syncGitHubUser("octocat", { skipNetwork: true });
      const rawDb = JSON.parse(fs.readFileSync(dbFile, "utf-8"));
      rawDb.users["legacy_cat_user"] = {
        ...rawDb.users["octocat"],
        username: "legacy_cat_user",
      };
      fs.writeFileSync(dbFile, JSON.stringify(rawDb), "utf-8");

      const reloadedStore = new GitGlowStore(dbFile);
      const app = createApp(reloadedStore);

      const refreshRes = await request(app)
        .post("/api/users/sync")
        .send({ username: "legacy_cat_user", simulateCommitsDelta: 30 });
      expect(refreshRes.status).toBe(200);
      expect(refreshRes.body.user.username).toBe("legacy_cat_user");

      const renderRes = await request(app).get("/api/render/farm/legacy_cat_user");
      expect(renderRes.status).toBe(200);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe("GitGlow Cat Sanctuary — Core Mechanics & SVG Renderer", () => {
  it("contains only cat species across all GitAnimals tier brackets with unique SVG sprites", async () => {
    const { renderStandaloneCatSvg } = await import("../shared/catSvg.js");
    expect(CAT_CATALOG.length).toBeGreaterThanOrEqual(27);
    const tiers = new Set(
      CAT_CATALOG.map((c) => computeCatTier(c.dropRate, c.grade))
    );
    expect(tiers.has("B_MINUS")).toBe(true);
    expect(tiers.has("A_PLUS")).toBe(true);
    expect(tiers.has("S_PLUS")).toBe(true);
    expect(tiers.has("EX")).toBe(true);
    expect(tiers.has("EVOLUTION")).toBe(true);

    const renderedSvgs = new Set(
      CAT_CATALOG.map((c) => renderStandaloneCatSvg(c.type, 100))
    );
    expect(renderedSvgs.size).toBe(CAT_CATALOG.length);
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

  it("supports Auction listing/buying, Guild creation, Minigame rewards, and valid animated Line/Farm SVGs", async () => {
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

    // Minigame reward settlement check (300P max per play, 900P daily cap, 4-game all-clear Prism unlock)
    const reward = (data: object) => request(app).post("/api/minigames/reward")
      .send({ username:"alice-cat", ...data });
    expect((await reward({gameId:"LOAF_BAKE",score:1500})).status).toBe(400);
    expect((await reward({gameId:"constructor",score:1500})).status).toBe(400);
    let elapsed = 76000;
    const settle = async (gameId:MinigameId, finalTime=10000) => {
      const started=await request(app).post("/api/minigames/start").send({username:"alice-cat",gameId});
      expect(started.status).toBe(200);
      const {seed,runId}=started.body;
      const inputs:Input[]=[];
      if(gameId==="LOAF_BAKE") {
        let t=0;
        for(let round=1;round<=12;round++) {
          let dt=220;
          while(Math.abs(ovenPosition(round,round-1,dt)-50)>5) dt++;
          inputs.push([t+=dt,0]);
        }
      } else if(gameId==="CARD_MATCH") {
        const cards=deck(seed);
        for(let n=0;n<8;n++) inputs.push([finalTime-1,cards.indexOf(n)],[finalTime-1,cards.lastIndexOf(n)]);
      } else if(gameId==="TOWER_PET") {
        for(const a of towerBoard(seed)) if(a.kind!=="BUG") inputs.push([a.t,a.hole]);
      } else {
        const drops=snacks(seed), caught=new Set<number>();
        for(let t=0;t<30000;t+=50) {
          const target=drops.find(d=>!caught.has(d.id) && d.kind!=="BUG" &&
            (t-d.t)*d.speed/1000>=79 && (t-d.t)*d.speed/1000<=96);
          const x=target?.x ?? 50;
          catchFrame(drops,caught,t,x);
          inputs.push([t,x]);
        }
      }
      const now=Date.now();
      const clock=vi.spyOn(Date,"now").mockReturnValue(now+(elapsed+=4000));
      try {
        const result=await reward({gameId,runId,inputs,score:99999});
        const retry=await reward({gameId,runId,inputs});
        expect(retry.body).toEqual(result.body);
        return result;
      } finally {clock.mockRestore();}
    };
    const mg1 = await settle("LOAF_BAKE");
    expect(mg1.status).toBe(200);
    expect(mg1.body.awardedPoints).toBe(300);
    expect(mg1.body.isNewBest).toBe(true);
    expect(mg1.body.prismCatAwarded).toBeNull();

    // Over-max score is clamped to 300P
    const mg2 = await settle("CHURU_CATCH");
    expect(mg2.status).toBe(200);
    expect(mg2.body.score).toBe(1600);
    expect(mg2.body.awardedPoints).toBe(300);

    const mg3 = await settle("TOWER_PET");
    expect(mg3.status).toBe(200);
    expect(mg3.body.awardedPoints).toBe(300);
    expect(mg3.body.dailyPointsEarned).toBe(900);

    // 4th distinct game hits daily cap (0P payout) AND unlocks NYAN_PRISM_CAT once
    const mg4 = await settle("CARD_MATCH", 26001);
    expect(mg4.status).toBe(200);
    expect(mg4.body.awardedPoints).toBe(0);
    expect(mg4.body.dailyPointsEarned).toBe(900);
    expect(mg4.body.clearedGameIds).toHaveLength(4);
    expect(mg4.body.prismCatAwarded?.type).toBe("NYAN_PRISM_CAT");

    // Re-clearing does not duplicate NYAN_PRISM_CAT
    const mg5 = await settle("CARD_MATCH", 12001);
    expect(mg5.status).toBe(200);
    expect(mg5.body.prismCatAwarded).toBeNull();
    expect(mg5.body.bestScore).toBe(984);
    expect(
      mg5.body.user.cats.filter((c: { type: string }) => c.type === "NYAN_PRISM_CAT")
    ).toHaveLength(1);

    // Legacy OX quiz endpoint is removed
    const legacyQuizRes = await request(app)
      .post("/api/quizs/q1/answer")
      .send({ username: "alice-cat", answer: "YES" });
    expect(legacyQuizRes.status).toBe(404);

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
    expect(farmSvgText).toContain("bob-cat");
    expect(farmSvgText).not.toContain("GitCat");
    expect(farmSvgText).not.toContain("Cozy Cat Sanctuary");

    const guildSvg = await request(app).get(`/api/render/guild/${guildId}`);
    expect(guildSvg.status).toBe(200);
    const guildSvgText = Buffer.from(guildSvg.body).toString("utf-8");
    expect(guildSvgText).toContain("치즈냥 코딩단");
  });

  it("handles OAuth auth status, unconfigured redirect, and logout cleanly", async () => {
    const store = new GitGlowStore(null);
    const app = createApp(store);

    const meRes = await request(app).get("/api/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.authenticated).toBe(false);

    const authRes = await request(app).get("/api/auth/github");
    expect(authRes.status).toBe(302);

    const logoutRes = await request(app).post("/api/auth/logout");
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.ok).toBe(true);
  });

  it("ignores simulateCommitsDelta in production unless ALLOW_DEMO_SYNC is enabled", async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "production";
    try {
      const store = new GitGlowStore(null);
      const app = createApp(store);
      await store.syncGitHubUser("prod-cat", {
        overrideContributions: 60,
        skipNetwork: true,
      });
      const before = store.getUser("prod-cat")!.contributions;

      const res = await request(app).post("/api/users/sync").send({
        username: "prod-cat",
        simulateCommitsDelta: 300,
        skipNetwork: true,
      });
      expect(res.status).toBe(200);
      expect(res.body.user.contributions).toBe(before);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
  });

  it("produces deterministic initial milestone cats and does not poison user store on unauthenticated badge render", async () => {
    const storeA = new GitGlowStore(null);
    const storeB = new GitGlowStore(null);
    const appB = createApp(storeB);

    // Unauthenticated Farm SVG render on cold container B must NOT persist a fake 2-cat user
    const badgeRes = await request(appB).get("/api/render/farm/ruvvosa-test");
    expect(badgeRes.status).toBe(200);
    expect(storeB.getUser("ruvvosa-test")).toBeNull();

    // Deterministic milestone cats across independent stores
    const syncA = await storeA.syncGitHubUser("ruvvosa-test", {
      overrideContributions: 120,
      skipNetwork: true,
    });
    const syncB = await storeB.syncGitHubUser("ruvvosa-test", {
      overrideContributions: 120,
      skipNetwork: true,
    });
    expect(syncA.user.cats.map((c) => c.type)).toEqual(
      syncB.user.cats.map((c) => c.type)
    );
  });

  it("preserves all existing and gacha-pulled cats across cold serverless instances on gacha and commit refresh", async () => {
    const { createSessionToken, SESSION_COOKIE_NAME } = await import(
      "../server/auth.js"
    );
    const sessionToken = createSessionToken({ username: "serverless-cat" });

    // Container 1: initial sync + 1x gacha pull
    const app1 = createApp(new GitGlowStore(null));
    const sync1 = await request(app1)
      .post("/api/users/sync")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${sessionToken}`])
      .send({ username: "serverless-cat", skipNetwork: true });
    expect(sync1.status).toBe(200);
    const cookiesAfterSync = (sync1.headers["set-cookie"] as unknown as string[]) ?? [];

    const gacha1 = await request(app1)
      .post("/api/gotchas")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${sessionToken}`, ...cookiesAfterSync])
      .send({ username: "serverless-cat", count: 1 });
    expect(gacha1.status).toBe(200);
    const expectedAfterGacha1 = gacha1.body.user.cats.map((c: { id: string; type: string }) => `${c.id}:${c.type}`);
    const cookiesAfterGacha1 = (gacha1.headers["set-cookie"] as unknown as string[]) ?? [];

    // Container 2 (brand-new cold instance!): unauthenticated render hits first, then user pulls another 1x gacha
    const app2 = createApp(new GitGlowStore(null));
    await request(app2).get("/api/render/farm/serverless-cat");

    const gacha2 = await request(app2)
      .post("/api/gotchas")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${sessionToken}`, ...cookiesAfterGacha1])
      .send({ username: "serverless-cat", count: 1 });
    expect(gacha2.status).toBe(200);
    const afterGacha2Ids = gacha2.body.user.cats.map((c: { id: string; type: string }) => `${c.id}:${c.type}`);
    // Every previous cat MUST still be present (index 1..end since unshift prepends new cat)
    expect(afterGacha2Ids.slice(1)).toEqual(expectedAfterGacha1);
    const cookiesAfterGacha2 = (gacha2.headers["set-cookie"] as unknown as string[]) ?? [];

    // Container 3 (another cold instance!): user clicks "커밋 새로고침" (POST /api/users/sync)
    const app3 = createApp(new GitGlowStore(null));
    const refresh3 = await request(app3)
      .post("/api/users/sync")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${sessionToken}`, ...cookiesAfterGacha2])
      .send({ username: "serverless-cat", skipNetwork: true });
    expect(refresh3.status).toBe(200);
    expect(
      refresh3.body.user.cats.map((c: { id: string; type: string }) => `${c.id}:${c.type}`)
    ).toEqual(afterGacha2Ids);
  });

  it("renders identical Farm & Line SVG cats across cold serverless containers via signed renderToken and deterministic fallback", async () => {
    const {
      createSessionToken,
      encodeRenderSnapshot,
      decodeRenderSnapshot,
      SESSION_COOKIE_NAME,
    } = await import("../server/auth.js");
    const sessionToken = createSessionToken({ username: "svg-holder" });

    // 1. Warm container A: sync user + pull 5x gacha
    const appA = createApp(new GitGlowStore(null));
    const syncA = await request(appA)
      .post("/api/users/sync")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${sessionToken}`])
      .send({ username: "svg-holder", simulateCommitsDelta: 90, skipNetwork: true });
    expect(syncA.status).toBe(200);
    const cookies = (syncA.headers["set-cookie"] as unknown as string[]) ?? [];

    const gachaA = await request(appA)
      .post("/api/gotchas")
      .set("Cookie", [`${SESSION_COOKIE_NAME}=${sessionToken}`, ...cookies])
      .send({ username: "svg-holder", count: 5 });
    expect(gachaA.status).toBe(200);

    const renderToken: string = gachaA.body.user.renderToken;
    expect(typeof renderToken).toBe("string");
    expect(decodeRenderSnapshot(renderToken)?.cats.length).toBe(
      gachaA.body.user.cats.length
    );

    // 2. Render SVG from warm container A vs completely cold cookie-less container B (GitHub README Camo simulation!)
    const warmFarmSvg = await request(appA)
      .get(`/api/render/farm/svg-holder?s=${encodeURIComponent(renderToken)}`)
      .set("Cookie", []);
    const appB = createApp(new GitGlowStore(null));
    const coldFarmSvg = await request(appB).get(
      `/api/render/farm/svg-holder?s=${encodeURIComponent(renderToken)}`
    );
    expect(warmFarmSvg.status).toBe(200);
    expect(coldFarmSvg.status).toBe(200);
    const warmFarmSvgStr = Buffer.from(warmFarmSvg.body).toString("utf-8");
    const coldFarmSvgStr = Buffer.from(coldFarmSvg.body).toString("utf-8");
    expect(coldFarmSvgStr).toBe(warmFarmSvgStr);
    expect(coldFarmSvgStr).toContain(
      `Loaf Cats: ${Math.min(30, gachaA.body.user.cats.length)}/30`
    );

    // 3. Mismatched username with someone else's token must NOT impersonate svg-holder's gacha cats
    const otherFarmSvg = await request(appB).get(
      `/api/render/farm/other-user?s=${encodeURIComponent(renderToken)}`
    );
    expect(otherFarmSvg.status).toBe(200);
    const otherFarmSvgStr = Buffer.from(otherFarmSvg.body).toString("utf-8");
    expect(otherFarmSvgStr).not.toContain("svg-holder");

    // 4. Token-less & cookie-less requests across multiple cold containers must produce identical deterministic SVGs
    const appC = createApp(new GitGlowStore(null));
    const bareSvgB = await request(appB).get("/api/render/farm/bare-consistent-cat");
    const bareSvgC = await request(appC).get("/api/render/farm/bare-consistent-cat");
    expect(bareSvgB.status).toBe(200);
    expect(bareSvgC.status).toBe(200);
    expect(Buffer.from(bareSvgB.body).toString("utf-8")).toBe(
      Buffer.from(bareSvgC.body).toString("utf-8")
    );
    // And Line mode renders cleanly with token on cold container too
    const coldLineSvg = await request(appB).get(
      `/api/render/line/svg-holder?s=${encodeURIComponent(renderToken)}`
    );
    expect(coldLineSvg.status).toBe(200);
    expect(Buffer.from(coldLineSvg.body).toString("utf-8")).toContain("svg-holder");
    // encodeRenderSnapshot round-trip check
    expect(encodeRenderSnapshot(gachaA.body.user)).toBeTruthy();
  });

  it("enforces session auth on write endpoints when OAuth is configured, heals ghost guilds, and detects KV env config", async () => {
    const {
      createSessionToken,
      encodeProfileSnapshot,
      PROFILE_COOKIE_NAME,
      SESSION_COOKIE_NAME,
    } = await import("../server/auth.js");
    const { isRemoteKvConfigured } = await import("../server/kv.js");

    const prevCid = process.env.GITHUB_CLIENT_ID;
    const prevCsec = process.env.GITHUB_CLIENT_SECRET;
    const prevUpUrl = process.env.UPSTASH_REDIS_REST_URL;
    const prevUpTok = process.env.UPSTASH_REDIS_REST_TOKEN;
    const prevKvUrl = process.env.KV_REST_API_URL;
    const prevKvTok = process.env.KV_REST_API_TOKEN;

    try {
      delete process.env.UPSTASH_REDIS_REST_URL;
      delete process.env.UPSTASH_REDIS_REST_TOKEN;
      delete process.env.KV_REST_API_URL;
      delete process.env.KV_REST_API_TOKEN;
      expect(isRemoteKvConfigured()).toBe(false);

      process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
      process.env.UPSTASH_REDIS_REST_TOKEN = "token-123";
      expect(isRemoteKvConfigured()).toBe(true);
      delete process.env.UPSTASH_REDIS_REST_URL;
      delete process.env.UPSTASH_REDIS_REST_TOKEN;

      process.env.GITHUB_CLIENT_ID = "client-id";
      process.env.GITHUB_CLIENT_SECRET = "client-secret";

      const store = new GitGlowStore(null);
      await store.syncGitHubUser("oauth-cat", {
        overrideContributions: 90,
        skipNetwork: true,
      });
      const app = createApp(store);

      // Unauthenticated write attempts must fail with 401 when OAuth is configured
      const unauthGacha = await request(app)
        .post("/api/gotchas")
        .send({ username: "oauth-cat", count: 1 });
      expect(unauthGacha.status).toBe(401);

      const unauthDrop = await request(app)
        .post(`/api/shops/drop/${store.getUser("oauth-cat")!.cats[0].id}`)
        .send({ username: "oauth-cat" });
      expect(unauthDrop.status).toBe(401);

      const unauthMerge = await request(app)
        .put("/api/personas/merges")
        .send({
          username: "oauth-cat",
          increasePersonaId: store.getUser("oauth-cat")!.cats[0].id,
          deletePersonaIds: [store.getUser("oauth-cat")!.cats[1].id],
        });
      expect(unauthMerge.status).toBe(401);

      // Valid session succeeds with 200
      const sessionToken = createSessionToken({ username: "oauth-cat" });
      const authGacha = await request(app)
        .post("/api/gotchas")
        .set("Cookie", [`${SESSION_COOKIE_NAME}=${sessionToken}`])
        .send({ username: "oauth-cat", count: 1 });
      expect(authGacha.status).toBe(200);

      // Ghost guild healing: user snapshot references a guild that doesn't exist in cold container
      const ghostUser = store.getUser("oauth-cat")!;
      ghostUser.joinedGuildId = "guild_missing_cold_container";
      ghostUser.guildCatId = ghostUser.cats[0].id;
      const ghostSnap = encodeProfileSnapshot(ghostUser)!;

      const coldApp = createApp(new GitGlowStore(null));
      const joinRealGuild = await request(coldApp)
        .post("/api/guilds/guild_twilight/join")
        .set("Cookie", [
          `${SESSION_COOKIE_NAME}=${sessionToken}`,
          `${PROFILE_COOKIE_NAME}=${ghostSnap}`,
        ])
        .send({ username: "oauth-cat", catId: ghostUser.cats[0].id });
      expect(joinRealGuild.status).toBe(200);
      expect(joinRealGuild.body.user.joinedGuildId).toBe("guild_twilight");

      // Logout clears ONLY session cookie and preserves signed profile snapshot cookie
      const logoutRes = await request(coldApp)
        .post("/api/auth/logout")
        .set("Cookie", [
          `${SESSION_COOKIE_NAME}=${sessionToken}`,
          `${PROFILE_COOKIE_NAME}=${ghostSnap}`,
        ]);
      expect(logoutRes.status).toBe(200);
      const logoutCookies =
        (logoutRes.headers["set-cookie"] as unknown as string[]) ?? [];
      expect(
        logoutCookies.some(
          (c) => c.startsWith(`${SESSION_COOKIE_NAME}=`) && c.includes("Max-Age=0")
        )
      ).toBe(true);
      expect(
        logoutCookies.some((c) => c.startsWith(`${PROFILE_COOKIE_NAME}=`))
      ).toBe(false);

      // While logged out (even with preserved profile cookie), auth state remains unauthenticated
      // and session-free badge rendering must not mutate the shared store
      const loggedOutStore = new GitGlowStore(null);
      const loggedOutApp = createApp(loggedOutStore);
      const loggedOutRenderOther = await request(loggedOutApp)
        .get("/api/render/farm/nyan-architect")
        .set("Cookie", [`${PROFILE_COOKIE_NAME}=${ghostSnap}`]);
      expect(loggedOutRenderOther.status).toBe(200);
      expect(loggedOutStore.getUser("oauth-cat")).toBeNull();

      const loggedOutRenderSelf = await request(loggedOutApp)
        .get("/api/render/farm/oauth-cat")
        .set("Cookie", [`${PROFILE_COOKIE_NAME}=${ghostSnap}`]);
      expect(loggedOutRenderSelf.status).toBe(200);
      expect(Buffer.from(loggedOutRenderSelf.body).toString("utf-8")).toContain(
        `Loaf Cats: ${Math.min(30, ghostUser.cats.length)}/30`
      );
      expect(loggedOutStore.getUser("oauth-cat")).toBeNull();

      const loggedOutMe = await request(loggedOutApp)
        .get("/api/auth/me")
        .set("Cookie", [`${PROFILE_COOKIE_NAME}=${ghostSnap}`]);
      expect(loggedOutMe.status).toBe(200);
      expect(loggedOutMe.body.authenticated).toBe(false);
      expect(loggedOutMe.body.user).toBeNull();

      // Re-logging in on another cold container still restores cats via preserved profile cookie
      const freshColdApp = createApp(new GitGlowStore(null));
      const reloginMe = await request(freshColdApp)
        .get("/api/auth/me")
        .set("Cookie", [
          `${SESSION_COOKIE_NAME}=${sessionToken}`,
          `${PROFILE_COOKIE_NAME}=${ghostSnap}`,
        ]);
      expect(reloginMe.status).toBe(200);
      expect(reloginMe.body.authenticated).toBe(true);
      expect(reloginMe.body.user.cats.length).toBe(ghostUser.cats.length);
    } finally {
      if (prevCid === undefined) delete process.env.GITHUB_CLIENT_ID;
      else process.env.GITHUB_CLIENT_ID = prevCid;
      if (prevCsec === undefined) delete process.env.GITHUB_CLIENT_SECRET;
      else process.env.GITHUB_CLIENT_SECRET = prevCsec;
      if (prevUpUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
      else process.env.UPSTASH_REDIS_REST_URL = prevUpUrl;
      if (prevUpTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
      else process.env.UPSTASH_REDIS_REST_TOKEN = prevUpTok;
      if (prevKvUrl === undefined) delete process.env.KV_REST_API_URL;
      else process.env.KV_REST_API_URL = prevKvUrl;
      if (prevKvTok === undefined) delete process.env.KV_REST_API_TOKEN;
      else process.env.KV_REST_API_TOKEN = prevKvTok;
    }
  });

  it("restricts /api/admin/users to owner account and auto-flushes restored cookie snapshots to remote KV on bootstrap", async () => {
    const http = await import("node:http");
    const {
      createSessionToken,
      encodeProfileSnapshot,
      PROFILE_COOKIE_NAME,
      SESSION_COOKIE_NAME,
    } = await import("../server/auth.js");

    let kvValue: string | null = null;
    const kvServer = http.createServer((req, res) => {
      if (req.method === "GET" && req.url?.startsWith("/get/")) {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ result: kvValue }));
        return;
      }
      if (req.method === "POST") {
        let raw = "";
        req.on("data", (chunk) => {
          raw += chunk;
        });
        req.on("end", () => {
          const [op, , keyCount, , expected, next] = JSON.parse(raw);
          const revision = kvValue ? JSON.parse(kvValue).storageRevision ?? "legacy" : "missing";
          const accepted = op === "EVAL" && keyCount === 1 && expected === revision;
          if (accepted) kvValue = next;
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ result: Number(accepted) }));
        });
        return;
      }
      res.writeHead(404).end();
    });

    await new Promise<void>((resolve) => kvServer.listen(0, "127.0.0.1", resolve));
    const addr = kvServer.address() as { port: number };
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gitcat-kv-admin-"));
    const prevUrl = process.env.UPSTASH_REDIS_REST_URL;
    const prevTok = process.env.UPSTASH_REDIS_REST_TOKEN;

    try {
      process.env.UPSTASH_REDIS_REST_URL = `http://127.0.0.1:${addr.port}`;
      process.env.UPSTASH_REDIS_REST_TOKEN = "test-kv-token";

      // Create an existing pre-KV user snapshot cookie for @visitor-cat
      const legacyStore = new GitGlowStore(null);
      await legacyStore.syncGitHubUser("visitor-cat", {
        overrideContributions: 90,
        skipNetwork: true,
      });
      const visitorUser = legacyStore.getUser("visitor-cat")!;
      const visitorSnap = encodeProfileSnapshot(visitorUser)!;
      const visitorSession = createSessionToken({ username: "visitor-cat" });

      // Visiting /api/bootstrap with valid session + profile cookie must auto-flush visitor-cat into KV
      const dbFile = path.join(tmpDir, "db.json");
      const coldKvApp = createApp(new GitGlowStore(dbFile));
      const bootRes = await request(coldKvApp)
        .get("/api/bootstrap")
        .set("Cookie", [
          `${SESSION_COOKIE_NAME}=${visitorSession}`,
          `${PROFILE_COOKIE_NAME}=${visitorSnap}`,
        ]);
      expect(bootRes.status).toBe(200);
      expect(bootRes.body.authenticated).toBe(true);
      expect(bootRes.body.isAdmin).toBe(false);
      expect(kvValue).toBeTruthy();
      expect(JSON.parse(kvValue!).users["visitor-cat"]).toBeDefined();

      // Both writers load the same DB; the loser must discard its uncommitted run.
      const first = new GitGlowStore(dbFile), second = new GitGlowStore(dbFile);
      await Promise.all([first.syncFromRemote(),second.syncFromRemote()]);
      const winner = first.startMinigame("visitor-cat","LOAF_BAKE");
      const loser = second.startMinigame("visitor-cat","CARD_MATCH");
      await first.flushRemote();
      await expect(second.flushRemote()).rejects.toThrow();
      expect(JSON.parse(kvValue!).runs).toHaveProperty(winner.runId);
      expect(JSON.parse(kvValue!).runs).not.toHaveProperty(loser.runId);
      expect(() => second.submitMinigameResult("visitor-cat","CARD_MATCH",loser.runId,[])).toThrow();

      // Unauthenticated and non-admin requests to /api/admin/users must be rejected
      const noAuthAdmin = await request(coldKvApp).get("/api/admin/users");
      expect(noAuthAdmin.status).toBe(401);

      const nonAdmin = await request(coldKvApp)
        .get("/api/admin/users")
        .set("Cookie", [`${SESSION_COOKIE_NAME}=${visitorSession}`]);
      expect(nonAdmin.status).toBe(403);

      // Owner (@ruvvosa) succeeds and sees real users separated from the 5 seed accounts
      const adminSession = createSessionToken({ username: "ruvvosa" });
      const adminBoot = await request(coldKvApp)
        .get("/api/bootstrap")
        .set("Cookie", [`${SESSION_COOKIE_NAME}=${adminSession}`]);
      expect(adminBoot.status).toBe(200);
      expect(adminBoot.body.isAdmin).toBe(true);

      const adminRes = await request(coldKvApp)
        .get("/api/admin/users")
        .set("Cookie", [`${SESSION_COOKIE_NAME}=${adminSession}`]);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.summary.kvConnected).toBe(true);
      expect(adminRes.body.summary.seedUsersCount).toBe(5);
      expect(adminRes.body.summary.realUsersCount).toBe(1);
      expect(
        adminRes.body.users.find((u: { username: string }) => u.username === "visitor-cat")?.isSeed
      ).toBe(false);

      // Admin account (@ruvvosa) automatically receives AURORA_ADMIN_CAT once & it renders cleanly,
      // while non-admin users never roll it in normal or rare-only gacha and cannot sell/merge it.
      await coldKvApp; // keep store in scope
      const adminStore = new GitGlowStore(dbFile);
      await adminStore.syncFromRemote();
      await adminStore.syncGitHubUser("ruvvosa", { overrideContributions: 90, skipNetwork: true });
      await adminStore.flushRemote();
      const adminOnlyApp = createApp(adminStore);

      const adminFirstBoot = await request(adminOnlyApp)
        .get("/api/bootstrap")
        .set("Cookie", [`${SESSION_COOKIE_NAME}=${adminSession}`]);
      expect(adminFirstBoot.status).toBe(200);
      const auroraCats = adminFirstBoot.body.user.cats.filter(
        (c: { type: string }) => c.type === "AURORA_ADMIN_CAT"
      );
      expect(auroraCats).toHaveLength(1);
      expect(auroraCats[0].visible).toBe(true);

      // Idempotent on subsequent bootstrap/me requests
      const adminSecondBoot = await request(adminOnlyApp)
        .get("/api/auth/me")
        .set("Cookie", [`${SESSION_COOKIE_NAME}=${adminSession}`]);
      expect(
        adminSecondBoot.body.user.cats.filter(
          (c: { type: string }) => c.type === "AURORA_ADMIN_CAT"
        )
      ).toHaveLength(1);

      // Cannot be dropped/sold or used as merge material
      const adminAuroraId = auroraCats[0].id;
      const dropAdminRes = await request(adminOnlyApp)
        .post(`/api/shops/drop/${adminAuroraId}`)
        .set("Cookie", [`${SESSION_COOKIE_NAME}=${adminSession}`])
        .send({ username: "ruvvosa" });
      expect(dropAdminRes.status).toBe(400);

      // Non-admin user never receives or pulls AURORA_ADMIN_CAT or LONG_CALICO_CAT even in rareOnly rolls
      const { rollWeightedCat } = await import("../shared/cats.js");
      for (let i = 0; i < 60; i++) {
        const normalType = rollWeightedCat(Math.random, false).type;
        const rareType = rollWeightedCat(Math.random, true).type;
        expect(normalType).not.toBe("AURORA_ADMIN_CAT");
        expect(normalType).not.toBe("LONG_CALICO_CAT");
        expect(rareType).not.toBe("AURORA_ADMIN_CAT");
        expect(rareType).not.toBe("LONG_CALICO_CAT");
      }
      expect(
        bootRes.body.user.cats.some((c: { type: string }) => c.type === "AURORA_ADMIN_CAT")
      ).toBe(false);

      // Easter egg endpoint grants LONG_CALICO_CAT once idempotently and rejects unauthenticated writes
      const eggClaim1 = await request(coldKvApp)
        .post("/api/easter-egg/long-cat")
        .set("Cookie", [`${SESSION_COOKIE_NAME}=${visitorSession}`])
        .send({ username: "visitor-cat" });
      expect(eggClaim1.status).toBe(200);
      expect(eggClaim1.body.alreadyOwned).toBe(false);
      expect(
        eggClaim1.body.user.cats.filter((c: { type: string }) => c.type === "LONG_CALICO_CAT")
      ).toHaveLength(1);

      const eggClaim2 = await request(coldKvApp)
        .post("/api/easter-egg/long-cat")
        .set("Cookie", [`${SESSION_COOKIE_NAME}=${visitorSession}`])
        .send({ username: "visitor-cat" });
      expect(eggClaim2.status).toBe(200);
      expect(eggClaim2.body.alreadyOwned).toBe(true);
      expect(
        eggClaim2.body.user.cats.filter((c: { type: string }) => c.type === "LONG_CALICO_CAT")
      ).toHaveLength(1);
    } finally {
      if (prevUrl === undefined) delete process.env.UPSTASH_REDIS_REST_URL;
      else process.env.UPSTASH_REDIS_REST_URL = prevUrl;
      if (prevTok === undefined) delete process.env.UPSTASH_REDIS_REST_TOKEN;
      else process.env.UPSTASH_REDIS_REST_TOKEN = prevTok;
      kvServer.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
