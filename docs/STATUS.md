# STATUS — 바퀴 기록

> 루프의 기억. **최근 것이 위.** 1200줄 넘으면 감독이 `loop/ctl.sh tidy` 로 오래된 것부터 `docs/archive/STATUS-YYYY-MM-DD.md` 로 옮긴다.
> 한 바퀴 = 아래 형식 한 덩어리. 검사는 층마다 **통과 / 실패 / 못 함** 중 하나로 (못 한 걸 통과라 쓰지 않는다).
> **"지금 상태" 는 일지가 아니라 현황판** — 15줄 이내, 덧붙이지 말고 바뀐 줄만 고쳐 쓴다 (25줄을 넘으면 루프 커밋이 거절된다). 한 일은 아래 바퀴 기록에. 감독이 직접 한 일도 `## #감독 · 날짜 · 요지` 덩어리로 아래에.

## 지금 상태 (루프가 매 바퀴 고쳐 씀, 감독이 바로잡을 수 있음)
- 마일스톤: M0 뼈대 — 0/10 조각 (Kiro 연결 확인만 끝남)
- 브랜치: develop
- 다음 조각: M0-01 (`.gitignore` 정리)
- 막힌 것: 없음 (Kiro 로그인 정상)
- 사람만 할 수 있는 것(`[!] 사람:`): 없음
- 사람 답 기다리는 것: 🔴 0개 / 🟡 가정 0개
- 감독이 눈으로 봐야 할 것: 없음

---

## #0001 · 2026-11-23 15:10 · INBOX 지시(Kiro 기록 표)
- 계획: `docs/kiro-usage.md` 표 + Kiro 연결 확인 / 고른 이유: INBOX 1번(지시)
- 한 것: 표 머리(§9.2-7 칸 그대로) 작성. `kiro-cli whoami` → `Logged in with GitHub`. `kiro-cli chat --no-interactive --trust-all-tools "Reply with the single word READY"` → `READY` (5초). 첫 기록 줄 적음.
- 커밋: 이 커밋 (`docs(status)`/`docs(kiro)`)
- 검사: 1층 못 함(코드 없음, 문서 조각) / 2층 통과(`head -5 docs/kiro-usage.md` 에 표 머리 보임, `READY` 응답 출력 인용) / 3층 못 함(화면 없음)
- 플레이어 눈: 해당 없음
- 점검한 규칙: DESIGN §9.2-7, GitCommit
- 가정한 것(🟡): 없음 / 물은 것(🔴): 없음
- INBOX 처리: 지시 1건 삭제
- 다음: M0-01

