# 제출 순서표 (사람용) — Kiroween 2026

> **마감: 2026-12-05(토) 07:00 KST (= 12/4 14:00 PT). 연장 없음.** 12/4 밤에 하지 말고 **12/4 낮까지** 끝낸다.
> 제출·계정·폼 입력은 사람이 한다. 이 폴더는 붙여 넣을 글과 파일까지만 만들어 둔다.
> 상태: 초안(#28). `미정` 으로 표시한 칸은 아직 없는 것 — 아래 "시작 전 확인" 이 다 채워진 뒤에 따라 한다.

## 0. 시작 전 확인 (하나라도 아니면 제출 금지)
| # | 확인 | 어디서 | 지금 |
|---|---|---|---|
| a | 공개 GitHub 저장소가 있고 로그아웃 상태 브라우저로 열린다 | 주소: https://github.com/soilrist/ghost-teletext | 있음 (2026-12-04) |
| b | 저장소 루트에 `.kiro/` 가 보이고(specs·hooks·steering) `.gitignore` 에 `.kiro` 가 없다 | 저장소 첫 화면 | 파일 6개, hooks 없음 — 미충족 |
| c | 데모 주소가 로그인 없이 열린다 | 주소: https://soilrist.github.io/ | 있음 (2026-12-04, soilrist.github.io 저장소에 dist 복사본) |
| d | `LICENSE` 가 저장소에 있다 | 저장소 첫 화면 | 있음 (`MIT License`) |
| e | README·`제출본/*.md` 에 `미정`·`TBD` 가 0개 | `grep -c "미정\|TBD" README.md 제출본/devpost-description.md 제출본/kiro-usage-writeup.md` | M3-02 에서 확인 |
| f | `제출본/rules-checklist.md` 의 「미충족」 0줄 | 같은 폴더 | M3-98 에서 확인 |

## 1. 영상 (3분 미만, 유튜브 **공개**, 저작권 음악 금지)
1. 재료: `제출본/footage/` 의 `.webm` (깃에는 없음 — 이 컴퓨터 폴더에만). 없으면 아직 M3-06 이 안 끝난 것.
2. 원고: `제출본/video-script.md` — 화면 목록 표 9줄(합계 175초)과 「낭독 전문」. 영어로 읽는다.
3. 녹화·편집: 아무 편집 앱. **음악 넣지 않는다**(무음 또는 목소리만). 길이 3분(180초) 미만 확인.
4. 올리기: https://studio.youtube.com → 만들기 → 동영상 업로드 → 공개 범위 **공개**(일부 공개·비공개는 실격 위험) → 아동용 아님.
5. 시크릿 창(로그아웃)으로 영상 주소가 열리는지 본다. 주소: https://youtu.be/bE8mZWFgKiY (2026-12-04 공개, mindkiln dev 채널)

## 2. 공개 저장소·데모 주소 (감독과 함께)
- 저장소: https://github.com/new → **Public**. 이 폴더 그대로 올릴지 사본으로 올릴지는 DESIGN §11 대로 감독이 정한다.
- 데모: GitHub Pages(`.github/workflows/pages.yml`) 배포가 한 번 성공한 주소. 열어서 100 페이지가 보여야 한다.
- 두 주소를 README·`제출본/` 글의 `미정` 자리에 넣는다(ROADMAP M3-02).

## 3. Devpost 제출 (https://kiroween.devpost.com/ → 로그인 → Enter / Submit)
Devpost 가입 계정은 https://devpost.com/ 에서 미리 만든다. 아래는 양식 칸 → 붙일 것.

| 양식 칸 | 붙일 것 |
|---|---|
| 프로젝트 이름 | `Ghost Teletext` |
| 한 줄 소개(Tagline) | `제출본/devpost-description.md` 의 `## Tagline` 한 줄 |
| 설명(Inspiration ~ What's next) | `제출본/devpost-description.md` 의 `## Inspiration` 부터 `## What's next` 까지 그대로 |
| Built with | 같은 파일 맨 아래 `## Built with` 한 줄 |
| 카테고리(1개만) | **Resurrection** — 이유 단락은 같은 파일 `## Why Resurrection` |
| Kiro 활용 글 | `제출본/kiro-usage-writeup.md` 전체 (칸이 없으면 설명 글 끝에 붙임) |
| 데모 영상 주소 | 위 1번 5단계 주소 |
| 데모(앱) 주소 | 위 2번 데모 주소 |
| 공개 저장소 주소 | 위 2번 저장소 주소 |
| 팀 | 본인 1명(최대 3명) |

붙이기 전에 한 번씩 본다: 글에 `real-time`·`live data`·`saved lives`·`replaces` 가 없는지(`grep -ci "real-time\|live data\|saved lives\|replaces" 제출본/devpost-description.md` → `0`), 측정 숫자가 800 페이지 값과 같은지.

## 4. 제출 직후
1. Devpost 프로젝트 페이지를 **로그아웃 상태**로 열어 영상·저장소·데모 링크가 전부 열리는지 클릭해 본다.
2. 마감 전이면 수정 가능, 마감 뒤엔 못 고친다. 이상하면 12/5 07:00 KST 전에 고친다.
3. 완료되면 총감독에게 알려 `loop/` 를 끈다.

## 5. 수상 뒤 (지금은 안 해도 됨)
- 상금은 외국인 기준 **W-8BEN** 제출 + 미국 원천징수 가능성(비율은 요강 원문으로 확인 필요).
- 발표 2027-02-03 무렵.

## 막혔을 때
- Kiro 크레딧 신청은 **12/2(수) 05:00 KST** 까지(승인 최대 48업무시간). 한도가 풀리지 않으면 신청 먼저.
- 요강 원문(https://kiroween.devpost.com/rules)은 일꾼이 403 으로 못 열었다. 제출 전에 사람이 한 번 읽어 `제출본/rules-checklist.md` 와 대조.
