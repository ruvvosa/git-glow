import React, { useEffect, useId, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Database,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { BACKGROUND_BY_ID, CAT_BY_TYPE } from "../../shared/cats";
import { AdminOverviewPayload, apiFetch } from "../types";
import { CatAvatar, TierBadge } from "./CatAvatar";

interface Props {
  onNotify?: (msg: string, kind?: "success" | "error") => void;
}

function formatKst(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("ko-KR", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AdminUsersSection({ onNotify }: Props) {
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterMode, setFilterMode] = useState<"REAL" | "ALL">("REAL");
  const [search, setSearch] = useState("");
  const [expandedUser, setExpandedUser] = useState<string>("");

  async function fetchOverview(showSuccessToast = false) {
    setLoading(true);
    setError("");
    try {
      const payload = await apiFetch<AdminOverviewPayload>("/api/admin/users");
      setData(payload);
      if (showSuccessToast) {
        onNotify?.("유저 현황을 최신 상태로 새로고침했습니다.");
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "유저 현황을 불러오지 못했습니다.";
      setError(msg);
      onNotify?.(msg, "error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void fetchOverview(false);
  }, []);

  const catsListPrefix = useId();
  const query = search.trim().replace(/^@/, "").toLowerCase();
  const filteredUsers = (data?.users ?? []).filter((u) => {
    if (filterMode === "REAL" && u.isSeed) return false;
    if (query && !u.username.toLowerCase().includes(query)) return false;
    return true;
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="gp-card">
        <div className="gp-section-head">
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <h2 style={{ fontSize: 21 }}>운영자 유저 현황</h2>
              <span className="mention-chip">
                <ShieldCheck size={12} /> ADMIN
              </span>
              {data && (
                <span
                  className={`tier-pill ${
                    data.summary.kvConfigured ? "tier-S_PLUS" : "tier-B_MINUS"
                  }`}
                >
                  <Database size={11} style={{ marginRight: 4 }} />
                  {data.summary.kvConfigured ? "Upstash KV 설정됨" : "로컬/쿠키 모드"}
                </span>
              )}
            </div>
            <p className="gp-section-sub">
              실제 로그인 유저와 시드 계정의 고양이·커밋·포인트 및 최근 동기화 시각을 확인합니다.
            </p>
          </div>

          <button
            type="button"
            className="btn-coral"
            disabled={loading}
            onClick={() => void fetchOverview(true)}
          >
            <RefreshCw size={14} /> {loading ? "조회 중..." : "새로고침"}
          </button>
        </div>

        {data && (
          <div className="admin-kpi-grid">
            <div className="admin-kpi-card">
              <div className="admin-kpi-value">{data.summary.realUsersCount}명</div>
              <div className="admin-kpi-label">실제 가입 유저</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-value">{data.summary.realCatsCount}마리</div>
              <div className="admin-kpi-label">실유저 보유 고양이</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-value">
                {data.summary.totalRealCommits.toLocaleString()}
              </div>
              <div className="admin-kpi-label">실유저 누적 커밋</div>
            </div>
            <div className="admin-kpi-card">
              <div className="admin-kpi-value">{data.summary.totalUsers}명</div>
              <div className="admin-kpi-label">
                전체 DB (시드 {data.summary.seedUsersCount}명 포함)
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="gp-card">
        <div className="gp-toolbar" style={{ marginBottom: 14 }}>
          <div className="gp-segmented">
            <button
              type="button"
              className={`gp-seg-btn ${filterMode === "REAL" ? "active" : ""}`}
              onClick={() => setFilterMode("REAL")}
            >
              <Users size={13} /> 실제 유저만 ({data?.summary.realUsersCount ?? 0})
            </button>
            <button
              type="button"
              className={`gp-seg-btn ${filterMode === "ALL" ? "active" : ""}`}
              onClick={() => setFilterMode("ALL")}
            >
              전체 보기 ({data?.summary.totalUsers ?? 0})
            </button>
          </div>

          <label className="admin-search-wrap">
            <Search size={14} color="var(--ink-muted)" />
            <input
              type="text"
              className="admin-search-input"
              placeholder="GitHub 아이디 검색..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>

        {error && (
          <div
            className="gp-card tinted"
            style={{ color: "var(--deep-rose)", fontWeight: 700, textAlign: "center" }}
          >
            {error}
          </div>
        )}

        {!error && loading && !data && (
          <div
            className="gp-card tinted"
            style={{ color: "var(--ink-muted)", fontWeight: 700, textAlign: "center" }}
          >
            유저 DB 정보를 불러오는 중입니다...
          </div>
        )}

        {!error && data && filteredUsers.length === 0 && (
          <div
            className="gp-card tinted"
            style={{ color: "var(--ink-muted)", fontWeight: 700, textAlign: "center" }}
          >
            조건에 해당하는 유저가 아직 없습니다.
          </div>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filteredUsers.map((entry) => {
            const isExpanded = expandedUser === entry.username;
            const catsListId = `${catsListPrefix}-cats-${entry.username}`;
            const bgName =
              BACKGROUND_BY_ID[entry.equippedBackground]?.nameKo ??
              entry.equippedBackground;

            return (
              <div key={entry.username} className="admin-user-card">
                <div className="admin-user-head">
                  <div className="admin-user-identity">
                    <div className="gp-avatar-stage" style={{ width: 54, height: 54 }}>
                      <CatAvatar
                        type={entry.topCat?.type ?? "CHEESE_CAT"}
                        size={44}
                        animated={false}
                      />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <a
                          href={`https://github.com/${encodeURIComponent(entry.username)}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            fontWeight: 900,
                            fontSize: 15.5,
                            color: "var(--ink-primary)",
                            textDecoration: "none",
                          }}
                        >
                          @{entry.username}
                        </a>
                        <span
                          className={`tier-pill ${
                            entry.isSeed ? "tier-B_MINUS" : "tier-EVO"
                          }`}
                        >
                          {entry.isSeed ? "시드 샘플" : "실유저"}
                        </span>
                        {entry.joinedGuildTitle && (
                          <span className="mention-chip">{entry.joinedGuildTitle}</span>
                        )}
                      </div>
                      <div className="admin-user-meta">
                        최근 동기화: {formatKst(entry.lastSyncedAt)} · rev.{entry.revision} · 배경 {bgName}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={catsListId}
                    className="btn-outline"
                    style={{ padding: "6px 12px", fontSize: 12 }}
                    onClick={() =>
                      setExpandedUser((cur) =>
                        cur === entry.username ? "" : entry.username
                      )
                    }
                  >
                    보유 고양이 {entry.catCount}마리
                    {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                  </button>
                </div>

                <div className="admin-user-stats">
                  <div className="admin-stat-chip">
                    <span>누적 커밋</span>
                    <strong>{entry.contributions.toLocaleString()}</strong>
                  </div>
                  <div className="admin-stat-chip">
                    <span>주간 커밋</span>
                    <strong>{entry.weeklyContributions.toLocaleString()}</strong>
                  </div>
                  <div className="admin-stat-chip">
                    <span>보유 포인트</span>
                    <strong>{entry.points.toLocaleString()}P</strong>
                  </div>
                  <div className="admin-stat-chip">
                    <span>산책 / 희귀 / 진화</span>
                    <strong>
                      {entry.visibleCatCount}/30 · 희귀 {entry.rareCount} · 진화{" "}
                      {entry.evoCount}
                    </strong>
                  </div>
                </div>

                <div id={catsListId} hidden={!isExpanded}>
                  {isExpanded && (
                    <div className="admin-cats-list">
                      {entry.cats.map((c) => {
                        const sp = CAT_BY_TYPE[c.type];
                        return (
                          <div key={c.id} className="admin-cat-mini">
                            <CatAvatar type={c.type} size={36} animated={false} />
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div
                                style={{
                                  fontSize: 12.5,
                                  fontWeight: 800,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {sp?.nameKo ?? c.type}
                              </div>
                              <div style={{ fontSize: 11, color: "var(--ink-muted)" }}>
                                Lv.{c.level} · {c.visible ? "산책 중" : "대기"}
                              </div>
                            </div>
                            <TierBadge dropRate={c.dropRate} grade={c.grade} />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
