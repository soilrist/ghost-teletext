# 요강 체크리스트 (Kiroween 2026)

> 출처: `판정.md` §3 (2026-11-23 확인, 요강 2026-11-16 개정판). 이번 바퀴(#22)에 요강 원문(https://kiroween.devpost.com/rules)을 WebFetch 로 열려 했으나 HTTP 403 — **원문 대조는 못 했다.** 감독이 원문과 한 번 대조해 달라. 상태: 충족(증거) / 사람 몫(주소) / 미충족(아직 안 만듦).

| # | 요강 조건 | 상태 | 증거·주소 |
|---|---|---|---|
| 1 | Kiro 로 만든 작동하는 앱 | 미충족 | M1·M2 진행 중 (Kiro 한도 소진 막힘, INBOX) |
| 2 | 접속 URL (로그인 없이) | 미충족 | M2-11 Pages 배포 대기 |
| 3 | 3분 미만 데모 영상, 유튜브 공개, 저작권 음악 금지 | 사람 몫 | 녹화·업로드 https://studio.youtube.com (원고 M3-05, 순서 M3-10) |
| 4 | 공개 GitHub 저장소(GitLab 불가) | 사람 몫 | 새 저장소 만들기 https://github.com/new (공개) |
| 5 | 오픈소스 라이선스 파일 | 충족 | `LICENSE` 첫 줄 `MIT License` |
| 6 | 루트 `/.kiro` (specs·hooks·steering), `.gitignore` 에 넣지 않기 | 충족 | `git check-ignore -q .kiro` → 종료 코드 1(무시 안 됨). `git ls-files .kiro` 17개: hooks 2·specs 12(4개 spec 각 3파일)·steering 3 |
| 7 | 기능 설명 글(영어) | 충족(초안) | `제출본/devpost-description.md` 735단어. 측정값은 아직 없어 숫자 인용 없음 — 측정(M2) 뒤 다시 대조 |
| 8 | Kiro 활용 글(영어) | 충족(초안) | `제출본/kiro-usage-writeup.md` 933단어, 숫자는 `docs/kiro-usage.md` 출처. Kiro 한도 소진 뒤 호출 수가 바뀌면 갱신 |
| 9 | 카테고리 1개 선택 (Resurrection) | 사람 몫 | 제출 양식 https://kiroween.devpost.com/ |
| 10 | 제출 기간(10/30~) 안에 새로 만든 것 | 충족(이력) | `git log --reverse` 첫 커밋 날짜로 M3-98 에서 재확인 |
| 11 | 마감 2026-12-04 14:00 PT = 12/5 07:00 KST | 사람 몫 | https://kiroween.devpost.com/ 에서 제출 버튼 |
| 12 | Devpost 가입·제출 | 사람 몫 | https://devpost.com/ |
| 13 | 상금 수령 시 W-8BEN | 사람 몫(수상 뒤) | 요강 원문 확인 필요 |

미충족 2줄(1·2)은 M1·M2 가 채운다(6행은 #108 에 충족으로 바꿈, 요강 원문은 이번에도 403). M3-98 에서 다시 대조해 0 으로 만든다.
