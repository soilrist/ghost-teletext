# ROADMAP — 순서

> 루프는 **INBOX 에 할 일이 없을 때** 여기서 맨 위의 안 끝난 조각을 집는다.
> 조각 = 커밋 하나 크기(10분 안팎). **ID 는 한번 붙이면 안 바꾼다** — 커밋 꼬리말 `Slice: M0-02` 로 추적한다.
> 체크는 루프가 커밋 후 `[x]` 로. 마일스톤이 전부 `[x]` 면 감독이 `release` 제안 → 버전 `0.<M>.0`.
> 🔴 로 막힌 조각은 `[!]` + 이유, 루프는 건너뛴다. **사람만 할 수 있는 조각**(계정 콘솔·결제·엔진 설치)은 `[!] 사람: <할 일> — 기다리는 마일스톤: M2, M3` 로 적는다 → 감독 보고 맨 앞.
> 콘텐츠 종류(DESIGN §5)마다 마일스톤이 하나씩은 있어야 한다 (`conventions/Reference.md` §1). 보이는 조각의 합격 기준엔 "레퍼런스 시트 대조 통과"가 들어간다.
> **마일스톤마다 마지막 두 조각**: `M<n>-처음 하는 사람 통 플레이` (새 세이브·기본 지급품·목표 기기 입력으로 이 마일스톤 기능을 처음부터 지나가는 테스트 — `conventions/PlayerEye.md`) 와 `[!] 사람: 🎮 M<n> 5분 해 보기 — 계속 / 고쳐`. 사람이 안 해 본 마일스톤이 2개 쌓이면 감독이 루프를 멈춘다 (DIRECTOR.md).

> **이 대회만의 바꿈(총감독, 2026-11-23):** 마일스톤 끝의 `[!] 사람: 🎮` 줄은 `[!] 감독: M<n> 검수` 로 대신한다. `Kiro:` 로 시작하는 조각은 일꾼이 직접 코딩하지 않고 `docs/DESIGN.md` §9.2 대로 Kiro CLI 에 시킨다(커밋 꼬리말 `Tool: Kiro`, `docs/kiro-usage.md` 한 줄). 공통 합격: 구현 조각은 `npm run build` 마지막 줄이 `BUILD OK`, `npm test` 요약이 `fail 0`.
> **일정:** 마감 2026-12-05 07:00 KST. M0 11/24 · M1 11/27 · M2 12/1 · M3 **12/3** 까지.

