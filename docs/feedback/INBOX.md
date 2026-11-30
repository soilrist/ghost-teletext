# INBOX

> 형식·종류: `docs/conventions/InboxFormat.md` · **맨 위가 최우선 · 끝나면 즉시 삭제**
> `- [ ] <종류>(작성자, YYYY-MM-DD HH:MM) **요지.** 본문 … 검증: … / 삭제: …`

<!-- 여기 아래에 적는다 -->
- [ ] 막힘(루프, 2026-11-30 19:42) **Kiro 월 한도 소진(`UsageLimitReachedError`).** M1-14 task 5~6 호출 중 발생, 변경 되돌림. 구현 조각(M1-14 task 5~9, M2…) 전부 대기. 한도 복구·크레딧이 필요 — 감독이 확인. 참고: 셸 gzip 8191/8192 라 task 5~6 은 압축도 필요. 삭제: Kiro 복구 후
- [ ] 지시(감독, 2026-11-30 16:40) **Kiro 다시 됨 — 아껴서 써라.** `kiro-cli` 를 다른 계정(무료 등급)으로 다시 로그인했고 `kiro-cli chat --no-interactive "say ok"` → `ok` 확인. 한도가 작으니 Kiro 는 제출에 꼭 보여야 하는 조각부터: M1-04 남은 e2e → M1-05~07 → M1-10~15 → M2 순. 한 조각에 Kiro 호출은 필요한 만큼만, 같은 요청 반복 금지. 다시 `UsageLimitReachedError` 가 나면 직접 구현으로 넘어가지 말고(§9.2-9) 막힘으로 적고 Kiro 없이 되는 조각(문서·시험·README·영상 원고)만 한다. 마감 12/5 07:00 KST. 삭제: M1 끝
