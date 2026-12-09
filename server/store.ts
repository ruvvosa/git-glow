import { replay } from "../shared/arcade.js";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import {
  BACKGROUND_BY_ID,
  CAT_BY_TYPE,
  CAT_CATALOG,
  FARM_BACKGROUNDS,
  MINIGAME_BY_ID,
  MINIGAME_CATALOG,
  MINIGAME_DAILY_POINT_CAP,
  SHOP_ITEMS,
  computeCatTier,
  rollWeightedCat,
  type MinigameId,
} from "../shared/cats.js";
import { OwnedCatView } from "../shared/catSvg.js";
import {
  isRemoteKvConfigured,
  loadRemoteDatabase,
  saveRemoteDatabase,
} from "./kv.js";

export interface MinigameUserProgress {
  dailyDate: string;
  dailyPointsEarned: number;
  dailyPlays: number;
  lastPlayedAtMs?: number;
  clearedGameIds: MinigameId[];
  bestScores: Partial<Record<MinigameId, number>>;
}

export interface UserProfile {
  username: string;
  revision?: number;
  avatarUrl: string;
  bio: string;
  contributions: number;
  weeklyContributions: number;
  claimedMilestones: number;
  points: number;
  equippedBackground: string;
  ownedBackgrounds: string[];
  cats: OwnedCatView[];
  solvedQuizIds: string[];
  minigame?: MinigameUserProgress;
  prismRewardClaimed: boolean;
  joinedGuildId: string | null;
  guildCatId: string | null;
  lastSyncedAt: string;
}

export interface AuctionProduct {
  id: string;
  sellerUsername: string;
  cat: OwnedCatView;
  price: number;
  paymentState: "ON_SALE" | "SOLD_OUT";
  createdAt: string;
  receipt: {
    buyerUsername: string;
    soldAt: string;
  } | null;
}

export interface GuildMember {
  username: string;
  contributions: number;
  catId: string;
  catType: string;
  catLevel: number;
}

export interface CatGuild {
  id: string;
  title: string;
  body: string;
  guildIcon: string;
  farmType: string;
  leaderUsername: string;
  autoJoin: boolean;
  members: GuildMember[];
  createdAt: string;
}

export interface RankWinner {
  rank: number;
  rankType: "User" | "Guild";
  name: string;
  prize: number;
  catType: string;
}

type Receipt = Omit<ReturnType<GitGlowStore["submitMinigameResult"]>, "user">;
interface ArcadeRun { owner: string; gameId: MinigameId; seed: number; started: number; receipt?: Receipt }

export interface DatabaseSchema {
  storageRevision?: string;
  runs?: Record<string, ArcadeRun>;
  users: Record<string, UserProfile>;
  auctions: AuctionProduct[];
  guilds: CatGuild[];
  lastWeekWinners: RankWinner[];
}

/** GitHub login rules: alphanumeric or single hyphens, no leading/trailing hyphen, max 39 chars. */
export const GITHUB_USERNAME_PATTERN =
  /^[A-Za-z0-9](?:[A-Za-z0-9]|-(?=[A-Za-z0-9])){0,38}$/;

/** Legacy persisted keys may contain underscores/dots from pre-rollout data, but never path/control/markup chars. */
const SAFE_LEGACY_KEY_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

const SEED_USERNAMES = new Set([
  "nyan-architect",
  "calico-hacker",
  "tuxedo-reviewer",
  "munchkin-ui",
  "siamese-ops",
]);

