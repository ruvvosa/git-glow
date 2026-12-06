import {
  CatSpecies,
  DevQuizQuestion,
  FarmBackground,
  ShopItem,
} from "../shared/cats";
import { OwnedCatView } from "../shared/catSvg";

export interface UserProfile {
  username: string;
  revision?: number;
  renderToken?: string;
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

export interface CatGuild {
  id: string;
  title: string;
  body: string;
  guildIcon: string;
  farmType: string;
  leaderUsername: string;
  autoJoin: boolean;
  totalContributions: number;
  members: Array<{
    username: string;
    contributions: number;
    catId: string;
    catType: string;
    catLevel: number;
  }>;
  createdAt: string;
}

export interface RankEntry {
  rank: number;
  id: string;
  name: string;
  catType: string;
  catLevel?: number;
  contributions: number;
  subtext: string;
}

export interface RankPayload {
  type: "WEEKLY_USER_CONTRIBUTIONS" | "WEEKLY_GUILD_CONTRIBUTIONS";
  ranks: RankEntry[];
  lastWeekWinners: Array<{
    rank: number;
    rankType: "User" | "Guild";
    name: string;
    prize: number;
    catType: string;
  }>;
}

export interface BootstrapPayload {
  statistics: {
    userCount: number;
    totalAdoptedCats: number;
    activeAuctions: number;
    speciesCount: number;
  };
  catalog: {
    cats: CatSpecies[];
    backgrounds: FarmBackground[];
    shopItems: ShopItem[];
    quizzes: Omit<DevQuizQuestion, "expectedAnswer">[];
  };
  rankingsUser: RankPayload;
  rankingsGuild: RankPayload;
  guilds: CatGuild[];
  auctions: AuctionProduct[];
  user: UserProfile | null;
  authenticated?: boolean;
  oauthConfigured?: boolean;
}

export function toSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function apiFetch<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "요청 처리 중 오류가 발생했습니다.");
  }
  return data as T;
}