## M0 — 뼈대 (합격: 새로 받은 저장소에서 `npm run build && npm test && npm run e2e` 가 통과하고 100번 글자가 화면에 보인다)
- [x] M0-01 `.gitignore` 정리 — `node_modules/` `dist/` `test-results/` `playwright-report/` `제출본/footage/` 추가. 합격: `git check-ignore -q .kiro/steering/product.md; echo $?` → `1` (무시 안 됨), `git check-ignore -q dist/x; echo $?` → `0`
- [x] M0-02 `LICENSE`(MIT, 저작자 `soilrist`, 2026) + 영어 `README.md` 뼈대(이름·한 줄 소개·"snapshot, not live"·실행 명령 칸) — 합격: `head -1 LICENSE` → `MIT License`, `grep -c "Ghost Teletext" README.md` ≥ 1, 실명·이메일 0건
- [x] M0-03 Kiro: spec `page-viewer` task 1 (프로젝트 뼈대) — 합격: `npm run build | tail -1` 이 `BUILD OK pages=2 shell_gz=` 로 시작, `npm test` → `fail 0`, `.kiro/specs/page-viewer/tasks.md` task 1 이 `[x]`
- [x] M0-04 출처 확인 ① 재난문자(`kr-alert`) — 키 없이 받을 수 있는 길을 순서대로 실제로 받아 본다: (가) 공공데이터포털 파일데이터 (나) 국민재난안전포털 재난문자 목록 화면이 부르는 주소. 받은 명령·HTTP 코드·첫 200바이트·날짜 범위·라이선스 문구를 `docs/source-check.md` 에 적는다. 합격: 그 파일에 `kr-alert` 줄과 `판정: 쓸 수 있음 / 못 씀(이유)` 이 있고, 쓸 수 있으면 `data/raw/kr-alert/` 에 원본 1개. 키·토큰 0건
- [x] M0-05 출처 확인 ② 대피시설(`kr-shelter`, `kr-temp-shelter`) — 파일을 실제로 내려받아 줄 수·칸 이름·좌표 유무·라이선스 문구를 `docs/source-check.md` 에 적는다. 합격: `wc -l data/raw/kr-shelter/*` 가 1 보다 크거나, 못 받으면 이유와 HTTP 코드가 적혀 있다
- [x] M0-06 출처 확인 ③ 2순위(`us-nws`, `usgs-quake`) + DESIGN §5.3 "판정" 칸 전부 채우기 — 1순위가 `못 씀` 이면 §5.3 대안 순서(2순위 → 3순위 `kr-alert-manual`)대로 쓸 출처를 확정하고, 3순위로 가야 하면 INBOX `질문` 으로 감독에게 수동 내려받기를 청한다. 합격: `sed -n '/^### 5.3/,/^### 5.4/p' docs/DESIGN.md | grep -c "미정"` → `0`
- [x] M0-07 Kiro: spec `page-viewer` task 2 (Playwright 스모크) — 합격: `npm run e2e | tail -3` 에 `passed` 가 있고 `failed` 없음(desktop·mobile 두 프로젝트)
- [x] M0-08 사례 사실 조사 → `docs/case-facts.md` — DESIGN §5.4 사례(1순위 2025-03 경북 산불, 재현 날짜 2025-03-25)의 그 날 재난문자 원문을 M0-04 에서 확정한 출처에서 찾는다. 문자마다 발송 시각·발송 기관·원문·출처 주소. 통신 장애·피해 숫자는 공식 발표·보도 주소가 있는 것만 적고 없으면 "확인 안 됨". 원문을 10건 이상 못 구하면 §5.4 대체 순서로 바꾸고 DESIGN §5.4 를 고친다. 합격: `grep -c "^| " docs/case-facts.md` ≥ 12, 출처 주소 없는 줄 0, 실종자 문자 0
- [x] (감독이 시트를 열어 보고 합격 2026-11-24) M0-09 레퍼런스 시트 `docs/reference/teletext-look.md` — 장르 규칙(격자·8색·블록 글자·번호·색 버튼)과 **안 베낄 것 목록**(DESIGN §7), 우리 머리줄·색 배치 초안을 글자 그림으로. 합격: 파일에 "따를 것" "다르게 할 것" 두 표가 있고 실제 방송사 화면 그림 파일 0개
- [x] M0-98 처음 하는 사람 통 점검 — 임시 폴더에 `git clone` 한 새 사본에서 README 순서 그대로 `npm install && npm run build && npm test && npm run e2e`. 막힌 곳은 README 를 고친다. 합격: 네 명령 종료 코드 전부 0 (출력 마지막 줄을 STATUS 에 인용)
- [!] 감독: M0 검수 — 출처 판정(§5.3)·사례 사실(`docs/case-facts.md`)·`docs/kiro-usage.md` 기록이 실제와 맞는지 — 기다리는 마일스톤: M2
- [!] 사람: Kiro 크레딧 신청(무료분이 모자랄 때만) — https://kiroween.devpost.com/ 의 크레딧 신청 양식, **12/2(수) 05:00 KST 까지** — 기다리는 마일스톤: M2, M3

