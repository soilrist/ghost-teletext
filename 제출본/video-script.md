# Ghost Teletext — 영상 원고 (영어, 약 2분)

> 상태: 실제 만든 범위만 담은 최종본(2026-12-04). 없는 화면(190·200번대·300·800)은 찍지 않는다.
> 데모 주소: https://soilrist.github.io/ · 저장소: https://github.com/soilrist/ghost-teletext
> 음악 없음. 측정 숫자는 말하지 않는다(측정한 적 없음).
> 금지: "real-time", "live", "would have saved" 류 주장. hook 이 "돌았다"고 말하지 않는다(파일만 있고, 도는 것은 확인 못 함).

## 화면 목록

| # | 초 | 화면 | 누를 숫자 | 내레이션 | 자막 |
|---|---|---|---|---|---|
| 1 | 12 | 100 목차 (데모 주소 첫 화면) | — | This is Ghost Teletext. A dead 1970s screen, brought back as a small web app. Forty columns, twenty-four rows, and you open a page by typing three digits. | Three digits. One page. |
| 2 | 7 | 101 도움말 | 1 0 1 | Page 101 is the help page. It fits on one screen. | 101 Help |
| 3 | 9 | 888 시험 화면 | 8 8 8 | Page 888 is the test card: eight colours, block characters, and wide Korean letters. | 888 Test card |
| 4 | 8 | 777 없는 페이지 | 7 7 7 | Page 777 does not exist. The app says so and points back to the index. | Missing page? It says so. |
| 5 | 11 | 110 경보 (빈 스냅숏 안내) | 1 1 0 | Page 110 is the alerts page. No alert data is connected yet, so it says there are none in the snapshot. Wiring that data in is our next step. | No data yet. The page says so. |
| 6 | 6 | 900 설정 | 9 0 0 | Page 900 lists the settings. Each one is a page number. | 900 Settings |
| 7 | 8 | 901 큰 글씨 켬 | 9 0 1, 9 0 1 | Type 901, then 901 again, and large text turns on. | 901 Large text |
| 8 | 7 | 902 고대비 켬 | 9 0 2, 9 0 2 | 902 does the same for high contrast. | 902 High contrast |
| 9 | 8 | 903 한국어로 바꿈 | 9 0 3, 9 0 3 | 903 switches the language to Korean. | 903 English / Korean |
| 10 | 6 | 100 목차 (한국어) | 1 0 0 | Back at 100, the index is now in Korean. | 100 목차 |
| 11 | 9 | GitHub: `.kiro/specs/` 폴더 목록 (4개) | — | We built it with Kiro. The repository has four specs in the kiro specs folder. | Kiro specs: 4 |
| 12 | 9 | GitHub: spec 파일 하나 (`page-viewer/tasks.md`) | — | Each spec has requirements, a design, and a task list. Kiro's command line tool worked through the tasks one at a time. | Requirements. Design. Tasks. |
| 13 | 9 | GitHub: `.kiro/hooks/` (2개 파일) | — | Kiro also wrote two hook files: build when a page is saved, and test when the viewer is saved. | Kiro hooks: 2 files |
| 14 | 9 | GitHub: `.kiro/steering/` (3개 파일) | — | Steering files hold our rules, such as the one kilobyte page limit. Kiro's monthly quota ran out before the data pages, so we shipped the tested core. | Steering. Tested core shipped. |

합계: 12+7+9+8+11+6+8+7+8+6+9+9+9+9 = **118초** (한도 120초). 내레이션 223단어(한도 300 미만).

## 낭독 전문 (내레이션만)

This is Ghost Teletext.
A dead 1970s screen, brought back as a small web app.
Forty columns, twenty-four rows, and you open a page by typing three digits.
Page 101 is the help page.
It fits on one screen.
Page 888 is the test card: eight colours, block characters, and wide Korean letters.
Page 777 does not exist.
The app says so and points back to the index.
Page 110 is the alerts page.
No alert data is connected yet, so it says there are none in the snapshot.
Wiring that data in is our next step.
Page 900 lists the settings.
Each one is a page number.
Type 901, then 901 again, and large text turns on.
902 does the same for high contrast.
903 switches the language to Korean.
Back at 100, the index is now in Korean.
We built it with Kiro.
The repository has four specs in the kiro specs folder.
Each spec has requirements, a design, and a task list.
Kiro's command line tool worked through the tasks one at a time.
Kiro also wrote two hook files: build when a page is saved, and test when the viewer is saved.
Steering files hold our rules, such as the one kilobyte page limit.
Kiro's monthly quota ran out before the data pages, so we shipped the tested core.

## 녹화 메모
- 설정은 같은 번호를 두 번 눌러야 켜진다(901·902·903 모두). 처음 누르면 설명 페이지만 열린다.
- 7번에서 큰 글씨를 켜면 줄이 화면 폭에 맞게 다시 나뉜다. 그대로 찍는다.
- 5번 화면 글자는 "No current alerts in snapshot." — 자료가 아직 페이지에 연결되지 않았다는 뜻이다. 자료가 있는 것처럼 말하지 않는다.
- 100 목차에 190·200·300 줄이 보이지만 그 번호는 누르지 않는다(아직 없는 페이지, 누르면 없는 페이지 안내가 나온다).
- 11~14번은 로그아웃 상태 브라우저로 GitHub 공개 저장소를 연다.
