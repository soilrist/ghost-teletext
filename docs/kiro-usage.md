# Kiro 사용 기록

> 규칙: `docs/DESIGN.md` §9.2-7. Kiro 를 부를 때마다 한 줄. 숫자는 실제 값만.

| 날짜시각 | 조각 | spec/task | 지시 요지 | 걸린 시간 | 호출 수 | 결과 | 바뀐 파일 수 | 일꾼 손질 줄 수 | 커밋 |
|---|---|---|---|---|---|---|---|---|---|
| 2026-11-23 15:06 | INBOX 지시(연결 확인) | 없음 | `kiro-cli whoami`(GitHub 로그인 확인) + `chat --no-interactive --trust-all-tools "Reply with the single word READY"` → 응답 `READY` | 5초 | 1 | 통과 | 0 | 0 | 이 커밋 |
| 2026-11-23 | M0-03 | page-viewer task 1 | 프로젝트 뼈대(package.json·build.mjs·src·pages 100/888·smoke 테스트), 합격 명령 지정 | 8분 31초 | 1 | 통과 | 9 | 0 | 9cf6bd0 |
| 2026-11-23 16:10 | M0-07 | page-viewer task 2 | Playwright 설치·config(desktop/mobile)·스모크 시험, page 100 표시 최소 배선 | 3분 12초 | 1 | 통과 | 6 | 0 | 912749b |
| 2026-11-23 16:34 | M1-01 | page-viewer task 3 | GT1 파서·넓은 글자 칸(cellWidth·rowWidth·parsePage·plainText)과 parser 시험, 거절 이유 4종 이름 지정 | 약 12분(16:34~16:46, 9분 넘음) | 1 | 통과 | 4 | 0 | 이 바퀴 feat 커밋 |
| 2026-11-23 16:50 | M1-02 | page-viewer task 4 | 빌드 한도(1,024바이트·40칸·`{b}`·쉘 8,192 gz)와 build 시험·불량 픽스처 | 약 22분(9분 초과 호출 3번: 9:02 시간초과·8:20 시간초과·4:55) | 3 | 통과(3번째에) | 5 | 0 | 이 바퀴 feat 커밋 |
| 2026-11-23 17:17 | M1-03 | page-viewer task 5 | 40×24 격자(layoutRow·renderPage·8색 CSS)와 grid e2e·layout 시험, 캡처 저장 | 약 9분(17:17~17:27) | 1 | 통과(글자 크기 1줄 손질 후) | 5 | 2 | 67f9060 |
| 2026-11-23 18:48 | M1-04 | page-viewer task 6 | 세 자리 이동 전체(로직·배선·단위·e2e) 한 번에 지시 | 약 9분 20초(시간초과, 파일 0개 씀) | 1 | 실패 | 0 | 0 | - |
| 2026-11-23 18:58 | M1-04 | page-viewer task 6 (1부) | entryReducer·키보드·해시 이동·없는 페이지·101 페이지·entry 단위 시험(e2e 제외) | 약 5분 15초 | 1 | 통과 | 3 | 0 | f5ef3c3 |
| 2026-11-23 19:03 | M1-04 | page-viewer task 6 (2부) | tests/e2e/nav.spec.mjs 작성 | 약 20초 | 1 | 실패(사용량 한도 `UsageLimitReachedError`) | 0 | 0 | - |
| 2026-11-30 18:12 | M1-04 | page-viewer task 6 (2부) | tests/e2e/nav.spec.mjs 작성(8,8,8·#101·7,7,7·앞 0) | 약 6분 13초 | 1 | 통과 | 2 | 0 | 이 바퀴 test 커밋 |
| 2026-11-30 18:23 | M1-05 | page-viewer task 7 | 숫자판·이전/다음·색 버튼과 keypad e2e, 캡처 | 약 9분 20초(시간초과, 429 한도 대기 5분) | 1 | 부분(e2e 2개 실패) | 7 | 0 | - |
| 2026-11-30 18:33 | M1-05 | page-viewer task 7 (재시도) | 색 버튼 실패 2개 고침(pages/en/888.txt 색 줄 1줄) | 약 48초 | 1 | 통과 | 8 | 0 | 이 바퀴 feat 커밋 |
| 2026-11-30 18:38 | M1-06 | page-viewer task 8 | 스크린리더 글(#sr)·sr.spec.mjs | 약 1분 2초 | 1 | 통과 | 3 | 0 | 이 바퀴 feat 커밋 |
| 2026-11-30 18:42 | M1-07 | page-viewer task 9 | 속성 기반 테스트 P1~P6(fast-check) | 약 1분 51초 | 1 | 통과 | 4 | 0 | 이 바퀴 test 커밋 |
| 2026-11-30 18:50 | M1-10 | accessibility-settings spec 초안 | requirements·design·tasks 3개 작성(코드 없음) | 약 1분 42초 | 1 | 통과 | 3 | 0 | 이 바퀴 feat 커밋 |
| 2026-11-30 18:53 | M1-11 | accessibility-settings task 1~3 | 설정 상태 함수·901~904 페이지·시작 적용·단위/e2e | 약 9분 53초 | 1 | 통과 | 11 | 0 | 이 바퀴 feat 커밋 |
| 2026-11-30 19:07 | M1-11 | accessibility-settings task 4~6 | 확인 토글·CSS 3종·{VAL} 치환·단위/e2e | 약 2분 12초 | 1 | 통과 | 5 | 0 | 7cf21f2 |
| 2026-11-30 19:13 | M1-12 | accessibility-settings task 7~8 | 언어 라우팅·EN ONLY 대체·시계 초 끄기·e2e | 약 2분 58초 | 1 | 통과 | 4 | 0 | 이 바퀴 feat 커밋 |
| 2026-11-30 19:20 | M1-13 | offline-cache spec 초안 | requirements·design·tasks 3파일(DESIGN §4.4) | 약 1분 49초 | 1 | 통과 | 3 | 13(숫자 `102 400`→`102400` 기계적 치환) | 이 바퀴 커밋 |
| 2026-11-30 19:23 | M1-14 | offline-cache task 1~3 | 번들 빌드·102400 한도·parseBundle·sw.js·단위 시험 | 약 2분 14초 | 1 | 통과 | 6 | 0 | 8306496 |
| 2026-11-30 19:31 | M1-14 | offline-cache task 4 | 부트스트랩 registerSW·__P100__·1요청 e2e | 약 2분 11초 | 1 | 통과 | 4 | 0 | 이 바퀴 feat 커밋 |
| 2026-11-30 19:37 | M1-14 | offline-cache task 5~6 | 번들 로드·updateStatusRow·SAVED | 약 4분 10초 | 1 | 실패(UsageLimitReachedError, 변경 되돌림) | 0 | 0 | 없음 |
| 2026-12-01 09:05 | M1-14 | offline-cache task 5~6 | 번들 로드·updateStatusRow·SAVED·셸 크기 확보 | 9분(시간 제한으로 중단) + 약 1분 39초 | 2 | 통과(2번째 호출에서 마무리) | 5 | 0 | 6bf70e9 |
| 2026-12-01 09:20 | M1-14 | offline-cache task 7 | 언어 전환 번들 로드·bundleStore·e2e | 약 3분 6초 | 1 | 통과 | 4 | 0 | 이 바퀴 feat 커밋 |
| 2026-12-01 09:35 | M1-14 | offline-cache task 8 | 오프라인 e2e·110/150 자리표시 | 약 6분 30초 | 1 | 통과 | 7 | 0 | 6a099d0 |
| 2026-12-01 09:43 | M1-15 | hook 2개 | .kiro/hooks 에 FileSave hook 2개(pages/ → npm run build, src/viewer.js → npm test) | 약 28초 | 1 | 통과 | 2 | 0 | 이 바퀴 feat 커밋 |
| 2026-12-01 09:45 | M1-15 | hook 작동 시험 | pages/en/888.txt 한 글자 수정 후 hook 실행 여부 확인(수정은 되돌림) | 약 13초 | 1 | hook 안 돎(CLI 비대화형에서 HOOK 출력 못 받음 — IDE 에서만 도는지는 확인 못 함) | 0 | 0 | - |
| 2026-12-01 09:48 | M1-98 | e2e 통 점검 | `tests/e2e/first-timer.spec.mjs`(숫자판 터치만 + 키보드만, 100→101→888→901 켬→902 켬→903 한국어→100) | 17분 44초(9분 초과 — 큰 지시 하나) | 1 | 통과(`87 passed`) | 2 + 캡처 30장 | 0 | 이 바퀴 test 커밋 |
| 2026-12-01 10:13 | M2-01 | spec data-snapshot | requirements(EARS 10항목)·design·tasks 초안 작성 | 2분 37초 | 1 | 통과(파일 3개, SHALL 47줄) | 3 | 0 | 이 바퀴 feat 커밋 |
| 2026-12-01 10:20 | M2-02 | data-snapshot task 1 + task 3 중 kr-shelter | fetch 조정 스크립트·SOURCES.json·demo-fixture·fetch-kr-shelter | 2분 13초 | 1 | 통과 | 5 | 0 | 이 바퀴 feat 커밋 |
| 2026-12-01 10:26 | M2-03 | data-snapshot task 3 중 kr-alert | fetch-kr-alert.mjs + 실종 문자 걸름 함수 + 단위 테스트 | 1분 37초 | 1 | 통과 | 3 | 0 | 이 바퀴 feat 커밋 |
| 2026-12-01 10:51 | M2-04 | data-snapshot task 6 중 case-replay | generateCaseReplayPages + 빌드 연결 + 201 fixture 이전 | 7분 17초 | 1 | 실패(UsageLimitReachedError, 월 한도 소진) | 0 (build.mjs 2줄은 되돌림) | 0 | 없음 |

## Hook 작동 확인 (M1-15, 2026-12-01)
- `.kiro/hooks/pages-build.json`(pages/ 저장 → `npm run build`), `.kiro/hooks/viewer-test.json`(src/viewer.js 저장 → `npm test`) — Kiro 가 만들었다. `ls .kiro/hooks | wc -l` = 2.
- 시험: Kiro CLI 로 `pages/en/888.txt` 를 한 글자 고치게 했더니 **hook 출력이 세션에 오지 않았다**(hook 안 돎). Kiro 말로는 FileSave hook 은 IDE 에서 저장할 때 도는 것으로 보이며, CLI 비대화형에서는 확인 못 했다. **IDE 에서만 돈다 — 확인 못 함.** 수정은 `git checkout` 으로 되돌렸다.
