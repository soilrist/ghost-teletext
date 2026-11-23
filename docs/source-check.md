# 출처 확인 기록 (M0 · DESIGN §5.3)

확인일: 2026-11-23 (루프 5바퀴). 키·토큰·로그인 0건 — 전부 익명 요청.

## kr-alert — 재난문자 (행정안전부)

### (가) 공공데이터포털 파일데이터 — 성공
- 검색: `curl -sL "https://www.data.go.kr/tcs/dss/selectDataSetList.do?keyword=재난문자&dType=FILE"` → HTTP 200, 457260바이트. 결과에 "행정안전부_재난문자"(데이터 ID 15170392) 있음. (지자체별 "재난문자 발송 현황" 파일도 여럿 있으나 전국 단위는 이것.)
- 상세: `https://www.data.go.kr/data/15170392/fileData.do` → HTTP 200. 파일데이터명 `행정안전부_재난문자_20261014`, CSV, 전체 행 59799(페이지 표기), 등록 2026-10-12·수정 2026-10-14, 갱신 주기 연간(다음 등록 예정 2027-10-12), 비용 무료, 이용허락범위 "제한 없음", 본문에 "CC BY 4.0 라이선스로 제공되어 자유로운 재배포와 2차 가공이 허용" 문구. 파일데이터는 로그인 없이 다운로드 가능이라고 적혀 있음.
- 다운로드 주소 알아낸 법(페이지 스크립트 `script_fileDetail.js` 읽기): `POST /tcs/dss/selectFileDataDownload.do` (publicDataPk=15170392, 상세 pk, fileDetailSn=1) → JSON 의 `atchFileId=FILE_000000007723720` → 아래 주소.
- 받기: `curl -sL "https://www.data.go.kr/cmm/cmm/fileDownload.do?atchFileId=FILE_000000007723720&fileDetailSn=1&dataNm=행정안전부_재난문자_20261014" -o mois-disaster-sms-20261014.csv` → HTTP 200, 23249977바이트, `application/octet-stream`.
- 첫 200바이트: `일련번호,재난문자생성일시,메시지 내용,메시지 구분 코드,수신지역코드,수신지역명,긴급단계코드,긴급단계 명,재해구분코드,재해구분 명,등록일,수정일,삭제 여부,생성일시` (UTF-8 BOM, 터미널 변환 시 첫 줄이 깨져 보이는 건 BOM 때문)
- 실제 파싱: 데이터 행 62192, 생성일시 범위 2023-10-23 15:11:07 ~ 2026-10-14 13:27:57. 2025-03-2x 행 1284건(경북 산불 사례 날짜 포함). 재해구분 상위: 폭염 17892 · 기타 11308 · 호우 8413 · 산불 6820.
- 주의: 최신이 2026-10-14 까지라 "실시간 피드"가 아니라 **연 1회 스냅숏**. 열 이름 `메시지 내용` 공란 행이 있다고 페이지 유의사항에 적힘. 수신지역명 형식은 M1 에서 확인.

### (나) 국민재난안전포털 — 보조 확인만
- `https://www.safekorea.go.kr` → HTTP 200(스크립트로 이동). 옛 주소 `.../idsiSFK/neo/sfk/cs/sfc/dis/disasterMsgList.jsp` → 새 `.../safekorea-kor/main/main.do` 로 넘어감(HTTP 200, 120198바이트).
- 목록 화면: `/safekorea-kor/ctim/cmsg/calamitySms.do` → HTTP 200(95415바이트), 지역 선택은 `changeSidoList_new.do` 를 부름. 목록·상세 주소 `calamitySms.do`·`calamitySmsView.do` 확인. 화면용 주소라 이용 조건 문구를 못 찾아 **쓰지 않는다**(가 가 성공했으므로 필요 없음).

### 판정: 쓸 수 있음
- 근거: (가)로 키 없이 전국 재난문자 CSV 를 받았고 CC BY 4.0(출처 표시 필요: 행정안전부 재난문자, 공공데이터포털). 공개 데모에 쓰는 법: 스냅숏을 빌드 때 페이지 100·110번대로 가공, 화면에 출처·기준일(2026-10-14) 표시.
- 한계: 실시간 아님. 110번 "최근" 페이지는 "2026-10-14 기준 스냅숏" 이라고 밝혀야 함.
- 원본 위치: `data/raw/kr-alert/mois-disaster-sms-20261014.csv`(23MB, git 제외 — 위 명령으로 재다운로드). 사례 날짜 표본 30행 `sample-2025-03.csv` 는 커밋.
- 출처 구분: 공식(공공데이터포털 상세 페이지 본문). 확인일 2026-11-23.

