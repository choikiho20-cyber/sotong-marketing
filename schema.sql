-- 소통아카데미 신청서 저장 (D1 sotong-academy). 적용: npx wrangler d1 execute sotong-academy --remote --file=schema.sql
-- 수강 앱(2단계)의 수강권·장부(예약·취소·출석·노쇼) 표는 그때 이 파일에 덧붙인다.
CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,                      -- 신청 시각(UTC ISO)
  name TEXT NOT NULL, phone TEXT NOT NULL, job TEXT,
  pass INTEGER NOT NULL,                 -- 4 · 8 · 12
  people INTEGER NOT NULL,               -- 1~4
  companions TEXT NOT NULL DEFAULT '[]', -- [{name, phone}] (2인 이상)
  subjects TEXT NOT NULL, times TEXT NOT NULL,   -- JSON 배열
  consult TEXT NOT NULL,                 -- 전화 · 방문
  memo TEXT,
  per_price INTEGER NOT NULL, total_price INTEGER NOT NULL,   -- 신청 당시 가격(설정값이 바뀌어도 기록은 남게)
  consent_ver TEXT NOT NULL, agree_companion INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT '상담 대기',
  ip TEXT, test INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS rl (ip TEXT NOT NULL, ts TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS rl_ip_ts ON rl (ip, ts);
-- 12/21 첫 화면 무료 검색·AI 노출 진단 신청 (functions/api/diagnose.js)
CREATE TABLE IF NOT EXISTS diagnoses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  name TEXT NOT NULL, area TEXT NOT NULL, job TEXT NOT NULL,
  site TEXT, phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT '실측 대기',
  ip TEXT, test INTEGER NOT NULL DEFAULT 0
);
