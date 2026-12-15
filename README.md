# revw

영상 리뷰 × 실사용 글 여론 격차 판독기. 아무 기기나 입력하면 그 순간 공개 리뷰를 수집해, 기기 분야별 6개 평가 축마다 **YouTube 리뷰 점수**와 **실사용 글 점수**의 격차(Δ)를 계산합니다.

## 무엇을 하나

- **오픈월드 리졸버**: 한/영/약칭/초성/오타 입력(`소니 xm5`, `리코 gr3x`, `ㅁㅂㅍㄹ`)을 정식 모델명으로 해석하고 7개 분야 중 하나와 그 분야의 6축을 붙입니다.
- **클린룸 컴파일러**: 원문은 메모리에서 축·극성·부위·기간·수치 팩트로만 추출한 뒤 버립니다. 화면의 증언은 모두 `"~다고 했어요."` 간접 화법으로 재구성되고 원본 `https://` 출처 링크가 붙습니다.
- **점수**: 베이지안 축소(중립 기준 영상 0.80 / 글 0.74, m=5)를 32~95 스케일로 표시합니다. 근거 0건인 쪽은 격차 계산에서 제외하고, 유효 근거가 부족하면 그래프 대신 표본 게이트를 보여 줍니다.

## 무키(Keyless) 실시간 수확 아키텍처

| 수맥 | 경로 |
|---|---|
| 네이버 블로그 | 공개 검색 HTML (실사용 후기 · 장단점 사용기 · 1년 후기 단점) |
| YouTube | 검색 `ytInitialData` + 설명란 챕터 + `yt-dlp` 자막 팩트(동시성 1, 있을 때만) |
| Hacker News / Lemmy / Discourse | 공개 JSON API (Algolia · lemmy.world · 분야별 포럼 2곳) |

`GET /api/revw/stream?q=…&refresh=0|1`이 `resolving → kr_web_ready → youtube_ready → global_ready → complete` SSE 이벤트를 흘립니다. 7일 이내 스냅샷은 즉시 반환하고, 유효 결과는 `src/data/snapshots/*.json`과 `manifest.json`에 저장되어 리더보드·`/device/[slug]`·`sitemap.xml`·`rss.xml`에 편입됩니다. 공통 방어막: 브라우저 UA, 소스별 타임아웃, 팩트 전용 ETag 캐시(`.cache/`), 429/403 서킷 브레이커.

## 디자인 시스템 (KREAM × Consensus)

웜 오프화이트 `#F7F7F5` 에디토리얼 표면 위에 화이트 헤어라인 카드, 핵심 차트는 `#111317` 다크 포켓. 영상 `#38BDF8`, 실사용 글 `#F59E0B`, 괴리 경고(|Δ| ≥ 15) `#FF453A`. Plus Jakarta Sans · JetBrains Mono(`tabular-nums`), `clamp()` 유동 타이포로 390px부터 4K까지 대응합니다.

## 실행

```bash
npm install
npm run build && npm run start      # http://localhost:3070  (개발: npm run dev)
npx tsc --noEmit && npx vitest run  # 타입 검사 + 계약 테스트
```

## 스냅샷 재수확

```bash
node scripts/bootstrap-real-snapshots.mjs          # 대표 8종 실시간 수확
node scripts/bootstrap-real-snapshots.mjs --all    # 8종 + 아카이브 전체 일괄 재수확
node scripts/bootstrap-real-snapshots.mjs --only=스팀덱\ OLED   # 특정 기기만
node scripts/bootstrap-real-snapshots.mjs --rebadge             # 저장 점수로 배지만 재계산
```

Next.js 15 (App Router) · TypeScript · Tailwind CSS 4 · Vitest. API 키가 필요 없습니다. `yt-dlp`가 없거나 서버리스 환경이면 자막 없이 검색·설명란 데이터만으로 동작합니다.
