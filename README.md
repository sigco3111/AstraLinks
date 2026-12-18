# AstraLinks 한국어판

미국 메인주 해안에서 즐기는 3D 골프입니다. 타이드라인 링크스에서 전반 9홀, 후반 9홀 또는 18홀 전체를 돌거나, 코스털 나인에 도전하세요. 클럽하우스의 **연습** 메뉴에서는 원하는 홀을 고르거나 크랜베리 습지에서 퍼팅을 반복할 수 있습니다.

| 플레이 | 조작 |
| --- | --- |
| 스윙 | 스페이스 또는 스윙 버튼을 세 번: 시작 → 금색 눈금에서 힘 결정 → 초록색 선에서 타격 |
| 클럽 선택 / 조준 | ↑↓ / ←→ 또는 화면 버튼 |
| 홀 둘러보기 | `V` 또는 홀 둘러보기 버튼 |
| 전체 화면 / 조작 UI 숨기기 | `F` / `H` |

- **빠른 플레이** 라운드는 같은 브라우저와 주소에서 이어할 수 있습니다. 저장 슬롯은 한 개입니다.
- **연습**, **퍼팅 연습장**, **명장면**은 계정 없이 이용할 수 있습니다.
- 스코어카드는 PNG로 저장할 수 있습니다. 기록 링크에는 홀과 바람 조건이 담겨 같은 조건으로 플레이할 수 있습니다.
- GitHub Pages판은 서버가 없는 버전입니다. **오늘의 홀, 온라인 순위표, LAN 대전, 코스 편집기**는 이 버전에 포함되지 않습니다. 원본 로컬/서버판 기능은 [영어 문서](README.en.md)를 참고하세요.
- WebGL 2와 그래픽 가속을 지원하는 브라우저가 필요합니다.

## 한국어판 화면

![한국어 클럽하우스](docs/ko-clubhouse.jpg)

![스톰브레이크 코브 티샷](docs/ko-play.jpg)

![휴대폰 크기로 본 퍼팅 연습장](docs/ko-putting-mobile.jpg)

## 로컬에서 정적판 실행

Node.js 24 LTS를 권장합니다. Node.js 22.13 이상도 지원됩니다.

```sh
npm ci
npm run build:static
npx vite preview --outDir dist-static --host 127.0.0.1
```

터미널이 안내하는 주소를 브라우저에서 열면 됩니다. 정적 호스팅에는 `dist-static/`의 내용을 올리면 됩니다.

## 원본과 라이선스

- 원작: [gnulnx/AstraLinks](https://github.com/gnulnx/AstraLinks), John Furr, [MIT](LICENSE)
- 번역은 UI와 표시 문구에 적용했습니다. 코스 ID, 저장 데이터 형식, 샷 물리와 규칙은 그대로입니다.
- [원본 아트 및 텍스처 크레디트](public/golf/CREDITS.txt)
- 한글 글꼴: [Noto Sans KR](https://github.com/google/fonts/tree/main/ofl/notosanskr)에서 한글 표시용으로 추린 WOFF2입니다. [SIL Open Font License 1.1](public/fonts/OFL-NotoSansKR.txt)
