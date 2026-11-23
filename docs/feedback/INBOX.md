# INBOX

> 형식·종류: `docs/conventions/InboxFormat.md` · **맨 위가 최우선 · 끝나면 즉시 삭제**
> `- [ ] <종류>(작성자, YYYY-MM-DD HH:MM) **요지.** 본문 … 검증: … / 삭제: …`

<!-- 여기 아래에 적는다 -->
- [ ] 지시(총감독, 2026-11-23 15:00) **구현은 Kiro CLI 에 맡기고 기록 표를 만든다.** 이 대회는 Kiro 로 만든 것이 필수다. 구현 조각은 직접 코딩하지 말고 `kiro-cli chat --no-interactive --trust-all-tools "<영어 지시>"` 로 시킨 뒤 결과를 검사해 커밋하고, 그 커밋 꼬리말에 `Tool: Kiro` 를 붙이고, 호출마다 `docs/kiro-usage.md` 에 한 줄 적는다(규칙 원문은 `docs/DESIGN.md` §9.2). 지금 할 일: `docs/kiro-usage.md` 를 §9.2-7 의 칸 그대로 표 머리만 있는 파일로 만들고, `kiro-cli whoami` 와 `kiro-cli chat --no-interactive --trust-all-tools "Reply with the single word READY"` 를 한 번씩 돌려 그 결과를 표 첫 줄로 적는다. 로그인이 안 돼 있으면 표에 실패 한 줄 + `막힘` 으로 남긴다. 검증: `head -5 docs/kiro-usage.md` 에 표 머리와 첫 기록 줄이 보인다 / 삭제: `docs/kiro-usage.md` 가 커밋되면.