## kr-shelter — 전국민방위대피시설 (행정안전부) — 받음, 단 불완전 (루프 6바퀴, 확인일 2026-11-23)
- 안내 페이지: `https://www.data.go.kr/data/15021098/standard.do` → HTTP 200, 174837바이트. 이용허락범위 "제한 없음", 갱신 "수시(자동 갱신)", 표기 수정일 2025-11-27, 좌표계 Bessel 중부원점TM 안내 문구가 있으나 내려받은 위도·경도는 도(度) 값(예 127.78…).
- 페이지의 "바로가기" 원본 주소 `https://file.localdata.go.kr/file/civil_defense_shelter_info/info` → **HTTP 403** (익명 거부, 302 `/error.html`). 쓰지 않는다.
- 대신 포털 내부 경로(키·로그인 없음): `GET /download/columList.json?pk=15021098&ext=CSV` → HTTP 200 (칸 목록·`totalCount` 5204) → `GET /download/standard.json?publicDataPk=15021098&totalCount=5204&svcTableNm=tn_pubr_public_clns_shunt_fclty_svc&perPage=10000&page=1&colNmList=…`(칸마다 반복) → HTTP 200, 2760520바이트 JSON. **`page=0` 은 `[]`, `page=1` 부터 데이터.** 포털 안내문이 "내려받기 = 이 경로"라고 JS(`std-download-manager.js`)에 있음.
- 칸 이름(13+2): 민방위대피시설명, 구분, 소재지도로명주소, 소재지지번주소, 위도, 경도, 면적, 대피가능인원수, 개방여부, 평시활용유형, 관리기관전화번호, 관리기관명, 데이터기준일자, (INSTT_CODE·INSTT_NM).
- 실제 파싱: 5204행, 좌표 있는 행 5204, 구분 공공용 5188 · 정부지원 16. **지역: 14개 시도뿐, 광주 0건, 경북 14건, 대구 1620·경남 1176·경기 634.** 데이터기준일자 2019-05-07 ~ 2021-10-06(최신이 2021년).
- 판정: **쓸 수 있으나 "전국 목록"이 아니다.** 포털 표준데이터 내려받기는 일부 시도·옛 기준일만 담고 있다. 데모에는 "내려받은 표본(5204곳, 기준일 2021-10 이전)" 이라고 밝히고 지도 대신 시도별 페이지로 쓴다. 안내문의 "전국 매일 갱신"과 실제가 다름 → DESIGN §5.3 판정 칸에 이 한계 기록 필요(M0-06).
- 원본 위치: `data/raw/kr-shelter/civil-defense-shelter-20261123.csv`(1.3MB, git 제외, 위 명령으로 재생성), 표본 30행 `sample-30.csv` 커밋.

## kr-temp-shelter — 지진겸용 임시주거시설·지진 옥외대피장소 — 못 받음
- 검색 `selectDataSetList.do?keyword=임시주거시설` 등 → HTTP 200. 전국 표준데이터 2건: 전국지진겸용임시주거시설표준데이터(15072622, 제한 없음, 수정 2025-05-26), 전국지진옥외대피장소표준데이터(15072620, 제한 없음, 수정 2025-07-16). 그 밖에 시·군·구별 파일 다수(예 15026408 등)와 행안부 API(15033036)는 키 필요 → 쓰지 않음.
- 위와 같은 경로로 `columList.json` → HTTP 200 이나 `totalCount` 0, `standard.json` → HTTP 200 본문 `[]`. 칸 이름만 확인(임시주거시설명, 상세시설명, 도로명, 지번주소, 위도, 경도, 최대수용인원수, 관리기관명, 전화, 기준일).
- 판정: **지금은 쓸 수 없음(익명으로 자료를 못 받음).** 시·군·구 파일을 개별로 받는 길은 있으나 지역마다 형식이 달라 M0 범위 밖. 대안은 M0-06 에서 결정(대피시설 5204곳만 쓰고 임시주거는 "자료 없음" 페이지로 정직하게 표시).
- 출처 구분: 공식(공공데이터포털 페이지·내부 경로). 확인일 2026-11-23.

## us-nws — 미국 기상 특보 (루프 7바퀴, 확인일 2026-11-23) — 쓸 수 있음
- `curl -A "kiroween-demo-check" https://api.weather.gov/alerts/active` → HTTP 200, 1911010바이트 JSON. 특보 445건, 갱신 2026-11-23T07:05:16+00:00. User-Agent 없이도 HTTP 200. 키·로그인 0건.
- 응답 머리: `access-control-allow-origin: *`, `cache-control: public, max-age=1, s-maxage=5`. 항목 칸: event, severity, urgency, areaDesc, headline, description, instruction, sent, expires, senderName 등.
- 이용 조건: `weather.gov/disclaimer` 본문 "…public domain, unless specifically annotated otherwise, and may be used freely by the public." → 출처 표시는 예의로 한다.
- 판정: **쓸 수 있음.** 1.9MB 라 빌드 때 일부(예: 심각도 상위 N건)만 잘라 스냅숏으로 쓴다. 화면에 기준 시각 표시.
- 출처 구분: 공식(NWS API·면책 페이지).

## usgs-quake — 세계 지진 (루프 7바퀴, 확인일 2026-11-23) — 쓸 수 있음
- `curl https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/significant_month.geojson` → HTTP 200, 8785바이트, 지진 11건, api 2.8.2. 키 0건. 머리: `access-control-allow-origin: *`, `cache-control: public, max-age=60`.
- 칸: mag, place, time, updated, url, felt, alert, tsunami, sig, title 등.
- 이용 조건: `usgs.gov/information-policies-and-instructions/copyrights-and-credits` 본문 "…public domain, unless specifically noted otherwise, and may be used without charge for any lawful purpose so long as you do not: 1) claim it is your own…" → 출처(USGS) 표시하고 내 것이라 주장하지 않는다.
- 판정: **쓸 수 있음.** 원본 사본 `data/raw/usgs-quake/significant_month-20261123.geojson`(8KB, 커밋).
- 출처 구분: 공식(USGS 페이지).

## 최종 출처 확정 (DESIGN §5.3)
- 쓴다: `kr-alert`(연 1회 스냅숏, CC BY 4.0), `kr-shelter`(5204곳 표본, 광주 0), `us-nws`, `usgs-quake`.
- 못 씀: `kr-temp-shelter`(익명으로 자료 0건) → "자료 없음" 페이지로 정직하게 표시.
- `kr-alert-manual`(3순위): 1순위 `kr-alert` 가 성공했으므로 필요 없음 → 감독에게 수동 저장을 청하지 않는다.
- 광주 데이터 없음: 지역 데모는 대피시설이 있는 시도(대구·경남·경기) 또는 전국 단위 재난문자로 한다. 방향 변경이 아니므로 🟢.
