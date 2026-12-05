import express from "express";
import cors from "cors";
import path from "node:path";
import fs from "node:fs";
import { GitGlowStore } from "./store.js";
import {
  OwnedCatView,
  renderFarmModeSvg,
  renderLineModeSvg,
  renderStandaloneCatSvg,
} from "../shared/catSvg.js";

export function createApp(store: GitGlowStore, distDir?: string) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // 1. Metadata, Catalog & Global Statistics
  app.get("/api/bootstrap", (req, res) => {
    const username = typeof req.query.username === "string" ? req.query.username : "";
    const user = username ? store.getUser(username) : null;
    res.json({
      statistics: store.getStatistics(),
      catalog: store.getCatalogBundle(),
      rankingsUser: store.getRankings("WEEKLY_USER_CONTRIBUTIONS"),
      rankingsGuild: store.getRankings("WEEKLY_GUILD_CONTRIBUTIONS"),
      guilds: store.getGuilds(),
      auctions: store.getAuctions({ state: "ON_SALE" }),
      user,
    });
  });

  app.get("/api/users/:username", (req, res) => {
    const user = store.getUser(req.params.username);
    if (!user) {
      res.status(404).json({ error: "유저를 찾을 수 없습니다." });
      return;
    }
    res.json({ user });
  });

  // 2. GitHub Sync & 30-Commit Pet Spawner
  app.post("/api/users/sync", async (req, res) => {
    try {
      const { username, simulateCommitsDelta, skipNetwork } = req.body ?? {};
      const result = await store.syncGitHubUser(String(username ?? ""), {
        simulateCommitsDelta:
          typeof simulateCommitsDelta === "number"
            ? simulateCommitsDelta
            : undefined,
        skipNetwork: Boolean(skipNetwork),
      });
      res.json({
        ...result,
        statistics: store.getStatistics(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "동기화에 실패했습니다.",
      });
    }
  });

  // 3. Cat Gacha & Raising (Visibility, Groom, Merge, Evolution)
  app.post("/api/gotchas", (req, res) => {
    try {
      const { username, count } = req.body ?? {};
      const pullCount = count === 5 ? 5 : 1;
      const result = store.pullGacha(String(username ?? ""), pullCount);
      res.json({
        ...result,
        statistics: store.getStatistics(),
      });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "뽑기에 실패했습니다.",
      });
    }
  });

  app.post("/api/cats/:catId/visibility", (req, res) => {
    try {
      const user = store.toggleCatVisibility(
        String(req.body?.username ?? ""),
        req.params.catId
      );
      res.json({ user });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "배치 변경에 실패했습니다.",
      });
    }
  });

  app.post("/api/cats/:catId/groom", (req, res) => {
    try {
      const user = store.groomCat(
        String(req.body?.username ?? ""),
        req.params.catId
      );
      res.json({ user });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "간식 주기에 실패했습니다.",
      });
    }
  });

  app.put("/api/personas/merges", (req, res) => {
    try {
      const { username, increasePersonaId, deletePersonaIds } = req.body ?? {};
      const result = store.mergeCats(
        String(username ?? ""),
        String(increasePersonaId ?? ""),
        Array.isArray(deletePersonaIds) ? deletePersonaIds.map(String) : []
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "고양이 합성에 실패했습니다.",
      });
    }
  });

  app.post("/api/personas/:catId/evolution", (req, res) => {
    try {
      const result = store.evolveCat(
        String(req.body?.username ?? ""),
        req.params.catId
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "고양이 진화에 실패했습니다.",
      });
    }
  });

  // 4. Point Shop & Pet Adoption Drop (Sell)
  app.post("/api/shops/backgrounds", (req, res) => {
    try {
      const { username, backgroundId } = req.body ?? {};
      const user = store.buyBackground(
        String(username ?? ""),
        String(backgroundId ?? "")
      );
      res.json({ user });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "배경 구매에 실패했습니다.",
      });
    }
  });

  app.put("/api/users/backgrounds", (req, res) => {
    try {
      const { username, backgroundId } = req.body ?? {};
      const user = store.equipBackground(
        String(username ?? ""),
        String(backgroundId ?? "")
      );
      res.json({ user });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "배경 장착에 실패했습니다.",
      });
    }
  });

  app.post("/api/shops/items", (req, res) => {
    try {
      const { username, itemId, targetCatId } = req.body ?? {};
      const result = store.buyShopItem(
        String(username ?? ""),
        String(itemId ?? ""),
        targetCatId ? String(targetCatId) : undefined
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "아이템 구매에 실패했습니다.",
      });
    }
  });

  app.post("/api/shops/drop/:catId", (req, res) => {
    try {
      const result = store.dropCatForPoints(
        String(req.body?.username ?? ""),
        req.params.catId
      );
      res.json(result);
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
      products: store.getAuctions({
        state,
        personaType,
        orderType,
        sortDirection,
      }),
    });
  });

  app.post("/api/auctions/products", (req, res) => {
    try {
      const { username, catId, price } = req.body ?? {};
      const result = store.listCatOnAuction(
        String(username ?? ""),
        String(catId ?? ""),
        Number(price)
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "경매 등록에 실패했습니다.",
      });
    }
  });

  app.post("/api/auctions/products/:productId/buy", (req, res) => {
    try {
      const result = store.buyAuctionProduct(
        String(req.body?.username ?? ""),
        req.params.productId
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "경매 구매에 실패했습니다.",
      });
    }
  });

  app.delete("/api/auctions/products/:productId", (req, res) => {
    try {
      const username =
        typeof req.query.username === "string"
          ? req.query.username
          : String(req.body?.username ?? "");
      const result = store.cancelAuctionProduct(username, req.params.productId);
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "경매 취소에 실패했습니다.",
      });
    }
  });

  // 6. Cat Guilds
  app.get("/api/guilds", (_req, res) => {
    res.json({ guilds: store.getGuilds() });
  });

  app.post("/api/guilds", (req, res) => {
    try {
      const { username, title, body, guildIcon, farmType, catId } =
        req.body ?? {};
      const result = store.createGuild({
        username: String(username ?? ""),
        title: String(title ?? ""),
        body: String(body ?? ""),
        guildIcon: String(guildIcon ?? ""),
        farmType: String(farmType ?? "TWILIGHT_CLOUD"),
        catId: String(catId ?? ""),
      });
      res.json({ ...result, guilds: store.getGuilds() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "길드 창설에 실패했습니다.",
      });
    }
  });

  app.post("/api/guilds/:guildId/join", (req, res) => {
    try {
      const { username, catId } = req.body ?? {};
      const result = store.joinGuild(
        String(username ?? ""),
        req.params.guildId,
        String(catId ?? "")
      );
      res.json({ ...result, guilds: store.getGuilds() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "길드 가입에 실패했습니다.",
      });
    }
  });

  app.post("/api/guilds/leave", (req, res) => {
    try {
      const user = store.leaveGuild(String(req.body?.username ?? ""));
      res.json({ user, guilds: store.getGuilds() });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "길드 탈퇴에 실패했습니다.",
      });
    }
  });

  // 7. Daily Dev OX Quiz & Rankings
  app.post("/api/quizs/:quizId/answer", (req, res) => {
    try {
      const { username, answer } = req.body ?? {};
      if (answer !== "YES" && answer !== "NO") {
        res.status(400).json({ error: "YES 또는 NO로 응답해 주세요." });
        return;
      }
      const result = store.submitQuizAnswer(
        String(username ?? ""),
        req.params.quizId,
        answer
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : "퀴즈 채점에 실패했습니다.",
      });
    }
  });

  app.get("/api/ranks", (req, res) => {
    const type =
      req.query.type === "WEEKLY_GUILD_CONTRIBUTIONS"
        ? "WEEKLY_GUILD_CONTRIBUTIONS"
        : "WEEKLY_USER_CONTRIBUTIONS";
    res.json(store.getRankings(type));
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

  app.get("/api/render/line/:username", (req, res) => {
    try {
      const user = store.getOrEnsureRenderUser(req.params.username);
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

  app.get("/api/render/farm/:username", (req, res) => {
    try {
      const user = store.getOrEnsureRenderUser(req.params.username);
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
    const guild = store.getGuildById(req.params.guildId);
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
