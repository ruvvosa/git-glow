# GitCat — 내 GitHub 커밋으로 키우는 손그림 식빵냥 🐾

GitHub 커밋 활동으로 손그림 모찌 식빵냥을 입양·합성·진화시키고, GitHub 프로필 `README.md`에 움직이는 고양이 SVG 배지(Line / Farm 모드)를 붙이며, 포인트 상점·유저 경매장·길드·개발 OX 퀴즈를 즐길 수 있는 풀스택 웹 애플리케이션입니다.

## 실행 방법

```bash
npm install
npm run dev
```

브라우저에서 `http://localhost:3000` (또는 지정한 `PORT`)으로 접속합니다.

## 주요 엔드포인트 (README 동적 SVG 배지)

- **Farm Mode (전체 놀이터)**: `GET /api/render/farm/:username?theme=TWILIGHT_CLOUD`
- **Line Mode (한 줄 산책 냥이)**: `GET /api/render/line/:username?width=640&height=116`
- **Guild Cattery (길드 라운지)**: `GET /api/render/guild/:guildId`
- **개별 고양이 스프라이트**: `GET /api/render/persona/:type`