function uid(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(5).toString("hex")}`;
}

export function getKstDateString(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function cloneMinigameProgress(
  mg: MinigameUserProgress | undefined
): MinigameUserProgress | undefined {
  if (!mg) return undefined;
  return {
    dailyDate: String(mg.dailyDate || ""),
    dailyPointsEarned: Math.max(0, Number(mg.dailyPointsEarned) || 0),
    dailyPlays: Math.max(0, Number(mg.dailyPlays) || 0),
    lastPlayedAtMs:
      typeof mg.lastPlayedAtMs === "number" ? mg.lastPlayedAtMs : undefined,
    clearedGameIds: Array.isArray(mg.clearedGameIds)
      ? mg.clearedGameIds.filter((id): id is MinigameId => Object.hasOwn(MINIGAME_BY_ID, id))
      : [],
    bestScores: mg.bestScores ? { ...mg.bestScores } : {},
  };
}

function createSeededRng(seedStr: string): () => number {
  let counter = 0;
  return () => {
    const hash = crypto
      .createHash("sha256")
      .update(`${seedStr}:${counter++}`)
      .digest();
    return hash.readUInt32BE(0) / 4294967296;
  };
}

function seededMilestoneCatId(usernameKey: string, milestoneNo: number): string {
  const hex = crypto
    .createHash("sha256")
    .update(`gitcat:milestone:${usernameKey}:${milestoneNo}`)
    .digest("hex")
    .slice(0, 10);
  return `cat_${hex}`;
}

function makeCat(
  type: string,
  level = 1,
  visible = true,
  acquiredAt = new Date().toISOString()
): OwnedCatView {
  const species = CAT_BY_TYPE[type] ?? CAT_CATALOG[0];
  return {
    id: uid("cat"),
    type: species.type,
    level,
    exp: 0,
    visible,
    dropRate: species.dropRate,
    grade: species.grade,
    acquiredAt,
  };
}

function createInitialSeed(): DatabaseSchema {
  const now = new Date().toISOString();

  const seedUsers: UserProfile[] = [
    {
      username: "nyan-architect",
      avatarUrl: "https://avatars.githubusercontent.com/u/583231?v=4",
      bio: "Building purr-fect distributed systems",
      contributions: 1420,
      weeklyContributions: 138,
      claimedMilestones: 47,
      points: 8400,
      equippedBackground: "TWILIGHT_CLOUD",
      ownedBackgrounds: ["TWILIGHT_CLOUD", "NEON_ROOFTOP", "SAKURA_GARDEN"],
      cats: [
        makeCat("CELESTIAL_LION_CAT", 18, true, now),
        makeCat("NEBULA_SPACE_CAT", 12, true, now),
        makeCat("RUSSIAN_BLUE_TS", 9, true, now),
        makeCat("CHEESE_CAT", 7, true, now),
      ],
      solvedQuizIds: ["q1", "q2"],
      prismRewardClaimed: false,
      joinedGuildId: "guild_twilight",
      guildCatId: null,
      lastSyncedAt: now,
    },
    {
      username: "calico-hacker",
      avatarUrl: "https://avatars.githubusercontent.com/u/9919?v=4",
      bio: "Rust & WebAssembly cat enthusiast",
      contributions: 1090,
      weeklyContributions: 112,
      claimedMilestones: 36,
      points: 6150,
      equippedBackground: "SAKURA_GARDEN",
      ownedBackgrounds: ["TWILIGHT_CLOUD", "SAKURA_GARDEN"],
      cats: [
        makeCat("ROYAL_PERSIAN_KING", 14, true, now),
        makeCat("BENGAL_RUST", 11, true, now),
        makeCat("CALICO_CAT", 8, true, now),
      ],
      solvedQuizIds: ["q1"],
      prismRewardClaimed: false,
      joinedGuildId: "guild_twilight",
      guildCatId: null,
      lastSyncedAt: now,
    },
    {
      username: "tuxedo-reviewer",
      avatarUrl: "https://avatars.githubusercontent.com/u/1024025?v=4",
      bio: "Zero-warning TypeScript & Midnight Catnip",
      contributions: 940,
      weeklyContributions: 96,
      claimedMilestones: 31,
      points: 5300,
      equippedBackground: "PARCHMENT_LIBRARY",
      ownedBackgrounds: ["TWILIGHT_CLOUD", "PARCHMENT_LIBRARY"],
      cats: [
        makeCat("CYBER_NEON_CAT", 15, true, now),
        makeCat("TUXEDO_CAT", 10, true, now),
        makeCat("ODD_EYE_WHITE", 7, true, now),
      ],
      solvedQuizIds: [],
      prismRewardClaimed: false,
      joinedGuildId: "guild_parchment",
      guildCatId: null,
      lastSyncedAt: now,
    },
    {
      username: "munchkin-ui",
      avatarUrl: "https://avatars.githubusercontent.com/u/69631?v=4",
      bio: "Design tokens & pixel cat animations",
      contributions: 785,
      weeklyContributions: 84,
      claimedMilestones: 26,
      points: 4200,
      equippedBackground: "MINT_MEADOW",
      ownedBackgrounds: ["TWILIGHT_CLOUD", "MINT_MEADOW"],
      cats: [
        makeCat("SAKURA_MUNCHKIN", 9, true, now),
        makeCat("CREAM_LOAF_CAT", 6, true, now),
      ],
      solvedQuizIds: [],
      prismRewardClaimed: false,
      joinedGuildId: "guild_parchment",
      guildCatId: null,
      lastSyncedAt: now,
    },
    {
      username: "siamese-ops",
      avatarUrl: "https://avatars.githubusercontent.com/u/1342004?v=4",
      bio: "Observability & 9-lives uptime",
      contributions: 650,
      weeklyContributions: 71,
      claimedMilestones: 21,
      points: 3900,
      equippedBackground: "NEON_ROOFTOP",
      ownedBackgrounds: ["TWILIGHT_CLOUD", "NEON_ROOFTOP"],
      cats: [
        makeCat("BLACK_WITCH_CAT", 8, true, now),
        makeCat("SIAMESE_CAT", 6, true, now),
      ],
      solvedQuizIds: [],
      prismRewardClaimed: false,
      joinedGuildId: null,
      guildCatId: null,
      lastSyncedAt: now,
    },
  ];

  seedUsers[0].guildCatId = seedUsers[0].cats[0].id;
  seedUsers[1].guildCatId = seedUsers[1].cats[0].id;
  seedUsers[2].guildCatId = seedUsers[2].cats[0].id;
  seedUsers[3].guildCatId = seedUsers[3].cats[0].id;

  const usersMap: Record<string, UserProfile> = {};
  for (const u of seedUsers) {
    usersMap[u.username.toLowerCase()] = u;
  }

  const guilds: CatGuild[] = [
    {
      id: "guild_twilight",
      title: "트와일라잇 야근냥 연맹",
      body: "밤하늘 별빛 아래 매일 커밋하고 희귀 고양이를 함께 키우는 메인 길드입니다.",
      guildIcon: "NEBULA_SPACE_CAT",
      farmType: "TWILIGHT_CLOUD",
      leaderUsername: "nyan-architect",
      autoJoin: true,
      members: [
        {
          username: "nyan-architect",
          contributions: 138,
          catId: seedUsers[0].cats[0].id,
          catType: "CELESTIAL_LION_CAT",
          catLevel: 18,
        },
        {
          username: "calico-hacker",
          contributions: 112,
          catId: seedUsers[1].cats[0].id,
          catType: "ROYAL_PERSIAN_KING",
          catLevel: 14,
        },
      ],
      createdAt: now,
    },
    {
      id: "guild_parchment",
      title: "양피지 식빵 굽는 도서관",
      body: "문서화와 클린 코드를 사랑하는 온순한 고양이 집사 모임",
      guildIcon: "CREAM_LOAF_CAT",
      farmType: "PARCHMENT_LIBRARY",
      leaderUsername: "tuxedo-reviewer",
      autoJoin: true,
      members: [
        {
          username: "tuxedo-reviewer",
          contributions: 96,
          catId: seedUsers[2].cats[0].id,
          catType: "CYBER_NEON_CAT",
          catLevel: 15,
        },
        {
          username: "munchkin-ui",
          contributions: 84,
          catId: seedUsers[3].cats[0].id,
          catType: "SAKURA_MUNCHKIN",
          catLevel: 9,
        },
      ],
      createdAt: now,
    },
  ];

  const auctions: AuctionProduct[] = [
    {
      id: "auc_seed_1",
      sellerUsername: "nyan-architect",
      cat: makeCat("ODD_EYE_WHITE", 6, false, now),
      price: 1150,
      paymentState: "ON_SALE",
      createdAt: new Date(Date.now() - 3600_000 * 5).toISOString(),
      receipt: null,
    },
    {
      id: "auc_seed_2",
      sellerUsername: "calico-hacker",
      cat: makeCat("RUSSIAN_BLUE_TS", 8, false, now),
      price: 1350,
      paymentState: "ON_SALE",
      createdAt: new Date(Date.now() - 3600_000 * 3).toISOString(),
      receipt: null,
    },
    {
      id: "auc_seed_3",
      sellerUsername: "tuxedo-reviewer",
      cat: makeCat("BLACK_WITCH_CAT", 9, false, now),
      price: 1480,
      paymentState: "ON_SALE",
      createdAt: new Date(Date.now() - 3600_000 * 2).toISOString(),
      receipt: null,
    },
    {
      id: "auc_seed_4",
      sellerUsername: "siamese-ops",
      cat: makeCat("NEBULA_SPACE_CAT", 5, false, now),
      price: 2400,
      paymentState: "ON_SALE",
      createdAt: new Date(Date.now() - 3600_000 * 1).toISOString(),
      receipt: null,
    },
    {
      id: "auc_hist_1",
      sellerUsername: "munchkin-ui",
      cat: makeCat("SAKURA_MUNCHKIN", 7, false, now),
      price: 980,
      paymentState: "SOLD_OUT",
      createdAt: new Date(Date.now() - 3600_000 * 18).toISOString(),
      receipt: {
        buyerUsername: "nyan-architect",
        soldAt: new Date(Date.now() - 3600_000 * 12).toISOString(),
      },
    },
  ];

  const lastWeekWinners: RankWinner[] = [
    {
      rank: 1,
      rankType: "User",
      name: "nyan-architect",
      prize: 10000,
      catType: "CELESTIAL_LION_CAT",
    },
    {
      rank: 1,
      rankType: "Guild",
      name: "트와일라잇 야근냥 연맹",
      prize: 10000,
      catType: "NEBULA_SPACE_CAT",
    },
    {
      rank: 2,
      rankType: "User",
      name: "calico-hacker",
      prize: 5000,
      catType: "ROYAL_PERSIAN_KING",
    },
  ];

  return {
    users: usersMap,
    auctions,
    guilds,
    lastWeekWinners,
  };
}

export class GitGlowStore {
  private dbPath: string | null;
  private data: DatabaseSchema;
  private remoteEnabled: boolean;
  private baseline: string;
  private remoteRevision: string | null | undefined;
  private dirtyRemote = false;

  constructor(dbPath: string | null = null, snapshot?: string) {
    this.dbPath = dbPath;
    this.remoteEnabled = Boolean(dbPath) && isRemoteKvConfigured();
    this.data = snapshot ? JSON.parse(snapshot) : dbPath && fs.existsSync(dbPath)
      ? JSON.parse(fs.readFileSync(dbPath, "utf8")) : createInitialSeed();
    this.baseline = JSON.stringify(this.data);
    if (dbPath && !this.remoteEnabled && !fs.existsSync(dbPath)) {
      this.saveLocal(true);
      this.baseline = JSON.stringify(this.data);
    }
  }

  // Each remote request edits its own snapshot until Redis acknowledges the CAS.
  forkRemoteRequest() {
    if (!this.remoteEnabled) return null;
    const fork = new GitGlowStore(null,this.baseline);
    fork.remoteEnabled = true;

    return fork;
  }

  private saveLocal(initial = false) {
    const file = this.dbPath!;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const lock = file + ".lock";
    const fd = fs.openSync(lock, "wx");
    const tmp = file + "." + crypto.randomUUID();
    try {
      if (fs.existsSync(file)) {
        const disk: DatabaseSchema = JSON.parse(fs.readFileSync(file, "utf8"));
        if (initial || disk.storageRevision !== this.data.storageRevision) {
          this.data = disk;
          this.baseline = JSON.stringify(disk);
          if (initial) return;
          throw new Error("저장 충돌이 발생했습니다. 다시 시도해 주세요.");
        }
      }
      this.data.storageRevision = crypto.randomUUID();
      fs.writeFileSync(tmp, JSON.stringify(this.data), "utf8");
      fs.renameSync(tmp, file);
    } finally {
      fs.rmSync(tmp, {force:true});
      fs.closeSync(fd);
      fs.unlinkSync(lock);
    }
  }

  private persist(): void {
    if (this.remoteEnabled) { this.dirtyRemote = true; return; }
    if (!this.dbPath) return;
    try {
      this.saveLocal();
      this.baseline = JSON.stringify(this.data);
    } catch (err) {
      this.data = JSON.parse(this.baseline);
      throw err;
    }
  }

  private healGhostGuild(user: UserProfile): boolean {
    if (
      user.joinedGuildId &&
      !this.data.guilds.some((g) => g.id === user.joinedGuildId)
    ) {
      user.joinedGuildId = null;
      user.guildCatId = null;
      return true;
    }
    return false;
  }

  async syncFromRemote(_force = false): Promise<void> {
    if (!this.remoteEnabled || this.dirtyRemote) return;
    const remote = await loadRemoteDatabase();
    this.remoteRevision = remote ? remote.storageRevision ?? "legacy" : null;
    this.data = remote ?? this.data;
    this.baseline = JSON.stringify(this.data);
  }

  async flushRemote(): Promise<void> {
    if (!this.dirtyRemote) return;
    this.data.storageRevision = crypto.randomUUID();
    const ok = this.remoteRevision !== undefined && await saveRemoteDatabase(this.data, this.remoteRevision);
    this.dirtyRemote = false;
    if (!ok) {
      this.data = JSON.parse(this.baseline);
      throw new Error("저장하지 못했습니다. 다시 시도해 주세요.");
    }
    this.remoteRevision = this.data.storageRevision;
    this.baseline = JSON.stringify(this.data);
  }

  private normalizeKey(username: string): string {
    return username.trim().replace(/^@/, "").toLowerCase();
  }

  private bumpUser(user: UserProfile): void {
    user.revision = (user.revision ?? 0) + 1;
  }

  restoreUserSnapshot(snapshot: UserProfile): void {
    const key = this.normalizeKey(snapshot.username);
    if (!key) return;
    const existing = this.data.users[key];
    const incomingRev = snapshot.revision ?? 1;
    const currentRev = existing?.revision ?? 0;
    if (!existing || currentRev < incomingRev) {
      const nextUser: UserProfile = {
        ...snapshot,
        revision: incomingRev,
        ownedBackgrounds: [...snapshot.ownedBackgrounds],
        solvedQuizIds: Array.isArray(snapshot.solvedQuizIds)
          ? [...snapshot.solvedQuizIds]
          : [],
        minigame: cloneMinigameProgress(snapshot.minigame),
        cats: snapshot.cats.map((c) => ({ ...c })),
      };
      this.healGhostGuild(nextUser);
      this.data.users[key] = nextUser;
      this.persist();
    } else if (existing && this.healGhostGuild(existing)) {
      this.persist();
    }
  }

  getStatistics() {
    const users = Object.values(this.data.users);
    const totalAdoptedCats = users.reduce((sum, u) => sum + u.cats.length, 0);
    const activeAuctions = this.data.auctions.filter(
      (a) => a.paymentState === "ON_SALE"
    ).length;
    return {
      userCount: users.length,
      totalAdoptedCats,
      activeAuctions,
      speciesCount: CAT_CATALOG.length,
    };
  }

  private validateUsername(
    rawUsername: string,
    hasExistingProfile: boolean
  ): string {
    const clean = rawUsername.trim().replace(/^@/, "");
    if (!clean) {
      throw new Error("GitHub 아이디를 입력해 주세요.");
    }
    if (hasExistingProfile) {
      if (!SAFE_LEGACY_KEY_PATTERN.test(clean)) {
        throw new Error("올바른 GitHub 아이디 형식이 아닙니다. (영문/숫자/하이픈, 최대 39자)");
      }
      return clean;
    }
    if (!GITHUB_USERNAME_PATTERN.test(clean)) {
      throw new Error("올바른 GitHub 아이디 형식이 아닙니다. (영문/숫자/하이픈, 최대 39자)");
    }
    return clean;
  }

  getUser(username: string): UserProfile | null {
    const key = this.normalizeKey(username);
    const user = Object.hasOwn(this.data.users,key) ? this.data.users[key] : null;
    if (user) {
      this.healGhostGuild(user);
    }
    return user;
  }

  private buildDeterministicRenderUser(
    cleanUsername: string,
    contributions = 60
  ): UserProfile {
    const key = this.normalizeKey(cleanUsername);
    const totalCommits = Math.max(30, contributions);
    const catCount = Math.min(8, Math.max(1, Math.floor(totalCommits / 30)));
    const cats: OwnedCatView[] = [];
    for (let i = 1; i <= catCount; i++) {
      const rng = createSeededRng(`${key}:milestone:${i}`);
      const species = rollWeightedCat(rng);
      const cat = makeCat(species.type, 1, true, "1970-01-01T00:00:00.000Z");
      cat.id = seededMilestoneCatId(key, i);
      cats.push(cat);
    }
    return {
      username: cleanUsername,
      revision: 0,
      avatarUrl: `https://avatars.githubusercontent.com/${encodeURIComponent(cleanUsername)}`,
      bio: "GitCat 고양이 집사",
      contributions: totalCommits,
      weeklyContributions: 18,
      claimedMilestones: Math.floor(totalCommits / 30),
      points: 1800,
      equippedBackground: "TWILIGHT_CLOUD",
      ownedBackgrounds: ["TWILIGHT_CLOUD"],
      cats,
      solvedQuizIds: [],
      prismRewardClaimed: false,
      joinedGuildId: null,
      guildCatId: null,
      lastSyncedAt: new Date(0).toISOString(),
    };
  }

  getOrEnsureRenderUser(username: string): UserProfile {
    const existing = this.getUser(username);
    const clean = this.validateUsername(username, Boolean(existing));
    if (existing) return existing;
    return this.buildDeterministicRenderUser(clean, 60);
  }

  async resolveRenderUser(username: string): Promise<UserProfile> {
    const existing = this.getUser(username);
    const clean = this.validateUsername(username, Boolean(existing));
    if (existing) return existing;

    let contributions = 60;
    if (!process.env.VITEST) {
      try {
        const contribRes = await fetch(
          `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(
            clean
          )}?y=last`,
          { signal: AbortSignal.timeout(2500) }
        );
        if (contribRes.ok) {
          const contribJson = (await contribRes.json()) as {
            total?: { lastYear?: number };
          };
          if (
            typeof contribJson.total?.lastYear === "number" &&
            contribJson.total.lastYear >= 0
          ) {
            contributions = Math.max(30, contribJson.total.lastYear);
          }
        }
      } catch {
        // Offline or timeout fallback stays deterministic below
      }
    }
    return this.buildDeterministicRenderUser(clean, contributions);
  }

  async syncGitHubUser(
    rawUsername: string,
    options: {
      simulateCommitsDelta?: number;
      overrideContributions?: number;
      skipNetwork?: boolean;
      accessToken?: string;
      avatarUrl?: string;
      bio?: string;
    } = {}
  ): Promise<{
    user: UserProfile;
    newlyAdoptedCats: OwnedCatView[];
    earnedPoints: number;
    source: "github-live" | "simulated" | "local-cached";
  }> {
    const existingLookup = this.getUser(rawUsername);
    const cleanUsername = this.validateUsername(
      rawUsername,
      Boolean(existingLookup)
    );
    const key = this.normalizeKey(cleanUsername);
    let existing = this.data.users[key];
    const isNewUser = !existing;

    let fetchedAvatar =
      options.avatarUrl ??
      existing?.avatarUrl ??
      `https://avatars.githubusercontent.com/${encodeURIComponent(cleanUsername)}`;
    let fetchedBio = options.bio ?? existing?.bio ?? "GitCat 고양이 집사";
    let observedContributions = existing?.contributions ?? 0;
    let observedWeekly = existing?.weeklyContributions ?? 12;
    let source: "github-live" | "simulated" | "local-cached" = "local-cached";

    if (typeof options.overrideContributions === "number") {
      observedContributions = Math.max(
        observedContributions,
        options.overrideContributions
      );
      observedWeekly = Math.max(observedWeekly, Math.min(180, Math.round(observedContributions * 0.12)));
      source = "simulated";
    } else if (options.simulateCommitsDelta && options.simulateCommitsDelta > 0) {
      observedContributions += options.simulateCommitsDelta;
      observedWeekly += options.simulateCommitsDelta;
      source = "simulated";
    } else if (!options.skipNetwork) {
      try {
        // 1. Prefer official GitHub GraphQL API when OAuth accessToken is available
        if (options.accessToken) {
          try {
            const gqlRes = await fetch("https://api.github.com/graphql", {
              method: "POST",
              headers: {
                Accept: "application/vnd.github+json",
                Authorization: `Bearer ${options.accessToken}`,
                "Content-Type": "application/json",
                "User-Agent": "git-cat-sanctuary",
              },
              body: JSON.stringify({
                query: `query {
                  viewer {
                    login
                    avatarUrl
                    bio
                    contributionsCollection {
                      contributionCalendar {
                        totalContributions
                        weeks {
                          contributionDays {
                            contributionCount
                          }
                        }
                      }
                    }
                  }
                }`,
              }),
              signal: AbortSignal.timeout(5000),
            });
            if (gqlRes.ok) {
              const gqlJson = (await gqlRes.json()) as {
                data?: {
                  viewer?: {
                    avatarUrl?: string;
                    bio?: string | null;
                    contributionsCollection?: {
                      contributionCalendar?: {
                        totalContributions?: number;
                        weeks?: Array<{
                          contributionDays?: Array<{ contributionCount?: number }>;
                        }>;
                      };
                    };
                  };
                };
              };
              const viewer = gqlJson.data?.viewer;
              const calendar = viewer?.contributionsCollection?.contributionCalendar;
              if (viewer?.avatarUrl) fetchedAvatar = viewer.avatarUrl;
              if (viewer?.bio) fetchedBio = viewer.bio;
              if (typeof calendar?.totalContributions === "number") {
                observedContributions = Math.max(
                  observedContributions,
                  calendar.totalContributions
                );
                const flatDays = (calendar.weeks ?? []).flatMap(
                  (w) => w.contributionDays ?? []
                );
                const recent7 = flatDays
                  .slice(-7)
                  .reduce((s, d) => s + (d.contributionCount ?? 0), 0);
                observedWeekly = Math.max(observedWeekly, recent7);
                source = "github-live";
              }
            }
          } catch {
            // Fall through to public REST + contributions API if GraphQL times out or fails
          }
        }

        // 2. Fallback to public REST + contributions API when unauthenticated or GraphQL skipped
        if (source !== "github-live") {
          let fallbackRepoEstimate = 0;
          const ghRes = await fetch(
            `https://api.github.com/users/${encodeURIComponent(cleanUsername)}`,
            {
              headers: {
                Accept: "application/vnd.github+json",
                "User-Agent": "git-cat-sanctuary",
              },
              signal: AbortSignal.timeout(4500),
            }
          );
          if (ghRes.ok) {
            const profileJson = (await ghRes.json()) as {
              login?: string;
              avatar_url?: string;
              bio?: string | null;
              public_repos?: number;
              followers?: number;
            };
            if (profileJson.avatar_url) fetchedAvatar = profileJson.avatar_url;
            if (profileJson.bio) fetchedBio = profileJson.bio;
            fallbackRepoEstimate =
              (profileJson.public_repos ?? 3) * 24 +
              (profileJson.followers ?? 2) * 3 +
              35;
          }

          const contribRes = await fetch(
            `https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(
              cleanUsername
            )}?y=last`,
            { signal: AbortSignal.timeout(4500) }
          );
          if (contribRes.ok) {
            const contribJson = (await contribRes.json()) as {
              total?: { lastYear?: number };
              contributions?: Array<{ date: string; count: number }>;
            };
            const lastYear = contribJson.total?.lastYear;
            if (typeof lastYear === "number" && lastYear >= 0) {
              observedContributions = Math.max(observedContributions, lastYear);
              if (Array.isArray(contribJson.contributions)) {
                const recent7 = contribJson.contributions
                  .slice(-7)
                  .reduce((s, d) => s + (d.count || 0), 0);
                observedWeekly = Math.max(observedWeekly, recent7);
              }
              source = "github-live";
            }
          } else if (isNewUser && fallbackRepoEstimate > 0) {
            observedContributions = Math.max(
              observedContributions,
              fallbackRepoEstimate
            );
            source = "github-live";
          }
        }
      } catch {
        // Graceful fallback if offline or rate-limited
        if (isNewUser && observedContributions === 0) {
          observedContributions = 60;
          observedWeekly = 15;
        }
      }
    }

    if (isNewUser && observedContributions < 30) {
      observedContributions = Math.max(observedContributions, 30);
    }

    const previousContributions = existing?.contributions ?? 0;
    const previousMilestones = existing?.claimedMilestones ?? 0;

    if (!existing) {
      existing = {
        username: cleanUsername,
        avatarUrl: fetchedAvatar,
        bio: fetchedBio,
        contributions: observedContributions,
        weeklyContributions: Math.max(10, observedWeekly),
        claimedMilestones: 0,
        points: 1800, // Starter welcome points so new users can pull gacha or shop right away!
        equippedBackground: "TWILIGHT_CLOUD",
        ownedBackgrounds: ["TWILIGHT_CLOUD"],
        cats: [],
        solvedQuizIds: [],
        prismRewardClaimed: false,
        joinedGuildId: null,
        guildCatId: null,
        lastSyncedAt: new Date().toISOString(),
      };
      this.data.users[key] = existing;
    } else {
      existing.avatarUrl = fetchedAvatar;
      existing.bio = fetchedBio;
      existing.contributions = observedContributions;
      existing.weeklyContributions = observedWeekly;
      existing.lastSyncedAt = new Date().toISOString();
    }

    // 30 commits = 1 automatic cat adoption (cap initial burst at 8 cats so UI stays snappy while crediting all milestones)
    const targetMilestones = Math.floor(existing.contributions / 30);
    const unpaidMilestones = Math.max(0, targetMilestones - previousMilestones);
    const catsToGrant = Math.min(8, unpaidMilestones);
    const newlyAdoptedCats: OwnedCatView[] = [];

    for (let i = 0; i < catsToGrant; i++) {
      const milestoneNo = previousMilestones + i + 1;
      const rng = createSeededRng(`${key}:milestone:${milestoneNo}`);
      const species = rollWeightedCat(rng);
      const visibleCount = existing.cats.filter((c) => c.visible).length;
      const newCat = makeCat(species.type, 1, visibleCount < 30);
      newCat.id = seededMilestoneCatId(key, milestoneNo);
      if (!existing.cats.some((c) => c.id === newCat.id)) {
        existing.cats.push(newCat);
        newlyAdoptedCats.push(newCat);
      }
    }

    existing.claimedMilestones = Math.max(
      existing.claimedMilestones,
      targetMilestones
    );
    const deltaCommits = Math.max(0, existing.contributions - previousContributions);
    const earnedPoints = isNewUser
      ? 1800 + Math.min(2400, deltaCommits * 10)
      : deltaCommits * 12;
    if (!isNewUser) {
      existing.points += earnedPoints;
    } else {
      existing.points = earnedPoints;
    }

    if (isNewUser || newlyAdoptedCats.length > 0 || earnedPoints > 0 || !existing.revision) {
      this.bumpUser(existing);
    }

    // Sync weekly contributions into any joined guild
    if (existing.joinedGuildId) {
      const guild = this.data.guilds.find((g) => g.id === existing!.joinedGuildId);
      const member = guild?.members.find(
        (m) => this.normalizeKey(m.username) === key
      );
      if (member) {
        member.contributions = existing.weeklyContributions;
      }
    }

    this.persist();
    return {
      user: existing,
      newlyAdoptedCats,
      earnedPoints,
      source,
    };
  }

  pullGacha(username: string, count: 1 | 5): {
    user: UserProfile;
    gotchaResults: Array<{
      cat: OwnedCatView;
      tier: string;
      nameKo: string;
      dropRate: string;
    }>;
    spentPoints: number;
  } {
    const user = this.getUser(username);
    if (!user) throw new Error("먼저 GitHub 계정을 연결해 주세요.");
    const cost = count === 5 ? 2200 : 500;
    if (user.points < cost) {
      throw new Error(`포인트가 부족합니다. (필요: ${cost}P, 보유: ${user.points}P)`);
    }

    user.points -= cost;
    const gotchaResults: Array<{
      cat: OwnedCatView;
      tier: string;
      nameKo: string;
      dropRate: string;
    }> = [];

    let pulledRare = false;
    for (let i = 0; i < count; i++) {
      const forceRare = count === 5 && i === 4 && !pulledRare;
      const species = rollWeightedCat(Math.random, forceRare);
      const tier = computeCatTier(species.dropRate, species.grade);
      if (tier !== "B_MINUS") pulledRare = true;

      const visibleCount = user.cats.filter((c) => c.visible).length;
      const owned = makeCat(species.type, 1, visibleCount < 30);
      user.cats.unshift(owned);
      gotchaResults.push({
        cat: owned,
        tier,
        nameKo: species.nameKo,
        dropRate: species.dropRate,
      });
    }

    this.bumpUser(user);
    this.persist();
    return { user, gotchaResults, spentPoints: cost };
  }

  toggleCatVisibility(username: string, catId: string): UserProfile {
    const user = this.getUser(username);
    if (!user) throw new Error("유저를 찾을 수 없습니다.");
    const target = user.cats.find((c) => c.id === catId);
    if (!target) throw new Error("고양이를 찾을 수 없습니다.");

    if (!target.visible) {
      const currentVisible = user.cats.filter((c) => c.visible).length;
      if (currentVisible >= 30) {
        throw new Error("농장에는 최대 30마리까지만 동시에 배치할 수 있습니다.");
      }
      target.visible = true;
    } else {
      target.visible = false;
    }

    this.bumpUser(user);
    this.persist();
    return user;
  }

  groomCat(username: string, catId: string): UserProfile {
    const user = this.getUser(username);
    if (!user) throw new Error("유저를 찾을 수 없습니다.");
    const cat = user.cats.find((c) => c.id === catId);
    if (!cat) throw new Error("고양이를 찾을 수 없습니다.");
    const cost = 150;
    if (user.points < cost) {
      throw new Error(`츄르 간식 포인트(${cost}P)가 부족합니다.`);
    }
    user.points -= cost;
    cat.level += 1;
    this.bumpUser(user);
    this.syncGuildMemberCat(user, cat);
    this.persist();
    return user;
  }

  mergeCats(
    username: string,
    increasePersonaId: string,
    deletePersonaIds: string[]
  ): { user: UserProfile; upgradedCat: OwnedCatView; gainedLevels: number } {
    const user = this.getUser(username);
    if (!user) throw new Error("유저를 찾을 수 없습니다.");
    const uniqueDeleteIds = [...new Set(deletePersonaIds)].filter(
      (id) => id !== increasePersonaId
    );
    if (uniqueDeleteIds.length === 0) {
      throw new Error("합성 재료로 사용할 다른 고양이를 1마리 이상 선택해 주세요.");
    }

    const baseCat = user.cats.find((c) => c.id === increasePersonaId);
    if (!baseCat) throw new Error("성장시킬 대상 고양이를 찾을 수 없습니다.");

    if (user.guildCatId && uniqueDeleteIds.includes(user.guildCatId)) {
      throw new Error("길드 대표로 배치된 고양이는 합성 재료로 쓸 수 없습니다.");
    }

    const materials = uniqueDeleteIds.map((id) => {
      const found = user.cats.find((c) => c.id === id);
      if (!found) throw new Error("선택한 재료 고양이 중 존재하지 않는 개체가 있습니다.");
      if (CAT_BY_TYPE[found.type]?.adminOnly || CAT_BY_TYPE[found.type]?.secretOnly) {
        throw new Error("전용 스페셜 고양이는 합성 재료로 소모할 수 없습니다.");
      }
      return found;
    });

    const gainedLevels = materials.reduce(
      (sum, m) => sum + Math.max(1, Math.ceil(m.level * 0.85)),
      0
    );
    baseCat.level += gainedLevels;
    user.cats = user.cats.filter((c) => !uniqueDeleteIds.includes(c.id));

    this.bumpUser(user);
    this.syncGuildMemberCat(user, baseCat);
    this.persist();
    return { user, upgradedCat: baseCat, gainedLevels };
  }

  evolveCat(username: string, catId: string): {
    user: UserProfile;
    evolvedCat: OwnedCatView;
  } {
    const user = this.getUser(username);
    if (!user) throw new Error("유저를 찾을 수 없습니다.");
    const cat = user.cats.find((c) => c.id === catId);
    if (!cat) throw new Error("고양이를 찾을 수 없습니다.");
    if (cat.grade === "EVOLUTION") {
      throw new Error("이미 궁극 진화를 완료한 고양이입니다.");
    }
    if (cat.level < 10) {
      throw new Error(`진화에는 Lv.10 이상이 필요합니다. (현재 Lv.${cat.level})`);
    }
    const species = CAT_BY_TYPE[cat.type];
    const nextType = species?.evolvesTo ?? "CELESTIAL_LION_CAT";
    const nextSpecies = CAT_BY_TYPE[nextType] ?? CAT_BY_TYPE.CELESTIAL_LION_CAT;

    cat.type = nextSpecies.type;
    cat.grade = "EVOLUTION";
    cat.dropRate = nextSpecies.dropRate;
    cat.level += 2;

    this.bumpUser(user);
    this.syncGuildMemberCat(user, cat);
    this.persist();
    return { user, evolvedCat: cat };
  }

  private syncGuildMemberCat(user: UserProfile, cat: OwnedCatView): void {
    if (!user.joinedGuildId || user.guildCatId !== cat.id) return;
    const guild = this.data.guilds.find((g) => g.id === user.joinedGuildId);
    const member = guild?.members.find(
      (m) => this.normalizeKey(m.username) === this.normalizeKey(user.username)
    );
    if (member) {
      member.catType = cat.type;
      member.catLevel = cat.level;
    }
  }

  buyBackground(username: string, backgroundId: string): UserProfile {
    const user = this.getUser(username);
    if (!user) throw new Error("유저를 찾을 수 없습니다.");
    const bg = BACKGROUND_BY_ID[backgroundId];
    if (!bg) throw new Error("존재하지 않는 배경 테마입니다.");
    if (user.ownedBackgrounds.includes(backgroundId)) {
      user.equippedBackground = backgroundId;
      this.bumpUser(user);
      this.persist();
      return user;
    }
    if (user.points < bg.price) {
      throw new Error(`포인트가 부족합니다. (필요: ${bg.price}P)`);
    }
    user.points -= bg.price;
    user.ownedBackgrounds.push(backgroundId);
    user.equippedBackground = backgroundId;
    this.bumpUser(user);
    this.persist();
    return user;
  }

  equipBackground(username: string, backgroundId: string): UserProfile {
    const user = this.getUser(username);
    if (!user) throw new Error("유저를 찾을 수 없습니다.");
    if (!user.ownedBackgrounds.includes(backgroundId)) {
      throw new Error("먼저 상점에서 해당 배경을 구매해 주세요.");
    }
    user.equippedBackground = backgroundId;
    this.bumpUser(user);
    this.persist();
    return user;
  }

  buyShopItem(
    username: string,
    itemId: string,
    targetCatId?: string
  ): { user: UserProfile; bonusCat?: OwnedCatView; message: string } {
    const user = this.getUser(username);
    if (!user) throw new Error("유저를 찾을 수 없습니다.");
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) throw new Error("존재하지 않는 상점 아이템입니다.");
    if (user.points < item.price) {
      throw new Error(`포인트가 부족합니다. (필요: ${item.price}P)`);
    }

    if (itemId === "PRISM_YARN_CAPSULE") {
      user.points -= item.price;
      const rareSpecies = rollWeightedCat(Math.random, true);
      const visibleCount = user.cats.filter((c) => c.visible).length;
      const bonusCat = makeCat(rareSpecies.type, 3, visibleCount < 30);
      user.cats.unshift(bonusCat);
      this.bumpUser(user);
      this.persist();
      return {
        user,
        bonusCat,
        message: `${rareSpecies.nameKo} (Lv.3) 희귀 고양이가 캡슐에서 뛰어나왔습니다!`,
      };
    }

    const cat = user.cats.find((c) => c.id === targetCatId) ?? user.cats[0];
    if (!cat) throw new Error("아이템을 먹일 고양이가 없습니다.");

    user.points -= item.price;
    const boost = itemId === "ROYAL_SALMON_FEAST" ? 5 : 2;
    cat.level += boost;
    this.bumpUser(user);
    this.syncGuildMemberCat(user, cat);
    this.persist();

    const sp = CAT_BY_TYPE[cat.type];
    return {
      user,
      message: `${sp?.nameKo ?? cat.type}의 레벨이 +${boost} 상승해 Lv.${cat.level}이 되었습니다!`,
    };
  }

  dropCatForPoints(username: string, catId: string): {
    user: UserProfile;
    givenPoint: number;
  } {
    const user = this.getUser(username);
    if (!user) throw new Error("유저를 찾을 수 없습니다.");
    if (user.cats.length <= 1) {
      throw new Error("최소 1마리의 반려묘는 남겨두어야 합니다!");
    }
    if (user.guildCatId === catId) {
      throw new Error("길드 대표 고양이는 분양 보내기 전에 대표 설정을 변경해 주세요.");
    }
    const idx = user.cats.findIndex((c) => c.id === catId);
    if (idx === -1) throw new Error("고양이를 찾을 수 없습니다.");
    if (CAT_BY_TYPE[user.cats[idx].type]?.adminOnly || CAT_BY_TYPE[user.cats[idx].type]?.secretOnly) {
      throw new Error("전용 스페셜 고양이는 분양으로 내보낼 수 없습니다.");
    }
    const [removed] = user.cats.splice(idx, 1);
    const species = CAT_BY_TYPE[removed.type];
    const givenPoint = (species?.baseSellPoints ?? 180) + removed.level * 45;
    user.points += givenPoint;
    this.bumpUser(user);
    this.persist();
    return { user, givenPoint };
  }

  getAuctions(query: {
    state?: "ON_SALE" | "SOLD_OUT" | "ALL";
    personaType?: string;
    orderType?: "PRICE" | "CREATED_AT" | "LEVEL" | "SOLD_AT";
    sortDirection?: "ASC" | "DESC";
  } = {}): AuctionProduct[] {
    let list = [...this.data.auctions];
    const state = query.state ?? "ON_SALE";
    if (state !== "ALL") {
      list = list.filter((a) => a.paymentState === state);
    }
    if (query.personaType && query.personaType !== "ALL") {
      list = list.filter((a) => a.cat.type === query.personaType);
    }

    const dir = query.sortDirection === "ASC" ? 1 : -1;
    const order = query.orderType ?? "CREATED_AT";
    list.sort((a, b) => {
      if (order === "PRICE") return (a.price - b.price) * dir;
      if (order === "LEVEL") return (a.cat.level - b.cat.level) * dir;
      if (order === "SOLD_AT") {
        const ta = a.receipt?.soldAt ?? a.createdAt;
        const tb = b.receipt?.soldAt ?? b.createdAt;
        return ta.localeCompare(tb) * dir;
      }
      return a.createdAt.localeCompare(b.createdAt) * dir;
    });

    return list;
  }

  listCatOnAuction(
    username: string,
    catId: string,
    price: number
  ): { user: UserProfile; product: AuctionProduct } {
    const user = this.getUser(username);
    if (!user) throw new Error("유저를 찾을 수 없습니다.");
    if (!Number.isFinite(price) || price < 100 || price > 100000) {
      throw new Error("경매 가격은 100P ~ 100,000P 사이로 설정해 주세요.");
    }
    if (user.cats.length <= 1) {
      throw new Error("마지막 남은 1마리 고양이는 경매장에 등록할 수 없습니다.");
    }
    if (user.guildCatId === catId) {
      throw new Error("길드 대표 고양이는 경매장에 올릴 수 없습니다.");
    }
    const idx = user.cats.findIndex((c) => c.id === catId);
    if (idx === -1) throw new Error("고양이를 찾을 수 없습니다.");

    const [cat] = user.cats.splice(idx, 1);
    cat.visible = false;
    const product: AuctionProduct = {
      id: uid("auc"),
      sellerUsername: user.username,
      cat,
      price: Math.round(price),
      paymentState: "ON_SALE",
      createdAt: new Date().toISOString(),
      receipt: null,
    };
    this.data.auctions.unshift(product);
    this.bumpUser(user);
    this.persist();
    return { user, product };
  }

  buyAuctionProduct(
    buyerUsername: string,
    productId: string
  ): { user: UserProfile; product: AuctionProduct } {
    const buyer = this.getUser(buyerUsername);
    if (!buyer) throw new Error("먼저 GitHub 계정을 연결해 주세요.");
    const product = this.data.auctions.find((a) => a.id === productId);
    if (!product || product.paymentState !== "ON_SALE") {
      throw new Error("이미 판매 완료되었거나 존재하지 않는 매물입니다.");
    }
    if (
      this.normalizeKey(product.sellerUsername) ===
      this.normalizeKey(buyer.username)
    ) {
      throw new Error("본인이 등록한 매물은 직접 구매할 수 없습니다. 등록 취소를 이용해 주세요.");
    }
    if (buyer.points < product.price) {
      throw new Error(
        `포인트가 부족합니다. (필요: ${product.price}P, 보유: ${buyer.points}P)`
      );
    }

    buyer.points -= product.price;
    const seller = this.getUser(product.sellerUsername);
    if (seller) {
      seller.points += product.price;
    }

    const visibleCount = buyer.cats.filter((c) => c.visible).length;
    const transferredCat: OwnedCatView = {
      ...product.cat,
      visible: visibleCount < 30,
    };
    buyer.cats.unshift(transferredCat);

    product.paymentState = "SOLD_OUT";
    product.receipt = {
      buyerUsername: buyer.username,
      soldAt: new Date().toISOString(),
    };

    this.bumpUser(buyer);
    if (seller) this.bumpUser(seller);
    this.persist();
    return { user: buyer, product };
  }

  cancelAuctionProduct(
    username: string,
    productId: string
  ): { user: UserProfile } {
    const user = this.getUser(username);
    if (!user) throw new Error("유저를 찾을 수 없습니다.");
    const idx = this.data.auctions.findIndex(
      (a) =>
        a.id === productId &&
        a.paymentState === "ON_SALE" &&
        this.normalizeKey(a.sellerUsername) === this.normalizeKey(user.username)
    );
    if (idx === -1) throw new Error("취소할 수 있는 내 경매 매물을 찾지 못했습니다.");
    const [removed] = this.data.auctions.splice(idx, 1);
    const visibleCount = user.cats.filter((c) => c.visible).length;
    removed.cat.visible = visibleCount < 30;
    user.cats.unshift(removed.cat);
    this.bumpUser(user);
    this.persist();
    return { user };
  }

  getGuilds() {
    return this.data.guilds.map((g) => ({
      ...g,
      totalContributions: g.members.reduce((s, m) => s + m.contributions, 0),
    }));
  }

  getGuildById(guildId: string) {
    const g = this.data.guilds.find((item) => item.id === guildId);
    if (!g) return null;
    return {
      ...g,
      totalContributions: g.members.reduce((s, m) => s + m.contributions, 0),
    };
  }

  createGuild(params: {
    username: string;
    title: string;
    body: string;
    guildIcon: string;
    farmType: string;
    catId: string;
  }): { user: UserProfile; guild: CatGuild } {
    const user = this.getUser(params.username);
    if (!user) throw new Error("먼저 GitHub 계정을 연결해 주세요.");
    this.healGhostGuild(user);
    if (user.joinedGuildId) {
      throw new Error("이미 소속된 길드가 있습니다. 탈퇴 후 새 길드를 창설할 수 있습니다.");
    }
    const title = params.title.trim();
    if (title.length < 2) {
      throw new Error("길드 이름을 2글자 이상 입력해 주세요.");
    }
    const cat = user.cats.find((c) => c.id === params.catId) ?? user.cats[0];
    if (!cat) throw new Error("대표로 참여할 고양이가 필요합니다.");

    const createCost = 600;
    if (user.points < createCost) {
      throw new Error(`길드 창설 비용(${createCost}P)이 부족합니다.`);
    }
    user.points -= createCost;

    const guild: CatGuild = {
      id: uid("guild"),
      title,
      body: params.body.trim() || "함께 커밋하고 고양이를 키우는 길드입니다.",
      guildIcon: CAT_BY_TYPE[params.guildIcon] ? params.guildIcon : cat.type,
      farmType: BACKGROUND_BY_ID[params.farmType]
        ? params.farmType
        : "TWILIGHT_CLOUD",
      leaderUsername: user.username,
      autoJoin: true,
      members: [
        {
          username: user.username,
          contributions: user.weeklyContributions,
          catId: cat.id,
          catType: cat.type,
          catLevel: cat.level,
        },
      ],
      createdAt: new Date().toISOString(),
    };

    this.data.guilds.unshift(guild);
    user.joinedGuildId = guild.id;
    user.guildCatId = cat.id;
    this.bumpUser(user);
    this.persist();
    return { user, guild };
  }

  joinGuild(
    username: string,
    guildId: string,
    catId: string
  ): { user: UserProfile; guild: CatGuild } {
    const user = this.getUser(username);
    if (!user) throw new Error("먼저 GitHub 계정을 연결해 주세요.");
    this.healGhostGuild(user);
    if (user.joinedGuildId) {
      throw new Error("이미 가입된 길드가 있습니다.");
    }
    const guild = this.data.guilds.find((g) => g.id === guildId);
    if (!guild) throw new Error("길드를 찾을 수 없습니다.");
    const cat = user.cats.find((c) => c.id === catId) ?? user.cats[0];
    if (!cat) throw new Error("함께 입장할 고양이가 없습니다.");

    guild.members.push({
      username: user.username,
      contributions: user.weeklyContributions,
      catId: cat.id,
      catType: cat.type,
      catLevel: cat.level,
    });
    user.joinedGuildId = guild.id;
    user.guildCatId = cat.id;
    this.bumpUser(user);
    this.persist();
    return { user, guild };
  }

  leaveGuild(username: string): UserProfile {
    const user = this.getUser(username);
    if (!user || !user.joinedGuildId) {
      throw new Error("가입된 길드가 없습니다.");
    }
    if (this.healGhostGuild(user)) {
      this.bumpUser(user);
      this.persist();
      return user;
    }
    const guildIdx = this.data.guilds.findIndex(
      (g) => g.id === user.joinedGuildId
    );
    if (guildIdx !== -1) {
      const guild = this.data.guilds[guildIdx];
      guild.members = guild.members.filter(
        (m) => this.normalizeKey(m.username) !== this.normalizeKey(user.username)
      );
      if (guild.members.length === 0) {
        this.data.guilds.splice(guildIdx, 1);
      } else if (
        this.normalizeKey(guild.leaderUsername) ===
        this.normalizeKey(user.username)
      ) {
        guild.leaderUsername = guild.members[0].username;
      }
    }
    user.joinedGuildId = null;
    user.guildCatId = null;
    this.bumpUser(user);
    this.persist();
    return user;
  }

  startMinigame(username: string, gameId: string) {
    if (typeof gameId !== "string" || !Object.hasOwn(MINIGAME_BY_ID, gameId) || !this.getUser(username)) {
      throw new Error("게임 또는 계정을 확인해 주세요.");
    }
    const owner = this.normalizeKey(username);
    const runs = this.data.runs ??= {};
    const now = Date.now();
    for (const [id, run] of Object.entries(runs)) {
      if (now - run.started > 600_000) delete runs[id];
    }
    if (Object.values(runs).filter(r => r.owner === owner).length >= 128)
      throw new Error("잠시 후 다시 시도해 주세요.");
    const runId = crypto.randomUUID(), seed = crypto.randomBytes(4).readUInt32LE();
    runs[runId] = {owner, gameId: gameId as MinigameId, seed, started: now};
    this.persist();
    return { runId, seed };
  }

  submitMinigameResult(
    username: string,
    gameId: string,
    runId: string,
    inputs: unknown
  ): {
    gameId: MinigameId;
    score: number;
    awardedPoints: number;
    dailyPointsEarned: number;
    dailyCap: number;
    bestScore: number;
    isNewBest: boolean;
    clearedGameIds: MinigameId[];
    prismCatAwarded: OwnedCatView | null;
    user: UserProfile;
  } {
    const existing = this.getUser(username);
    if (!existing) throw new Error("먼저 GitHub 계정을 연결해 주세요.");
    if (!Object.hasOwn(MINIGAME_BY_ID, gameId)) {
      throw new Error("존재하지 않는 미니게임입니다.");
    }
    const runs = this.data.runs;
    const run = runs && typeof runId === "string" && Object.hasOwn(runs,runId) ? runs[runId] : null;
    if (!run || run.owner !== this.normalizeKey(username) || run.gameId !== gameId ||
        Date.now()-run.started > 600_000) throw new Error("유효하지 않은 게임 실행입니다.");
    if (run.receipt) return { ...run.receipt, user: existing };
    const validGameId = run.gameId;
    const rawScore = replay(validGameId,run.seed,inputs,Date.now()-run.started);
    const user = structuredClone(existing);
    const meta = MINIGAME_BY_ID[validGameId];
    const todayKst = getKstDateString();
    const nowMs = Date.now();

    if (
      typeof user.minigame?.lastPlayedAtMs === "number" &&
      nowMs - user.minigame.lastPlayedAtMs < 3500
    ) {
      throw new Error("너무 빠른 연속 정산 요청입니다. 잠시 후 다시 시도해 주세요.");
    }

    if (!user.minigame) {
      user.minigame = {
        dailyDate: todayKst,
        dailyPointsEarned: 0,
        dailyPlays: 0,
        clearedGameIds: [],
        bestScores: {},
      };
    }

    const mg = user.minigame;
    if (!Array.isArray(mg.clearedGameIds)) mg.clearedGameIds = [];
    if (!mg.bestScores || typeof mg.bestScores !== "object") mg.bestScores = {};

    if (mg.dailyDate !== todayKst) {
      mg.dailyDate = todayKst;
      mg.dailyPointsEarned = 0;
      mg.dailyPlays = 0;
    }

    const score = Math.max(0, Math.min(meta.maxScore, Math.round(rawScore)));
    const earnedRaw =
      score <= 0
        ? 0
        : Math.min(
            meta.maxRewardPerPlay,
            Math.max(15, Math.round((score / meta.maxScore) * meta.maxRewardPerPlay))
          );

    const remainingCap = Math.max(
      0,
      MINIGAME_DAILY_POINT_CAP - mg.dailyPointsEarned
    );
    const awardedPoints = Math.min(earnedRaw, remainingCap);

    user.points += awardedPoints;
    mg.dailyPointsEarned += awardedPoints;
    mg.dailyPlays += 1;
    mg.lastPlayedAtMs = nowMs;

    const prevBest = mg.bestScores[validGameId] ?? 0;
    const isNewBest = score > prevBest;
    const nextBest = Math.max(prevBest, score);
    mg.bestScores[validGameId] = nextBest;

    if (score > 0 && !mg.clearedGameIds.includes(validGameId)) {
      mg.clearedGameIds.push(validGameId);
    }

    let prismCatAwarded: OwnedCatView | null = null;
    if (
      mg.clearedGameIds.length >= MINIGAME_CATALOG.length &&
      !user.prismRewardClaimed
    ) {
      user.prismRewardClaimed = true;
      if (!user.cats.some((c) => c.type === "NYAN_PRISM_CAT")) {
        const visibleCount = user.cats.filter((c) => c.visible).length;
        prismCatAwarded = makeCat("NYAN_PRISM_CAT", 5, visibleCount < 30);
        user.cats.unshift(prismCatAwarded);
      }
    }

    this.bumpUser(user);

    const receipt = {
      gameId: validGameId,
      score,
      awardedPoints,
      dailyPointsEarned: mg.dailyPointsEarned,
      dailyCap: MINIGAME_DAILY_POINT_CAP,
      bestScore: nextBest,
      isNewBest,
      clearedGameIds: [...mg.clearedGameIds],
      prismCatAwarded,
    };
    this.data.users[run.owner] = user;
    run.receipt = receipt;
    this.persist();
    return {...receipt,user};
  }

  getRankings(type: "WEEKLY_USER_CONTRIBUTIONS" | "WEEKLY_GUILD_CONTRIBUTIONS") {
    if (type === "WEEKLY_GUILD_CONTRIBUTIONS") {
      const sortedGuilds = this.getGuilds().sort(
        (a, b) => b.totalContributions - a.totalContributions
      );
      return {
        type,
        ranks: sortedGuilds.map((g, idx) => ({
          rank: idx + 1,
          id: g.id,
          name: g.title,
          catType: g.guildIcon,
          contributions: g.totalContributions,
          subtext: `멤버 ${g.members.length}명 · 리더 @${g.leaderUsername}`,
        })),
        lastWeekWinners: this.data.lastWeekWinners,
      };
    }

    const sortedUsers = Object.values(this.data.users).sort(
      (a, b) => b.weeklyContributions - a.weeklyContributions
    );
    return {
      type,
      ranks: sortedUsers.map((u, idx) => {
        const topCat =
          [...u.cats].sort((a, b) => b.level - a.level)[0] ??
          makeCat("CHEESE_CAT", 1);
        return {
          rank: idx + 1,
          id: u.username,
          name: u.username,
          catType: topCat.type,
          catLevel: topCat.level,
          contributions: u.weeklyContributions,
          totalContributions: u.contributions,
          subtext: `총 커밋 ${u.contributions.toLocaleString()}회 · 고양이 ${u.cats.length}마리`,
        };
      }),
      lastWeekWinners: this.data.lastWeekWinners,
    };
  }

  getCatalogBundle() {
    return {
      cats: CAT_CATALOG,
      backgrounds: FARM_BACKGROUNDS,
      shopItems: SHOP_ITEMS,
      minigames: MINIGAME_CATALOG,
    };
  }

  private grantUniqueSpecialCat(
    username: string,
    type: string,
    level: number
  ): { user: UserProfile; granted: boolean } | null {
    const user = this.getUser(username);
    if (!user) return null;
    if (user.cats.some((c) => c.type === type)) {
      return { user, granted: false };
    }
    const visibleCount = user.cats.filter((c) => c.visible).length;
    if (visibleCount >= 30) {
      const lastVisible = [...user.cats]
        .reverse()
        .find((c) => {
          const sp = CAT_BY_TYPE[c.type];
          return c.visible && !sp?.adminOnly && !sp?.secretOnly;
        });
      if (lastVisible) {
        lastVisible.visible = false;
      }
    }
    const specialCat = makeCat(type, level, true);
    user.cats.unshift(specialCat);
    this.bumpUser(user);
    this.persist();
    return { user, granted: true };
  }

  ensureAdminExclusiveCat(username: string): UserProfile | null {
    return this.grantUniqueSpecialCat(username, "AURORA_ADMIN_CAT", 20)?.user ?? null;
  }

  claimLongCatEasterEgg(username: string): {
    user: UserProfile;
    alreadyOwned: boolean;
  } {
    const res = this.grantUniqueSpecialCat(username, "LONG_CALICO_CAT", 1);
    if (!res) throw new Error("먼저 GitHub 계정을 연결해 주세요.");
    return { user: res.user, alreadyOwned: !res.granted };
  }

  getAdminOverview() {
    const guildMap = new Map(this.data.guilds.map((g) => [g.id, g.title]));
    const users = Object.values(this.data.users)
      .map((u) => {
        const isSeed = SEED_USERNAMES.has(this.normalizeKey(u.username));
        const sortedCats = [...u.cats].sort((a, b) => b.level - a.level);
        const topCat = sortedCats[0] ?? null;
        return {
          username: u.username,
          avatarUrl: u.avatarUrl,
          bio: u.bio,
          isSeed,
          contributions: u.contributions,
          weeklyContributions: u.weeklyContributions,
          points: u.points,
          catCount: u.cats.length,
          visibleCatCount: u.cats.filter((c) => c.visible).length,
          evoCount: u.cats.filter((c) => c.grade === "EVOLUTION").length,
          rareCount: u.cats.filter(
            (c) => computeCatTier(c.dropRate, c.grade) !== "B_MINUS"
          ).length,
          topCat: topCat
            ? { type: topCat.type, level: topCat.level, grade: topCat.grade }
            : null,
          cats: u.cats.map((c) => ({
            id: c.id,
            type: c.type,
            level: c.level,
            grade: c.grade,
            visible: c.visible,
            dropRate: c.dropRate,
          })),
          equippedBackground: u.equippedBackground,
          joinedGuildTitle: u.joinedGuildId
            ? guildMap.get(u.joinedGuildId) ?? u.joinedGuildId
            : null,
          solvedQuizCount: Array.isArray(u.solvedQuizIds)
            ? u.solvedQuizIds.length
            : 0,
          clearedMinigameCount: u.minigame?.clearedGameIds?.length ?? 0,
          lastSyncedAt: u.lastSyncedAt,
          revision: u.revision ?? 0,
        };
      })
      .sort((a, b) => {
        if (a.isSeed !== b.isSeed) return a.isSeed ? 1 : -1;
        return b.lastSyncedAt.localeCompare(a.lastSyncedAt);
      });

    const realUsers = users.filter((u) => !u.isSeed);
    return {
      summary: {
        totalUsers: users.length,
        realUsersCount: realUsers.length,
        seedUsersCount: users.length - realUsers.length,
        totalCats: users.reduce((s, u) => s + u.catCount, 0),
        realCatsCount: realUsers.reduce((s, u) => s + u.catCount, 0),
        totalRealCommits: realUsers.reduce((s, u) => s + u.contributions, 0),
        kvConnected: isRemoteKvConfigured(),
      },
      users,
    };
  }
}
