# RunCalc 러닝 계산기

러너가 대회·훈련 계획에 쓰는 계산기를 하나로 모은 모바일 우선 웹앱 (서버 없이 동작, PWA 설치 가능).

## 실행

```bash
npm install
npm run dev        # 개발 서버 (http://localhost:5173)
npm test           # Vitest 단위·컴포넌트 테스트
npm run build      # 타입 검사 + 프로덕션 빌드 (dist/)
npm run preview    # 빌드 결과 미리보기 (PWA·오프라인 확인용)
npm run build:html # 더블클릭으로 여는 단일 HTML (dist-single/index.html, PWA 제외)
```

휴대폰에서 보려면 `npm run dev -- --host` 후 같은 Wi‑Fi에서 PC의 IP로 접속하세요.
PWA 설치·오프라인은 `npm run build && npm run preview` 또는 HTTPS 배포에서 동작합니다.
`dist/`는 정적 파일이라 GitHub Pages·Netlify 등 어디에 올려도 됩니다(상대 경로·해시 라우팅).

## 기능

| 메뉴 | 내용 |
| --- | --- |
| 페이스 | 시간↔페이스, 평균 속도, 1km/5km 스플릿(자투리 구간 포함) |
| 인터벌 | 100/200/400m 통과 시간, 바퀴별 누적, 휴식·워밍업·쿨다운 포함 총량, 레인 보정 |
| 빌드업 | 단계형·선형형·네거티브·포지티브 스플릿, 목표 시간과 정확히 일치, 막대 그래프 |
| 기록 예측 | Riegel 공식, 기록 2개로 개인화 k |
| 훈련 존 | VDOT(잭 다니엘스)와 E/M/T/I/R 페이스 |
| 속도 변환 | km/h·mph·min/km·min/mile, 트레드밀 표, 예상 소모 칼로리(ACSM 추정) |
| 심박 존 | 카르보넨, 220−나이 / Tanaka |
| 케이던스 | 페이스·케이던스·보폭 중 하나 계산 |
| 레인 보정 | n레인 거리·랩 타임·1레인 환산 페이스 |
| 기온·고도 보정 | 기온+이슬점(Hadley), 고도(Clark 2007) 추정 |
| 페이스 밴드 | 인쇄용 손목 밴드, PNG 저장 |
| 즐겨찾기·설정 | 결과 저장, km/mile, 다크모드, Riegel k, 심박 존 비율, 프로필 |

모든 입력값은 주소(해시 쿼리)에 담기므로 주소 자체가 공유 링크입니다.

## 구조

```
src/lib/            계산 로직 (순수 함수, UI 의존 없음)
src/lib/__tests__/  계산 로직 단위 테스트
src/components/     공용 UI (TimeInput, PaceInput, DistanceSelect, ResultCard, 표 등)
src/pages/          계산기 화면
src/state/          설정·프로필·즐겨찾기(localStorage), 해시 라우터
```

주요 상수: `src/lib/vdot.ts`(존 강도 비율), `src/lib/track.ts`(레인 계수 7.67m), `src/lib/conditions.ts`(더위·고도 보정 계수와 출처).

## GitHub Pages 배포

1. 저장소 **Settings → Pages → Build and deployment → Source**를 **GitHub Actions**로 바꿉니다.
2. `main` 브랜치에 올리면 `.github/workflows/deploy.yml`이 테스트 → 빌드 → 배포를 자동으로 합니다.
3. 주소: `https://<GitHub 사용자명>.github.io/<저장소 이름>/`

빌드 경로(base)는 워크플로가 저장소 이름으로 자동 설정합니다. 로컬 `npm run build`의 기본값은 `/runcalc/`이며, `BASE_PATH` 환경변수로 바꿀 수 있습니다.
