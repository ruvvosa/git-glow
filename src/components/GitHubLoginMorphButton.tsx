// Lucian UX/UI Prompt #401 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#401
import React, { useEffect, useRef } from "react";
import "../styles/lucian-401.css";

interface Props {
  onLogin: () => void;
}

export function GitHubLoginMorphButton({ onLogin }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const onLoginRef = useRef(onLogin);
  onLoginRef.current = onLogin;

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const cleanups: Array<() => void> = [];
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const T = {
      busy: "GitHub에 연결하는 중이에요",
      ok: "GitHub 로그인 페이지로 이동해요",
    };

    const b = root.querySelector<HTMLButtonElement>(".u401-b");
    const lb = root.querySelector<HTMLSpanElement>(".u401-lb");
    const live = root.querySelector<HTMLParagraphElement>(".u401-live");
    if (!b || !lb || !live) return;

    const sp = lb.querySelectorAll<HTMLSpanElement>("span");
    const timers: number[] = [];

    function fit(k: number) {
      if (!lb) return;
      const w = sp[k]?.offsetWidth ?? 0;
      if (!w) {
        lb.style.width = "";
        return;
      }
      lb.style.width = `${w}px`;
    }

    function later(fn: () => void, ms: number) {
      const id = window.setTimeout(() => {
        if (root && root.isConnected) fn();
      }, ms);
      timers.push(id);
    }

    function handleClick() {
      if (!b || !lb || !live) return;
      if (b.classList.contains("is-busy") || b.classList.contains("is-ok")) {
        return;
      }
      fit(0);
      void lb.offsetWidth;
      b.classList.add("is-busy");
      b.setAttribute("aria-busy", "true");
      fit(1);
      live.textContent = T.busy;

      later(() => {
        if (!b || !lb || !live) return;
        b.classList.remove("is-busy");
        b.removeAttribute("aria-busy");
        b.classList.add("is-ok");
        fit(2);
        live.textContent = T.ok;

        onLoginRef.current();

        later(() => {
          if (!b || !lb) return;
          b.classList.remove("is-ok");
          fit(0);
          later(() => {
            if (!b.classList.contains("is-busy")) {
              lb.style.width = "";
            }
          }, rm ? 0 : 600);
        }, rm ? 700 : 1100);
      }, rm ? 120 : 650);
    }

    b.addEventListener("click", handleClick);
    cleanups.push(() => {
      b.removeEventListener("click", handleClick);
      timers.forEach((id) => window.clearTimeout(id));
    });

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <div ref={rootRef} className="ux u401">
      <button type="button" className="u401-b">
        <span className="u401-ic" aria-hidden="true">
          <svg className="u401-g" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 4.64 3.01 8.57 7.18 9.96.52.1.71-.23.71-.5 0-.25-.01-1.08-.01-1.96-2.92.63-3.54-1.24-3.54-1.24-.48-1.21-1.17-1.53-1.17-1.53-.95-.65.07-.64.07-.64 1.06.07 1.61 1.09 1.61 1.09.94 1.61 2.46 1.14 3.06.87.09-.68.37-1.14.67-1.4-2.33-.26-4.78-1.16-4.78-5.18 0-1.15.41-2.08 1.08-2.82-.11-.26-.47-1.33.1-2.77 0 0 .88-.28 2.89 1.08a10.03 10.03 0 0 1 5.26 0c2.01-1.36 2.89-1.08 2.89-1.08.57 1.44.21 2.51.1 2.77.67.74 1.08 1.67 1.08 2.82 0 4.03-2.46 4.91-4.8 5.17.38.33.71.97.71 1.96 0 1.42-.01 2.56-.01 2.91 0 .28.19.61.72.5C19.49 20.57 22.5 16.64 22.5 12c0-5.8-4.7-10.5-10.5-10.5Z" />
          </svg>
          <svg className="u401-arc" viewBox="0 0 20 20">
            <g>
              <circle cx="10" cy="10" r="8" stroke="#C45259" strokeDashoffset="0" />
              <circle cx="10" cy="10" r="8" stroke="#FF878B" strokeDashoffset="-12.57" />
              <circle cx="10" cy="10" r="8" stroke="#FBB489" strokeDashoffset="-25.13" />
              <circle cx="10" cy="10" r="8" stroke="#FFBFC0" strokeDashoffset="-37.7" />
            </g>
          </svg>
          <svg className="u401-ck" viewBox="0 0 20 20">
            <path d="M4.8 10.4l3.4 3.4 7-7.4" />
          </svg>
        </span>
        <span className="u401-lb">
          <span className="s0">GitHub로 로그인하고 시작하기</span>
          <span className="s1" aria-hidden="true">
            연결 중…
          </span>
          <span className="s2" aria-hidden="true">
            이동 중
          </span>
        </span>
      </button>
      <p className="u401-live" role="status" />
    </div>
  );
}