## M1 — 핵심 뷰어 (합격: 숫자 3개만으로 100·101·888·199·900~904 를 오가고, 큰 글씨·고대비·끊김 상태에서도 읽힌다)
- [x] M1-01 Kiro: `page-viewer` task 3 (GT1 파서·넓은 글자 칸 계산) — 합격: `npm test` → `fail 0`, 테스트 이름에 거절 이유 4종(상태·번호 범위·본문 20줄 초과·색 버튼 줄)이 보인다
- [x] M1-02 Kiro: `page-viewer` task 4 (빌드 한도) — 합격: 1,025바이트 시험 페이지로 `node scripts/build.mjs` 종료 코드 1 + `ERROR` 줄, `{b}` 가 든 줄도 종료 코드 1 (단위 테스트가 확인, `fail 0`)
- [x] M1-03 Kiro: `page-viewer` task 5 (40×24 격자 그리기) — 합격: `npm run e2e` 통과, `captures/viewer-desktop.png`·`captures/viewer-mobile.png` 를 **열어 보고** 레퍼런스 시트 대조(8색 낱말이 제 색, 360px 에서 가로 스크롤 없음, 한글 줄 칸 맞음)
- [x] M1-04 (1부 f5ef3c3 + nav.spec 2부, #31) Kiro: `page-viewer` task 6 (세 자리 이동·`#번호`·없는 페이지) — 합격: e2e 에서 `8,8,8` → 888 표시, `#101` 바로 열림, `7,7,7` → `PAGE 777 NOT FOUND`, 맨 앞 `0` 무시
- [x] M1-05 Kiro: `page-viewer` task 7 (화면 숫자판·이전/다음·색 버튼) — 합격: mobile 프로젝트 e2e 에서 터치만으로 888 도착, 모든 버튼 48×48px 이상, 색 버튼 4개가 제 번호로 이동. 캡처 `captures/keypad-mobile.png` 열어 대조
- [x] M1-06 Kiro: `page-viewer` task 8 (스크린리더용 글) — 합격: e2e 에서 이동 뒤 `aria-live` 영역 글이 `Page 888. ` 로 시작하고 `{` 가 없다, 격자는 `aria-hidden`
- [x] M1-07 Kiro: `page-viewer` task 9 (속성 기반 테스트 P1~P6, `fast-check`) — 합격: `npm test` → `fail 0`, 출력에 P1~P6 여섯 이름
- [x] M1-08 손 페이지 영어 `pages/en/` 100·101·888·900 (일꾼이 직접 씀, DESIGN §5.1·§7) — 100 에 "Official instructions come first"·"SNAPSHOT" 문구, 101 은 "숫자 3개 누르기" 설명을 10줄 안에. 합격: `npm run build` → `BUILD OK`, `max_page` ≤ 1024
- [x] M1-09 손 페이지 한국어 `pages/ko/` 100·101·888·900 — 합격: `npm run build` → `BUILD OK`(한글 줄 40칸 검사 통과), `ls pages/en | wc -l` 과 `ls pages/ko | wc -l` 같음
- [x] M1-10 Kiro: spec `accessibility-settings` 초안(requirements EARS·design·tasks)을 Kiro 가 쓰게 한다(DESIGN §4.7 을 지시문에 인용) → 일꾼이 §4.7 과 대조해 다른 곳은 Kiro 에게 고치게 한다. 합격: `ls .kiro/specs/accessibility-settings/` 에 파일 3개, `grep -c "THE SYSTEM SHALL" .kiro/specs/accessibility-settings/requirements.md` ≥ 8
- [x] M1-11 Kiro: `accessibility-settings` 구현 ① 901 큰 글씨 + 902 고대비(번호를 한 번 더 눌러 바꾸기, `localStorage`) — 합격: e2e 에서 `9,0,1` `9,0,1` 뒤 글자 크기 ≥ 24px, `9,0,2` `9,0,2` 뒤 글자색이 흰색·노랑뿐. 캡처 `captures/large-text.png`·`captures/high-contrast.png` 열어 대조
- [x] M1-12 Kiro: `accessibility-settings` 구현 ② 903 언어 + 904 움직임 줄이기 + 손 페이지 901~904(en·ko) — 합격: e2e 에서 `9,0,3` `9,0,3` 뒤 100번 제목이 한국어, 새로 고침 뒤에도 유지, `prefers-reduced-motion` 흉내에서 머리줄 초가 안 바뀜
- [x] M1-13 Kiro: spec `offline-cache` 초안(DESIGN §4.4 인용) — 합격: 파일 3개, `THE SYSTEM SHALL` ≥ 6, 한도 `bundle ≤ 102400` 가 requirements 에 있음
- [x] M1-14 Kiro: `offline-cache` 구현(`bundle.<언어>.txt` + `src/sw.js`) + `page-viewer` task 10(저장본 표시) — 합격: e2e 에서 첫 접속 뒤 통신을 끊고 `8,8,8` → 888 이 보이고 상태 줄에 `NO SIGNAL`, `wc -c dist/bundle.en.txt` ≤ 102400
- [x] M1-15 Kiro: hook 2개를 `.kiro/hooks/` 에 Kiro 가 만들게 한다(형식은 Kiro 가 안다 — 지시: "create two agent hooks in .kiro/hooks: ① when a file under pages/ is saved, run npm run build and report budget violations ② when src/viewer.js is saved, run npm test"). 합격: `ls .kiro/hooks | wc -l` ≥ 2, 일꾼이 `pages/en/888.txt` 를 한 글자 고쳐 hook 이 실제로 도는지(또는 CLI 에서 안 돌면 "IDE 에서만 돈다 — 확인 못 함")를 `docs/kiro-usage.md` 에 적는다
- [x] M1-16 손 페이지 199(출처 틀, en·ko) + README "How to use"·"Accessibility" 절 — 합격: `BUILD OK`, README 에 번호표가 DESIGN §5.1 과 같다
- [x] M1-98 처음 하는 사람 통 점검 — e2e `tests/e2e/first-timer.spec.mjs`(Kiro 에게 시킨다): 새 프로필·mobile 화면에서 **숫자판 터치만으로** 100 → 101 → 888 → 901 켜기 → 902 켜기 → 903 한국어 → 100 을 설명 없이 지난다 + 키보드만으로 같은 길. 합격: `npm run e2e` 통과, 플레이어 눈 다섯 칸(처음·손·보이나·장르 상식·갇힘 없음)을 캡처를 열어 보고 STATUS 에 적음
- [!] 감독: M1 검수 — 캡처·통 점검 결과를 보고 계속 / 고쳐 — 기다리는 마일스톤: M2
- [!] 감독: 공개 GitHub 저장소를 만들고(그대로 공개 vs 사본 — DESIGN §11) Pages 를 켠 뒤 DESIGN §9.4 에 주소 두 개를 적는다. 그 뒤 M2-12·M2-15·M3-02·M3-09 의 `[!]` 를 `[ ]` 로 바꾼다 — 기다리는 조각: M2-12, M2-15, M3-02, M3-09

## M2 — 실데이터·사례·보류·실측 (합격: 110·150·190·199·200대·300·800 이 출처·받은 시각과 함께 보이고, 측정값이 실제 숫자다)
- [x] M2-01 Kiro: spec `data-snapshot` 초안(DESIGN §4.5·§4.6·§5.3 판정 결과 인용) — 합격: 파일 3개, `THE SYSTEM SHALL` ≥ 10, "no API key"·"hold"·"missing-person" 요구가 있음
- [x] M2-02 Kiro: `scripts/fetch-kr-shelter.mjs` + `data/SOURCES.json`(주소·받은 시각·sha256·라이선스) — 합격: `npm run fetch` 뒤 `node -e "const s=require('./data/SOURCES.json');console.log(Object.keys(s).length)"` ≥ 1, `shasum -a 256 data/raw/kr-shelter/*` 가 SOURCES 값과 같음. (M0-06 에서 `kr-shelter` 가 `못 씀` 이면 확정된 대체 출처로)
- [x] M2-03 Kiro: 재난문자 적재(`kr-alert` 또는 M0-06 확정 출처) — 사례 날짜분 + 최신분을 `data/raw/` 에. 실종자 문자 걸러 냄. 합격: 단위 테스트 "missing-person alerts are excluded" 통과, SOURCES 에 항목 추가
- [ ] M2-04 Kiro: 사례 페이지 한국어 200~239 생성(빌드가 `data/raw/` 에서 만듦, 상태 `archive`, 원문 그대로·시간순) — 합격: `BUILD OK`, `ls dist/p/ko | grep -c "^2"` ≥ 11, 페이지마다 1,024바이트 이하
- [ ] M2-05 (번역 데이터 14건은 #107 에 완료 `data/translations/`, 남은 건 Kiro 빌드 연결) 사례 영어 번역(일꾼이 직접 번역해 `data/translations/` 에, 문자마다 `UNOFFICIAL TRANSLATION`) + Kiro: 빌드가 영어 200대를 만들게 — 합격: `grep -L "UNOFFICIAL" dist/p/en/2*.txt | wc -l` → `0`(표지 200 제외 가능), 번역 없는 문자는 `hold`(이유: 번역 미검수)
- [ ] M2-06 Kiro: 대피소 페이지 150(지역 목록)·151~179(지역별)·240~249(사례 지역) 생성 — 한 페이지에 다 못 넣으면 쪽 나눔. 합격: `BUILD OK`, e2e 에서 `1,5,0` → 지역 목록, 색 버튼·다음 버튼으로 쪽 넘김
- [ ] M2-07 Kiro: 보류 규칙(`source_url`+`retrieved_at`+해시 셋 다 없으면 `hold`) + 190 목록 + `data/claims/demo-fixture.json`(화면에 `DEMO FIXTURE`) — 합격: 단위 테스트 3개(출처 없음·해시 불일치·정상) 통과, e2e 에서 190 에 `ON HOLD` 와 `DEMO FIXTURE` 글자, 보류 항목 본문은 `dist/` 어디에도 없음(`grep -r` 0건)
- [ ] M2-08 Kiro: 199 를 `SOURCES.json` 에서 자동 생성 + 24시간 넘은 스냅숏에 `SNAPSHOT n DAYS OLD` — 합격: 단위 테스트(가짜 시각 주입)로 `SNAPSHOT 3 DAYS OLD` 확인, 199 에 출처 ID 전부
- [ ] M2-09 Kiro: 110(목록)·111~139(본문) 최신 재난문자 — M0-06 판정이 `못 씀` 이면 110 은 `hold` 이유를 보이는 한 장만. 합격: `BUILD OK`, e2e `1,1,0` 통과, 상태 줄에 출처 ID·받은 시각
- [ ] M2-10 Kiro: `scripts/fetch-usgs-quake.mjs` + 300~309 — 합격: `npm run fetch` 뒤 `BUILD OK`, 300 에 규모·장소·시각(UTC), SOURCES 항목
- [ ] M2-11 Kiro: `.github/workflows/pages.yml`(push → build → Pages 배포, cron 하루 4번 `fetch → build → 배포`, 비밀값 0개) — 합격: `grep -c "secrets\." .github/workflows/pages.yml` → `0`, `grep -c "cron" …` ≥ 1. 실제로 도는지는 M2-12
- [!] M2-12 (주소 대기) 공개 주소에서 배포 확인 — `curl -sI <데모 주소> | head -1` → `200`, `curl -s <데모 주소> | wc -c` 를 STATUS 에 인용, Actions 실행 1회 성공(`gh run list -L 1`)
- [ ] M2-13 Kiro: spec `measurement` 초안 + `scripts/measure.mjs` ① 크기·요청 수(로컬) → `docs/measurements.json` — 합격: `npm run measure` 뒤 JSON 에 `shell_gz_bytes`·`first_view_requests`·`max_page_bytes` 가 숫자, `first_view_requests` = 1
- [ ] M2-14 Kiro: `measure.mjs` ② 느린 3G 흉내(Playwright CDP, 스로틀 값은 DESIGN §6.2 표 값 그대로)에서 첫 화면 글자 보임 시간 5번 중간값 + 끊긴 뒤 이동 시간 + 비교 대상 포털 화면을 **같은 값**으로 5번 — 합격: JSON 에 `ours_local`·`reference_portal` 둘 다 `runs: 5`, 스로틀 값·잰 시각·브라우저 버전 기록. 포털이 자동 접속을 막으면 그 칸은 `NOT MEASURED` + 이유
- [!] M2-15 (주소 대기) 공개 주소 측정 — `npm run measure -- --url <데모 주소>` → JSON `ours_public` 채움
- [ ] M2-16 Kiro: 800 페이지를 `measurements.json` 에서 생성(없는 값은 `NOT MEASURED`) + 일꾼이 DESIGN §6.3 표에 측정값 옮겨 적기(목표 §6.2 는 안 건드림) — 합격: 단위 테스트 "missing value renders NOT MEASURED", `grep -c "미측정" docs/DESIGN.md` 가 줄어듦(남은 칸은 이유 표기)
- [ ] M2-17 Kiro: 사례 원문 대조 테스트 — `dist/p/ko/2NN` 본문이 `data/raw/` 원문과 글자 단위로 같은지(줄바꿈·쪽 나눔만 허용) — 합격: `npm test` → `fail 0`, 테스트 이름 "case pages match source verbatim"
- [ ] M2-18 Kiro: 접근성 자동 검사(`@axe-core/playwright`, 100·110·150·190·200·901 켠 상태·902 켠 상태) — 합격: e2e 에서 serious·critical 위반 0, 대비 4.5:1 미만 글자색 0
- [ ] M2-98 처음 하는 사람 통 점검 — e2e `tests/e2e/disaster-walk.spec.mjs`: 숫자판만으로 100 → 110 → 문자 한 건 → 150 → 지역 → 190 → 199 → 200 → 사례 문자 3건 → 800, 그다음 통신 끊고 같은 길. 합격: `npm run e2e` 통과, 캡처 6장을 열어 보고 플레이어 눈 다섯 칸 + "출처·시각이 모든 데이터 페이지에 보이나" 를 STATUS 에
- [!] 감독: M2 검수 — 사례 원문·영어 번역·측정값(§6.3)이 실제와 맞는지, 과장 문구 없는지 — 기다리는 마일스톤: M3

## M3 — 제출물 (합격: `제출본/` 만 보고 사람이 30분 안에 제출할 수 있다 — **12/3 까지**)
- [x] M3-01 `README.md` 영어 완성(일꾼) — What / Why teletext / How to use / Measured numbers(§6.3 값만, 잰 조건) / Data sources & licences / How it was built with Kiro(`.kiro/` 안내) / Honest limits / License. 합격: `grep -ci "real-time\|live data" README.md` → `0`, 숫자마다 잰 날짜
- [!] M3-02 (주소 대기) README·`제출본/` 글에 공개 저장소·데모 주소 넣기 — 합격: `grep -c "미정\|TBD" README.md 제출본/*.md` → `0`
- [x] M3-03 `제출본/devpost-description.md`(영어: Inspiration / What it does / How we built it / Challenges / Accomplishments / What we learned / What's next, 카테고리 Resurrection 이유 한 단락) — 합격: 파일 있음, 측정 숫자가 `docs/measurements.json` 과 같음, "saved lives"·"replaces" 0건
- [x] M3-04 `제출본/kiro-usage-writeup.md`(영어: steering·spec·hooks·CLI 위임을 어떻게 썼나, `docs/kiro-usage.md` 의 실제 숫자 — 호출 수·통과율·재시도, 가장 잘 된 지시 1개와 실패 1개 원문, "첫 spec 은 기획 단계에서 사람이 방향을 잡아 썼다" 밝힘) — 합격: 인용 숫자가 `docs/kiro-usage.md` 줄 수와 같음(명령으로 세어 STATUS 인용)
- [x] M3-05 `제출본/video-script.md`(영어, **3분 미만** — 낭독 400단어 이하) + 화면 목록 표(초 / 화면 / 누를 숫자 / 내레이션 / 자막) — 흐름: 문제 15초 → 숫자 3개 시연 → 사례 재현 → 보류 페이지 → 큰 글씨·끊김 → 측정값 800 → Kiro spec·hook 화면 30초 → 맺음. 음악 없음(또는 무음). 합격: `wc -w` 내레이션 ≤ 400, 화면 목록 합계 ≤ 175초
- [ ] M3-06 Kiro: `scripts/record-footage.mjs`(Playwright 영상 녹화로 M3-05 화면 목록을 그대로 눌러 `제출본/footage/*.webm` 생성 — 깃 제외) — 합격: `ls 제출본/footage/*.webm | wc -l` ≥ 1, `git status --porcelain 제출본/footage` 빈 출력
- [ ] M3-07 `제출본/rules-checklist.md` — 요강(https://kiroween.devpost.com/rules) 제출 조건을 한 줄씩 옮기고 줄마다 충족 증거(파일·명령 출력) / 사람 몫 / 미충족. 합격: "미충족" 0, 사람 몫 줄마다 주소
- [x] M3-08 공개 전 점검(일꾼, #43 1차 — M3-98 에서 다시) — 실명·이메일·전화(기관 대표번호 제외)·키·토큰 검색, `.kiro` 무시 여부, LICENSE, 큰 파일. 합격: `git check-ignore -q .kiro; echo $?` → `1`, `git ls-files .kiro | wc -l` ≥ 12, `git grep -nIE "@[a-z0-9-]+\.(com|net|kr)|AKIA|api[_-]?key\s*[:=]" -- . ':!docs/conventions' ':!loop' ':!tools' | wc -l` 결과를 한 줄씩 판정해 STATUS 에, `git ls-files | xargs ls -l | awk '$5>1000000' | wc -l` → `0`
- [!] M3-09 (주소 대기) 링크 검사 — README·`제출본/*.md` 의 주소 전부 `curl -sIL -o /dev/null -w "%{http_code}"` → 200
- [x] M3-10 `제출본/SUBMIT.md`(한국어, 사람용 순서표) — ① 영상: `제출본/footage/` + 원고로 녹화·편집 → https://studio.youtube.com 에 **공개** 업로드(3분 미만, 저작권 음악 금지) ② https://kiroween.devpost.com/ 제출 양식 칸별로 붙일 글(파일 경로)·카테고리 Resurrection·저장소 주소·데모 주소·영상 주소 ③ 마감 12/5 07:00 KST. 합격: 단계마다 주소 또는 파일 경로
- [ ] M3-98 처음 하는 사람 통 점검 — 새 `git clone` 에서 README 대로 설치·빌드·테스트·`npm run serve` 뒤 e2e 전체 + `제출본/rules-checklist.md` 를 위에서 아래로 다시 대조. 합격: 명령 종료 코드 전부 0, 체크리스트 "미충족" 0
- [!] 감독: 최종 검수 — README·Devpost 글·활용 글·원고의 숫자와 사실 대조, 저장소 공개 상태 확인 — 12/3
- [!] 사람: 영상 녹화·편집 뒤 유튜브 **공개** 업로드 — https://studio.youtube.com · 원고 `제출본/video-script.md` · 재료 `제출본/footage/` — 12/4 까지
- [!] 사람: Devpost 제출 — https://kiroween.devpost.com/ · 순서 `제출본/SUBMIT.md` — **12/5(토) 07:00 KST 마감, 연장 없음**

## 나중에 (순서 안 정함)
- 다른 나라 재난 피드 추가(같은 GT1 형식)
- 실제 저속 회선(2G 흉내·기지국 혼잡)에서 재기
- 문자방송식 "숨긴 글 보기"(reveal) 키
