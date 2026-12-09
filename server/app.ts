import { AsyncLocalStorage } from "node:async_hooks";
import express from "express";
import cors from "cors";
import crypto from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { GitGlowStore } from "./store.js";
import {
  OAUTH_STATE_COOKIE_NAME,
  PROFILE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  createSessionToken,
  decodeProfileSnapshot,
  decodeRenderSnapshot,
  encodeProfileSnapshot,
  encodeRenderSnapshot,
  getRequestOrigin,
  isHttpsRequest,
  isOAuthConfigured,
  parseCookies,
  setCookieHeader,
  verifySessionToken,
} from "./auth.js";
import {
  OwnedCatView,
  renderFarmModeSvg,
  renderLineModeSvg,
  renderStandaloneCatSvg,
} from "../shared/catSvg.js";

export function createApp(rootStore: GitGlowStore, distDir?: string) {
  const app = express();
  const scope = new AsyncLocalStorage<GitGlowStore>();
  const store = () => scope.getStore() ?? rootStore;
  app.use((req, _res, next) => {
    const fork = req.path.startsWith("/api/") && rootStore.forkRemoteRequest();
    if (fork) scope.run(fork, next);
    else next();
  });
  app.use(cors());
  app.use(express.json());

  // Hydrate user profile from remote KV (if configured) and HMAC-signed snapshot cookie
  app.use(async (req, res, next) => {
    if (
      req.path.startsWith("/api/") &&
      !req.path.startsWith("/api/render/persona/")
    ) {
      try {
        await store().syncFromRemote(req.method !== "GET");
      } catch {
        // Reads can still use the signed profile and local fallback.
        if (req.method !== "GET") {
          res.status(503).json({error:"원격 저장소를 읽을 수 없습니다."});
          return;
        }
      }
    }

    const cookies = parseCookies(req);
    const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
    const profileSnap = decodeProfileSnapshot(cookies[PROFILE_COOKIE_NAME]);

    if (profileSnap) {
      const isSessionMatch =
        session &&
        profileSnap.username.toLowerCase() === session.username.toLowerCase();
      if (isSessionMatch) {
        store().restoreUserSnapshot(profileSnap);
      }
    }

    const origJson = res.json.bind(res);
    res.json = ((body: unknown) => {
      if (!res.headersSent && req.path !== "/api/auth/logout" && session) {
        const currentUser = store().getUser(session.username);
        if (currentUser) {
          const snapToken = encodeProfileSnapshot(currentUser);
          if (snapToken) {
            setCookieHeader(res, PROFILE_COOKIE_NAME, snapToken, {
              maxAge: 60 * 60 * 24 * 30,
              secure: isHttpsRequest(req),
            });
          }
        }
      }
      if (
        body &&
        typeof body === "object" &&
        "user" in body &&
        (body as { user?: { username?: string } | null }).user?.username
      ) {
        const typedBody = body as { user: import("./store.js").UserProfile };
        const rt = encodeRenderSnapshot(typedBody.user);
        if (rt) {
          return origJson({
            ...typedBody,
            user: { ...typedBody.user, renderToken: rt },
          });
        }
      }
      return origJson(body);
    }) as typeof res.json;

    next();
  });

  function resolveActorOrReject(
    req: express.Request,
    res: express.Response,
    fallback: unknown
  ): string | null {
    const cookies = parseCookies(req);
    const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
    if (isOAuthConfigured() && !session) {
      res.status(401).json({
        error: "로그인이 필요합니다. 먼저 GitHub 계정으로 로그인해 주세요.",
      });
      return null;
    }
    return session?.username || String(fallback ?? "");
  }

  function isAdminUsername(username: string | undefined | null): boolean {
    if (!username) return false;
    const raw = process.env.ADMIN_USERNAMES || "ruvvosa";
    const allowed = raw
      .split(",")
      .map((s) => s.trim().replace(/^@/, "").toLowerCase())
      .filter(Boolean);
    return allowed.includes(username.trim().replace(/^@/, "").toLowerCase());
  }

  async function replyMutation(
    res: express.Response,
    payload: unknown
  ): Promise<void> {
    await store().flushRemote();
    res.json(payload);
  }

  // 0. GitHub OAuth Authentication Routes
  app.get("/api/auth/github", (req, res) => {
    const clientId = process.env.GITHUB_CLIENT_ID?.trim();
    const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      res.redirect("/?authError=oauth_not_configured");
      return;
    }

    const origin = getRequestOrigin(req);
    const redirectUri = `${origin}/api/auth/github/callback`;
    const state = crypto.randomBytes(16).toString("hex");
    setCookieHeader(res, OAUTH_STATE_COOKIE_NAME, state, {
      maxAge: 600,
      secure: isHttpsRequest(req),
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      scope: "read:user",
      state,
    });
    res.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
  });

  app.get("/api/auth/github/callback", async (req, res) => {
    const clientId = process.env.GITHUB_CLIENT_ID?.trim();
    const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      res.redirect("/?authError=oauth_not_configured");
      return;
    }

    const code = typeof req.query.code === "string" ? req.query.code : "";
    const state = typeof req.query.state === "string" ? req.query.state : "";
    const cookies = parseCookies(req);
    const savedState = cookies[OAUTH_STATE_COOKIE_NAME] || "";

    if (!code || !state || !savedState || state !== savedState) {
      res.redirect("/?authError=invalid_state");
      return;
    }

    try {
      const origin = getRequestOrigin(req);
      const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: `${origin}/api/auth/github/callback`,
        }),
        signal: AbortSignal.timeout(6000),
      });

      const tokenJson = (await tokenRes.json()) as {
        access_token?: string;
        error?: string;
      };
      if (!tokenRes.ok || !tokenJson.access_token) {
        res.redirect("/?authError=token_exchange_failed");
        return;
      }

      const accessToken = tokenJson.access_token;
      const userRes = await fetch("https://api.github.com/user", {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${accessToken}`,
          "User-Agent": "git-cat-sanctuary",
        },
        signal: AbortSignal.timeout(6000),
      });

      if (!userRes.ok) {
        res.redirect("/?authError=github_user_failed");
        return;
      }

      const ghUser = (await userRes.json()) as {
        login?: string;
        avatar_url?: string;
        bio?: string | null;
      };
      if (!ghUser.login) {
        res.redirect("/?authError=github_user_failed");
        return;
      }

      // Pull latest remote KV state before merging cookie snapshot so multi-device login never lags behind
      try {
        await store().syncFromRemote(true);
      } catch {
        // Fallback to local/cookie snapshot if remote KV is temporarily unreachable
      }

      const priorSnap = decodeProfileSnapshot(cookies[PROFILE_COOKIE_NAME]);
      if (
        priorSnap &&
        priorSnap.username.toLowerCase() === ghUser.login.toLowerCase()
      ) {
        store().restoreUserSnapshot(priorSnap);
      }

      const syncRes = await store().syncGitHubUser(ghUser.login, {
        accessToken,
        avatarUrl: ghUser.avatar_url,
        bio: ghUser.bio ?? undefined,
      });
      if (isAdminUsername(ghUser.login)) {
        store().ensureAdminExclusiveCat(ghUser.login);
      }
      await store().flushRemote();

      const sessionToken = createSessionToken({
        username: ghUser.login,
        accessToken,
      });
      const secure = isHttpsRequest(req);
      setCookieHeader(res, OAUTH_STATE_COOKIE_NAME, "", { maxAge: 0, secure });
      setCookieHeader(res, SESSION_COOKIE_NAME, sessionToken, {
        maxAge: 60 * 60 * 24 * 7,
        secure,
      });
      const snapToken = encodeProfileSnapshot(syncRes.user);
      if (snapToken) {
        setCookieHeader(res, PROFILE_COOKIE_NAME, snapToken, {
          maxAge: 60 * 60 * 24 * 30,
          secure,
        });
      }
      res.redirect("/?login=ok");
    } catch {
      res.redirect("/?authError=oauth_exception");
    }
  });

  app.get("/api/auth/me", async (req, res) => {
    const cookies = parseCookies(req);
    const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
    if (session && isAdminUsername(session.username)) {
      store().ensureAdminExclusiveCat(session.username);
    }
    await store().flushRemote();
    const user = session ? store().getUser(session.username) : null;
    res.json({
      authenticated: Boolean(session),
      isAdmin: Boolean(session && isAdminUsername(session.username)),
      oauthConfigured: isOAuthConfigured(),
      user,
    });
  });

  app.post("/api/auth/logout", (req, res) => {
    const secure = isHttpsRequest(req);
    // Only clear the login session cookie; preserve the signed profile snapshot cookie
    // so re-logging in on stateless serverless instances restores saved cats and points.
    setCookieHeader(res, SESSION_COOKIE_NAME, "", {
      maxAge: 0,
      secure,
    });
    res.json({ ok: true });
  });

  // 1. Metadata, Catalog & Global Statistics
  app.get("/api/bootstrap", async (req, res) => {
    const cookies = parseCookies(req);
    const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
    if (session && isAdminUsername(session.username)) {
      store().ensureAdminExclusiveCat(session.username);
    }
    // Persist any authenticated cookie snapshot or admin exclusive cat into remote KV
    await store().flushRemote();
    const queryUsername = typeof req.query.username === "string" ? req.query.username : "";
    const resolvedUsername = session?.username || queryUsername;
    const user = resolvedUsername ? store().getUser(resolvedUsername) : null;
    res.json({
      statistics: store().getStatistics(),
      catalog: store().getCatalogBundle(),
      rankingsUser: store().getRankings("WEEKLY_USER_CONTRIBUTIONS"),
      rankingsGuild: store().getRankings("WEEKLY_GUILD_CONTRIBUTIONS"),
      guilds: store().getGuilds(),
      auctions: store().getAuctions({ state: "ON_SALE" }),
      user,
      authenticated: Boolean(session),
      isAdmin: Boolean(session && isAdminUsername(session.username)),
      oauthConfigured: isOAuthConfigured(),
    });
  });

  app.get("/api/admin/users", async (req, res) => {
    const cookies = parseCookies(req);
    const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
    if (!session) {
      res.status(401).json({ error: "로그인이 필요합니다." });
      return;
    }
    if (!isAdminUsername(session.username)) {
      res.status(403).json({ error: "운영자 계정만 열람할 수 있습니다." });
      return;
    }
    try {
      await store().syncFromRemote(true);
    } catch {
      // Fall back to current in-memory store if remote KV read fails
    }
    res.json(store().getAdminOverview());
  });

  app.get("/api/users/:username", (req, res) => {
    const user = store().getUser(req.params.username);
    if (!user) {
      res.status(404).json({ error: "유저를 찾을 수 없습니다." });
      return;
    }
    res.json({ user });
  });

  // 2. GitHub Sync & 30-Commit Pet Spawner
  app.post("/api/users/sync", async (req, res) => {
    try {
      const cookies = parseCookies(req);
      const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
      if (isOAuthConfigured() && !session) {
        res.status(401).json({
          error: "로그인이 필요합니다. 먼저 GitHub 계정으로 로그인해 주세요.",
        });
        return;
      }
      const { username, simulateCommitsDelta, skipNetwork } = req.body ?? {};
      const targetUsername = session?.username || String(username ?? "");
      const isProdRuntime =
        process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
      const allowDemoSync =
        !isProdRuntime || process.env.ALLOW_DEMO_SYNC === "true";
      const result = await store().syncGitHubUser(targetUsername, {
        simulateCommitsDelta:
          allowDemoSync && typeof simulateCommitsDelta === "number"
            ? simulateCommitsDelta
            : undefined,
        skipNetwork: Boolean(skipNetwork),
        accessToken: session?.accessToken,
      });
      await replyMutation(res, {
        ...result,
        statistics: store().getStatistics(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "동기화에 실패했습니다.",
      });
    }
  });

  // 3. Cat Gacha & Raising (Visibility, Groom, Merge, Evolution)
  app.post("/api/gotchas", async (req, res) => {
    try {
      const { username, count } = req.body ?? {};
      const actor = resolveActorOrReject(req, res, username);
      if (actor === null) return;
      const pullCount = count === 5 ? 5 : 1;
      const result = store().pullGacha(actor, pullCount);
      await replyMutation(res, {
        ...result,
        statistics: store().getStatistics(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "뽑기에 실패했습니다.",
      });
    }
  });

  app.post("/api/cats/:catId/visibility", async (req, res) => {
    try {
      const actor = resolveActorOrReject(req, res, req.body?.username);
      if (actor === null) return;
      const user = store().toggleCatVisibility(actor, req.params.catId);
      await replyMutation(res, { user });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "배치 변경에 실패했습니다.",
      });
    }
  });

  app.post("/api/cats/:catId/groom", async (req, res) => {
    try {
      const actor = resolveActorOrReject(req, res, req.body?.username);
      if (actor === null) return;
      const user = store().groomCat(actor, req.params.catId);
      await replyMutation(res, { user });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "간식 주기에 실패했습니다.",
      });
    }
  });

  app.put("/api/personas/merges", async (req, res) => {
    try {
      const { username, increasePersonaId, deletePersonaIds } = req.body ?? {};
      const actor = resolveActorOrReject(req, res, username);
      if (actor === null) return;
      const result = store().mergeCats(
        actor,
        String(increasePersonaId ?? ""),
        Array.isArray(deletePersonaIds) ? deletePersonaIds.map(String) : []
      );
      await replyMutation(res, result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "고양이 합성에 실패했습니다.",
      });
    }
  });

  app.post("/api/personas/:catId/evolution", async (req, res) => {
    try {
      const actor = resolveActorOrReject(req, res, req.body?.username);
      if (actor === null) return;
      const result = store().evolveCat(actor, req.params.catId);
      await replyMutation(res, result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "고양이 진화에 실패했습니다.",
      });
    }
  });

  app.post("/api/easter-egg/long-cat", async (req, res) => {
    try {
      const actor = resolveActorOrReject(req, res, req.body?.username);
      if (actor === null) return;
      const result = store().claimLongCatEasterEgg(actor);
      await replyMutation(res, result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "이스터에그 처리에 실패했습니다.",
      });
    }
  });

  // 4. Point Shop & Pet Adoption Drop (Sell)
  app.post("/api/shops/backgrounds", async (req, res) => {
    try {
      const { username, backgroundId } = req.body ?? {};
      const actor = resolveActorOrReject(req, res, username);
      if (actor === null) return;
      const user = store().buyBackground(actor, String(backgroundId ?? ""));
      await replyMutation(res, { user });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "배경 구매에 실패했습니다.",
      });
    }
  });

  app.put("/api/users/backgrounds", async (req, res) => {
    try {
      const { username, backgroundId } = req.body ?? {};
      const actor = resolveActorOrReject(req, res, username);
      if (actor === null) return;
      const user = store().equipBackground(actor, String(backgroundId ?? ""));
      await replyMutation(res, { user });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "배경 장착에 실패했습니다.",
      });
    }
  });

  app.post("/api/shops/items", async (req, res) => {
    try {
      const { username, itemId, targetCatId } = req.body ?? {};
      const actor = resolveActorOrReject(req, res, username);
      if (actor === null) return;
      const result = store().buyShopItem(
        actor,
        String(itemId ?? ""),
        targetCatId ? String(targetCatId) : undefined
      );
      await replyMutation(res, result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "아이템 구매에 실패했습니다.",
      });
    }
  });

  app.post("/api/shops/drop/:catId", async (req, res) => {
    try {
      const actor = resolveActorOrReject(req, res, req.body?.username);
      if (actor === null) return;
      const result = store().dropCatForPoints(actor, req.params.catId);
      await replyMutation(res, result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "분양 보내기에 실패했습니다.",
      });
    }
  });

  // 5. P2P Cat Auction Market
  app.get("/api/auctions/products", (req, res) => {
    const state =
      req.query.state === "SOLD_OUT" || req.query.state === "ALL"
        ? req.query.state
        : "ON_SALE";
    const orderType =
      req.query.orderType === "PRICE" ||
      req.query.orderType === "LEVEL" ||
      req.query.orderType === "SOLD_AT"
        ? req.query.orderType
        : "CREATED_AT";
    const sortDirection = req.query.sortDirection === "ASC" ? "ASC" : "DESC";
    const personaType =
      typeof req.query.personaType === "string" ? req.query.personaType : "ALL";

    res.json({
      products: store().getAuctions({
        state,
        personaType,
        orderType,
        sortDirection,
      }),
    });
  });

  app.post("/api/auctions/products", async (req, res) => {
    try {
      const { username, catId, price } = req.body ?? {};
      const actor = resolveActorOrReject(req, res, username);
      if (actor === null) return;
      const result = store().listCatOnAuction(
        actor,
        String(catId ?? ""),
        Number(price)
      );
      await replyMutation(res, result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "경매 등록에 실패했습니다.",
      });
    }
  });

  app.post("/api/auctions/products/:productId/buy", async (req, res) => {
    try {
      const actor = resolveActorOrReject(req, res, req.body?.username);
      if (actor === null) return;
      const result = store().buyAuctionProduct(actor, req.params.productId);
      await replyMutation(res, result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "경매 구매에 실패했습니다.",
      });
    }
  });

  app.delete("/api/auctions/products/:productId", async (req, res) => {
    try {
      const fallback =
        typeof req.query.username === "string"
          ? req.query.username
          : String(req.body?.username ?? "");
      const actor = resolveActorOrReject(req, res, fallback);
      if (actor === null) return;
      const result = store().cancelAuctionProduct(actor, req.params.productId);
      await replyMutation(res, result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "경매 취소에 실패했습니다.",
      });
    }
  });

  // 6. Cat Guilds
  app.get("/api/guilds", (_req, res) => {
    res.json({ guilds: store().getGuilds() });
  });

  app.post("/api/guilds", async (req, res) => {
    try {
      const { username, title, body, guildIcon, farmType, catId } =
        req.body ?? {};
      const actor = resolveActorOrReject(req, res, username);
      if (actor === null) return;
      const result = store().createGuild({
        username: actor,
        title: String(title ?? ""),
        body: String(body ?? ""),
        guildIcon: String(guildIcon ?? ""),
        farmType: String(farmType ?? "TWILIGHT_CLOUD"),
        catId: String(catId ?? ""),
      });
      await replyMutation(res, { ...result, guilds: store().getGuilds() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "길드 창설에 실패했습니다.",
      });
    }
  });

  app.post("/api/guilds/:guildId/join", async (req, res) => {
    try {
      const { username, catId } = req.body ?? {};
      const actor = resolveActorOrReject(req, res, username);
      if (actor === null) return;
      const result = store().joinGuild(
        actor,
        req.params.guildId,
        String(catId ?? "")
      );
      await replyMutation(res, { ...result, guilds: store().getGuilds() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "길드 가입에 실패했습니다.",
      });
    }
  });

  app.post("/api/guilds/leave", async (req, res) => {
    try {
      const actor = resolveActorOrReject(req, res, req.body?.username);
      if (actor === null) return;
      const user = store().leaveGuild(actor);
      await replyMutation(res, { user, guilds: store().getGuilds() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "길드 탈퇴에 실패했습니다.",
      });
    }
  });

  // 7. Minigame Arcade Rewards & Rankings
  app.post("/api/minigames/start", async (req,res) => {
    const actor = resolveActorOrReject(req,res,req.body?.username);
    if (actor === null) return;
    try {
      await replyMutation(res,store().startMinigame(actor,req.body?.gameId));
    } catch (err) {
      res.status(400).json({error: err instanceof Error ? err.message : "게임 시작 실패"});
    }
  });
  app.post("/api/minigames/reward", async (req, res) => {
    try {
      const { username, gameId, runId, inputs } = req.body ?? {};
      const actor = resolveActorOrReject(req, res, username);
      if (actor === null) return;
      if (typeof gameId !== "string" || !gameId.trim()) {
        res.status(400).json({ error: "게임을 선택해 주세요." });
        return;
      }
      const result = store().submitMinigameResult(actor, gameId.trim(), runId, inputs);
      await replyMutation(res, result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "미니게임 보상 정산에 실패했습니다.",
      });
    }
  });

  app.get("/api/ranks", (req, res) => {
    const type =
      req.query.type === "WEEKLY_GUILD_CONTRIBUTIONS"
        ? "WEEKLY_GUILD_CONTRIBUTIONS"
        : "WEEKLY_USER_CONTRIBUTIONS";
    res.json(store().getRankings(type));
  });

  // 8. Dynamic GitHub README Animated SVG Badge Renderers (Line Mode, Farm Mode, Guild Mode, Solo Sprite)
  const sendSvg = (res: express.Response, svg: string) => {
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader(
      "Cache-Control",
      "no-cache, no-store, max-age=0, must-revalidate"
    );
    res.send(svg);
  };

  app.get("/api/render/persona/:type", (req, res) => {
    const size = Number(req.query.size) || 128;
    sendSvg(res, renderStandaloneCatSvg(req.params.type, size));
  });

  async function pickRenderUser(req: express.Request, rawUsername: string) {
    const storeUser = store().getUser(rawUsername);
    const normalizedReq = rawUsername.trim().replace(/^@/, "").toLowerCase();
    const urlSnap =
      typeof req.query.s === "string"
        ? decodeRenderSnapshot(req.query.s)
        : null;
    const cookies = parseCookies(req);
    const cookieSnap = decodeProfileSnapshot(cookies[PROFILE_COOKIE_NAME]);

    let best = storeUser;
    for (const candidate of [urlSnap, cookieSnap]) {
      if (
        candidate &&
        candidate.username.toLowerCase() === normalizedReq &&
        (!best || (candidate.revision ?? 0) >= (best.revision ?? 0))
      ) {
        best = candidate;
      }
    }
    if (best) return best;
    return await store().resolveRenderUser(rawUsername);
  }

  app.get("/api/render/line/:username", async (req, res) => {
    try {
      const user = await pickRenderUser(req, req.params.username);
      const petId = typeof req.query.petId === "string" ? req.query.petId : "";
      const selectedCat =
        user.cats.find((c) => c.id === petId) ??
        user.cats.find((c) => c.visible) ??
        user.cats[0];
      const width = Number(req.query.width) || 600;
      const height = Number(req.query.height) || 110;
      const showLabel = req.query.label !== "false";

      sendSvg(
        res,
        renderLineModeSvg({
          username: user.username,
          cat: selectedCat,
          width,
          height,
          showLabel,
        })
      );
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "배지 렌더링 요청이 올바르지 않습니다.",
      });
    }
  });

  app.get("/api/render/farm/:username", async (req, res) => {
    try {
      const user = await pickRenderUser(req, req.params.username);
      const themeOverride =
        typeof req.query.theme === "string" && req.query.theme.length > 0
          ? req.query.theme
          : user.equippedBackground;

      sendSvg(
        res,
        renderFarmModeSvg({
          username: user.username,
          contributions: user.contributions,
          points: user.points,
          backgroundId: themeOverride,
          cats: user.cats,
        })
      );
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "배지 렌더링 요청이 올바르지 않습니다.",
      });
    }
  });

  app.get("/api/render/guild/:guildId", (req, res) => {
    const guild = store().getGuildById(req.params.guildId);
    if (!guild) {
      res.status(404).send("Guild not found");
      return;
    }
    const guildCats: OwnedCatView[] = guild.members.map((m) => ({
      id: m.catId,
      type: m.catType,
      level: m.catLevel,
      exp: 0,
      visible: true,
      dropRate: "1%",
      grade: "DEFAULT",
      acquiredAt: guild.createdAt,
    }));
    sendSvg(
      res,
      renderFarmModeSvg({
        username: guild.leaderUsername,
        contributions: guild.totalContributions,
        backgroundId: guild.farmType,
        cats: guildCats,
        guildTitle: guild.title,
      })
    );
  });

  // Serve built SPA if dist exists
  const resolvedDist = distDir ?? path.resolve(process.cwd(), "dist");
  if (fs.existsSync(path.join(resolvedDist, "index.html"))) {
    app.use(express.static(resolvedDist));
    app.get("/{*splat}", (req, res, next) => {
      if (req.path.startsWith("/api/")) {
        next();
        return;
      }
      res.sendFile(path.join(resolvedDist, "index.html"));
    });
  }

  return app;
}
