# Ghost Teletext — 영상 원고 (영어, 3분 미만)

> 상태: 초안. 측정 숫자(M2-14)·Kiro 호출 수(`docs/kiro-usage.md`)가 나오기 전이라 **숫자는 말하지 않는다** — 화면 800 과 spec 화면을 보여 주기만 한다. 숫자가 확정되면 사람이 낭독 때 화면의 값을 읽는다.
> 음악 없음. 사례 화면(200번대)에는 농담·유령 말투 없음 (DESIGN §5.4).
> 금지: "real-time", "live", "would have saved" 류 주장. 데이터는 스냅숏이다.

## 화면 목록

| # | 초 | 화면 | 누를 숫자 | 내레이션 | 자막 |
|---|---|---|---|---|---|
| 1 | 15 | 느리게 로딩되는 무거운 화면(비교 대상 포털, 깎아내리지 않음) → 검정 화면 | — | When a disaster hits, networks jam. Heavy pages stall exactly when people need them. | Heavy pages stall when networks jam. |
| 2 | 20 | 100 목차 | 1 0 0 | Ghost Teletext is a lifeline you put in front of that. It is plain text pages, opened by three digits. No login. No app store. | Three digits. One page. |
| 3 | 20 | 888 시험 화면 → 777 없는 페이지 | 8 8 8, 7 7 7 | The grid, eight colours, block letters. A missing page says so, in the same shape, and points you home. | Missing page? Same shape, back to 100. |
| 4 | 30 | 200 사례 표지 → 사례 문자 몇 건 | 2 0 0, 다음 | We replay the March 2025 Gyeongbuk wildfire in Yeongdeok: the real alert messages, verbatim, in time order, with source and time on every page. | Verbatim. Time-ordered. Sourced. |
| 5 | 15 | 190 보류 목록 | 1 9 0 | Anything we cannot trace to a source goes on hold. We show why, not a guess. | On hold: no source, no page. |
| 6 | 20 | 902 고대비·901 큰 글씨 → 오프라인 | 9 0 1, 9 0 1, 9 0 2, 9 0 2 | Large text and high contrast are one number away. After the first load, every page is saved on the device, so it still opens with no signal. | Offline copy. No signal needed. |
| 7 | 15 | 800 측정값 | 8 0 0 | Page 800 shows what we measured, under which conditions. Numbers we have not measured say so. | Measured, not promised. |
| 8 | 30 | Kiro 화면: `.kiro/specs/` 파일 목록 → spec 한 장 → `.kiro/hooks/` | — | We built it with Kiro. Specs came first: requirements, design, tasks. Steering files held our rules. Hooks rebuilt pages and checked the size budget on every save. Kiro CLI did the implementation. We checked every result. | Specs. Steering. Hooks. CLI. |
| 9 | 10 | 100 목차, 맨 아래 상태 줄 | — | Resurrecting a 1970s idea for the worst day of the network. | Ghost Teletext |

합계: 15+20+20+30+15+20+15+30+10 = **175초** (한도 175초, 3분 미만).

## 낭독 전문 (내레이션만)

When a disaster hits, networks jam. Heavy pages stall exactly when people need them.
Ghost Teletext is a lifeline you put in front of that. It is plain text pages, opened by three digits. No login. No app store.
The grid, eight colours, block letters. A missing page says so, in the same shape, and points you home.
We replay the March 2025 Gyeongbuk wildfire in Yeongdeok: the real alert messages, verbatim, in time order, with source and time on every page.
Anything we cannot trace to a source goes on hold. We show why, not a guess.
Large text and high contrast are one number away. After the first load, every page is saved on the device, so it still opens with no signal.
Page 800 shows what we measured, under which conditions. Numbers we have not measured say so.
We built it with Kiro. Specs came first: requirements, design, tasks. Steering files held our rules. Hooks rebuilt pages and checked the size budget on every save. Kiro CLI did the implementation. We checked every result.
Resurrecting a 1970s idea for the worst day of the network.

## 확인 필요 (녹화 전)
- 영덕 사례 문자 건수·날짜는 `docs/case-facts.md` 와 실제 200번대 페이지가 있어야 확정(M2-04 뒤).
- 4번 "March 2025 Gyeongbuk wildfire" 표현은 case-facts 의 출처 있는 문장만 쓴다.
- 8번 "Hooks" 문장은 M1-15 가 끝나야 사실이다. 안 되면 그 문장을 지운다.
- 7번 화면은 M2-16 이 끝나야 있다.
