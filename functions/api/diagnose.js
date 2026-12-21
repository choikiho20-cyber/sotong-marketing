// POST /api/diagnose — 첫 화면 「무료 검색·AI 노출 진단」 신청 저장 + 텔레그램 알림(12/21).
// 실측(검색·AI 답변)은 사람이 해서 결과표로 연락한다. 서버는 받은 주소를 열지 않는다(남의 주소를 대신 여는 창구가 되지 않게).
// 검사는 수강권 신청서와 같은 틀: 같은 출처·크기·숨은 칸·값 범위·동의·빈도(같은 IP 10분 3건, rl 표 공유).
import { body, ipKey, json, now, sameOrigin, tg } from "./_lib.js";

const PHONE_RE = /^01[016789]-?\d{3,4}-?\d{4}$/;
const text = (v) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, "").trim();
const err = (msg) => json({ error: msg }, 400);

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "잘못된 요청입니다." }, 403);
  const d = await body(request, 2000);
  if (!d) return json({ error: "잘못된 요청입니다." }, 400);
  if (d.website) return json({ ok: true });  // 숨은 칸을 채운 로봇 — 조용히 버림

  const name = text(d.name), area = text(d.area), job = text(d.job), site = text(d.site), phone = text(d.phone);
  if (!name || name.length > 40) return err("이름 또는 상호를 확인해 주세요.");
  if (!area || area.length > 30 || !job || job.length > 40) return err("지역과 하시는 일을 확인해 주세요.");
  if (site.length > 200) return err("홈페이지 주소가 너무 깁니다.");
  if (!PHONE_RE.test(phone)) return err("연락처를 010-0000-0000 처럼 적어 주세요.");
  if (d.agree_privacy !== true) return err("개인정보 수집·이용에 동의해 주세요.");

  const ip = await ipKey(request, env);
  const ts = now(), since = new Date(Date.now() - 10 * 60e3).toISOString();
  const slot = await env.DB.prepare("INSERT INTO rl (ip, ts) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM rl WHERE ip = ?1 AND ts >= ?3) < 3")
    .bind(ip, ts, since).run();
  if (!slot.meta.changes) return json({ error: "잠시 뒤 다시 눌러 주세요." }, 429);

  const test = d.t === 1 ? 1 : 0;
  await env.DB.prepare("INSERT INTO diagnoses (ts, name, area, job, site, phone, ip, test) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)")
    .bind(ts, name, area, job, site, phone.replace(/\D/g, ""), ip, test).run();

  await tg(env, [
    `${test ? "[시험] " : ""}🔎 무료 진단 신청 — 실측 대기`,
    `${name} · ${phone}`,
    `${area} · ${job}`,
    site ? `홈페이지: ${site}` : "홈페이지: 없음",
    "→ 네이버·구글 검색 + ChatGPT·제미나이·퍼플렉시티 추천 질문 → 결과표로 연락",
  ].join("\n"));
  return json({ ok: true });
}
