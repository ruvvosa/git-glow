import React, { useEffect, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  FileCode,
  Github,
  Sparkles,
  X,
} from "lucide-react";
import { CAT_BY_TYPE } from "../../shared/cats";
import { UserProfile } from "../types";
import { buildReadmeBadgeBundle } from "../utils/readmeBadge";

interface Props {
  open: boolean;
  user: UserProfile | null;
  farmCacheBust: number;
  onRequireAuth: () => void;
  onOpenStudio: () => void;
  onNotify?: (msg: string, kind?: "success" | "error") => void;
  onClose: () => void;
}

export function GitHubQuickUseModal({
  open,
  user,
  farmCacheBust,
  onRequireAuth,
  onOpenStudio,
  onNotify,
  onClose,
}: Props) {
  const [mode, setMode] = useState<"FARM" | "LINE">("FARM");
  const [selectedPetId, setSelectedPetId] = useState<string>("");
  const [copiedKey, setCopiedKey] = useState<string>("");

  useEffect(() => {
    if (!open) return;
    setCopiedKey("");
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (selectedPetId && !user?.cats.some((c) => c.id === selectedPetId)) {
      setSelectedPetId("");
    }
  }, [user?.cats, selectedPetId]);

  if (!open) return null;

  const { activeUsername, livePreviewSrc, markdownSnippet, htmlSnippet } =
    buildReadmeBadgeBundle(user, {
      mode,
      previewTheme: user?.equippedBackground ?? "TWILIGHT_CLOUD",
      selectedPetId,
      farmCacheBust,
    });

  async function copySnippet(key: string, text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify?.(`${label}가 클립보드에 복사되었습니다!`, "success");
      window.setTimeout(() => {
        setCopiedKey((cur) => (cur === key ? "" : cur));
      }, 2200);
    } catch {
      onNotify?.(
        "클립보드 복사에 실패했습니다. 코드 박스를 직접 선택해 복사해 주세요.",
        "error"
      );
    }
  }

  const profileRepoUrl = user
    ? `https://github.com/${encodeURIComponent(user.username)}/${encodeURIComponent(
        user.username
      )}`
    : "https://github.com/new";

  return (
    <div
      className="gc-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="GitHub에서 바로 사용하기 가이드"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gh-quick-modal">
        <div className="gh-quick-head">
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div className="gh-quick-icon-badge" aria-hidden="true">
              <Github size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: 19 }}>GitHub 프로필에 바로 적용하기</h2>
              <p className="gp-section-sub" style={{ marginTop: 2 }}>
                아래 코드를 복사해 GitHub 프로필 README.md에 붙여넣으면 내 식빵냥들이 움직여요.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="gc-bonbon-close-btn"
            onClick={onClose}
            aria-label="모달 닫기"
          >
            <X size={18} />
          </button>
        </div>

        <div className="gh-quick-body">
          {!user && (
            <div className="gh-quick-auth-banner">
              <span>
                현재 샘플 <strong>@{activeUsername}</strong> 기준으로 표시 중입니다. 내 커밋·고양이 코드를 받으려면 로그인해 주세요.
              </span>
              <button
                type="button"
                className="btn-coral"
                style={{ padding: "6px 13px", fontSize: 12 }}
                onClick={() => {
                  onClose();
                  onRequireAuth();
                }}
              >
                <Github size={13} /> GitHub 로그인
              </button>
            </div>
          )}

          {/* Mode selector + Live SVG Preview */}
          <div className="gh-quick-preview-card">
            <div className="gp-toolbar" style={{ marginBottom: 10 }}>
              <div className="gp-segmented">
                <button
                  type="button"
                  className={`gp-seg-btn ${mode === "FARM" ? "active" : ""}`}
                  style={{ padding: "6px 13px", fontSize: 12.5 }}
                  onClick={() => setMode("FARM")}
                >
                  Farm Mode · 전체 농장
                </button>
                <button
                  type="button"
                  className={`gp-seg-btn ${mode === "LINE" ? "active" : ""}`}
                  style={{ padding: "6px 13px", fontSize: 12.5 }}
                  onClick={() => setMode("LINE")}
                >
                  Line Mode · 한 줄 산책
                </button>
              </div>

              {mode === "LINE" && user && user.cats.length > 0 && (
                <select
                  className="pf-select"
                  style={{ padding: "6px 10px", fontSize: 12.5 }}
                  value={selectedPetId}
                  onChange={(e) => setSelectedPetId(e.target.value)}
                >
                  <option value="">대표 고양이 (자동)</option>
                  {user.cats.map((c) => (
                    <option key={c.id} value={c.id}>
                      {CAT_BY_TYPE[c.type]?.nameKo ?? c.type} (Lv.{c.level})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="gh-quick-preview-stage">
              <img
                src={livePreviewSrc}
                alt="GitHub README 적용 미리보기"
                style={{ maxWidth: "100%", height: "auto", display: "block" }}
              />
            </div>
          </div>

          {/* 3-Step Quick Guide */}
          <div className="gh-quick-steps">
            <div className="gh-quick-step">
              <span className="gh-step-num">1</span>
              <div>
                <strong>프로필 README 저장소 준비</strong>
                <p>
                  GitHub에 내 아이디와 똑같은 이름(<code>{activeUsername}/{activeUsername}</code>)의 Public 저장소를 만들고 <code>README.md</code>를 엽니다.
                </p>
              </div>
            </div>
            <div className="gh-quick-step">
              <span className="gh-step-num">2</span>
              <div>
                <strong>아래 Markdown 코드 복사 후 붙여넣기</strong>
                <p>
                  <code>README.md</code> 편집(연필 아이콘) 화면의 원하는 위치에 아래 코드를 그대로 붙여넣습니다.
                </p>
              </div>
            </div>
            <div className="gh-quick-step">
              <span className="gh-step-num">3</span>
              <div>
                <strong>Commit changes 저장으로 즉시 완료</strong>
                <p>
                  저장하면 내 GitHub 프로필 상단에 살아 움직이는 GitCat 농장이 나타납니다! (새 고양이를 뽑은 뒤엔 최신 코드를 다시 복사해 주세요.)
                </p>
              </div>
            </div>
          </div>

          {/* Copy Snippets */}
          <div className="two-col-grid">
            <div className="gp-card tinted" style={{ padding: 14 }}>
              <div className="gh-code-head">
                <span className="gh-code-label">
                  <FileCode size={15} color="#C45259" /> Markdown 코드 (추천)
                </span>
                <button
                  type="button"
                  className="btn-coral"
                  style={{ padding: "6px 12px", fontSize: 12 }}
                  onClick={() =>
                    copySnippet("md", markdownSnippet, "Markdown 코드")
                  }
                >
                  {copiedKey === "md" ? <Check size={13} /> : <Copy size={13} />}
                  {copiedKey === "md" ? "복사 완료" : "복사하기"}
                </button>
              </div>
              <pre className="gh-code-box">{markdownSnippet}</pre>
            </div>

            <div className="gp-card tinted" style={{ padding: 14 }}>
              <div className="gh-code-head">
                <span className="gh-code-label">
                  <Code2 size={15} color="#C45259" /> HTML 코드 (크기 조절용)
                </span>
                <button
                  type="button"
                  className="btn-lilac"
                  style={{ padding: "6px 12px", fontSize: 12 }}
                  onClick={() => copySnippet("html", htmlSnippet, "HTML 코드")}
                >
                  {copiedKey === "html" ? <Check size={13} /> : <Copy size={13} />}
                  {copiedKey === "html" ? "복사 완료" : "복사하기"}
                </button>
              </div>
              <pre className="gh-code-box">{htmlSnippet}</pre>
            </div>
          </div>
        </div>

        <div className="gh-quick-foot">
          <a
            href={profileRepoUrl}
            target="_blank"
            rel="noreferrer"
            className="btn-outline"
            style={{ textDecoration: "none" }}
          >
            <ExternalLink size={14} /> 내 GitHub 프로필 저장소 열기
          </a>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn-lilac"
              onClick={() => {
                onClose();
                onOpenStudio();
              }}
            >
              <Sparkles size={14} /> 상세 테마 · 크기 설정하기
            </button>
            <button type="button" className="btn-coral" onClick={onClose}>
              확인
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
