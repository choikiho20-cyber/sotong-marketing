// POST /api/academy/apply — 소통아카데미 수강권 신청서 저장 + 텔레그램 즉시 알림. 결제는 받지 않는다(상담 뒤 오프라인).
// 서버에서 다시 검사: 같은 출처·크기·숨은 칸·값 범위·동의·빈도(같은 IP 10분 3건). 신청은 「상담 대기」로 저장된다.
import { CONSENT_VER, CONSULT, LIMITS, PRICES, SLOTS, SUBJECTS, won } from "../../../assets/js/academy-config.js";
import { body, ipKey, json, now, sameOrigin, tg } from "../_lib.js";

const PHONE_RE = /^01[016789]-?\d{3,4}-?\d{4}$/;
const text = (v) => String(v ?? "").replace(/[\u0000-\u001f<>]/g, "").trim();
const pick = (arr, allowed) => (Array.isArray(arr) ? [...new Set(arr)].filter((x) => allowed.includes(x)) : []);
const err = (msg) => json({ error: msg }, 400);

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "잘못된 요청입니다." }, 403);
  const d = await body(request, 4000);
  if (!d) return json({ error: "잘못된 요청입니다." }, 400);
  if (d.website) return json({ ok: true });  // 사람 눈엔 안 보이는 칸을 채운 로봇 — 조용히 버림

  const name = text(d.name), phone = text(d.phone), job = text(d.job), memo = text(d.memo);
  if (!name || name.length > LIMITS.name || !PHONE_RE.test(phone)) return err("이름과 연락처를 확인해 주세요.");
  if (job.length > LIMITS.job) return err("하시는 일은 40자 안으로 적어 주세요.");
  if (memo.length > LIMITS.memo) return err("하고 싶은 말은 500자 안으로 적어 주세요.");
  const pass = Number(d.pass), people = Number(d.people);
  if (!PRICES[pass] || !Number.isInteger(people) || people < 1 || people > 4) return err("수강권과 인원을 골라 주세요.");
  const comps = Array.isArray(d.companions) ? d.companions.map((c) => ({ name: text(c && c.name), phone: text(c && c.phone) })) : [];
  if (comps.length !== people - 1 || comps.some((c) => !c.name || c.name.length > LIMITS.name || !PHONE_RE.test(c.phone)))
    return err("함께 등록하는 분의 이름과 연락처를 채워 주세요.");
  const subjects = pick(d.subjects, SUBJECTS), times = pick(d.times, SLOTS);
  if (!subjects.length) return err("관심 과목을 하나 이상 골라 주세요.");
  if (!times.length) return err("희망 시간대를 하나 이상 골라 주세요.");
  if (!CONSULT.includes(d.consult)) return err("상담 방법을 골라 주세요.");
  if (d.agree_privacy !== true) return err("개인정보 수집·이용에 동의해 주세요.");
  if (people > 1 && d.agree_companion !== true) return err("함께 등록하는 분께 동의를 받았는지 확인해 주세요.");

  const per = PRICES[pass][people - 1], total = per * people;
  const ip = await ipKey(request, env);
  const ts = now(), since = new Date(Date.now() - 10 * 60e3).toISOString();
  // 세기와 넣기를 한 문장으로 — 동시에 몰려온 요청이 둘 다 검사를 통과하는 틈을 막는다
  const slot = await env.DB.prepare("INSERT INTO rl (ip, ts) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM rl WHERE ip = ?1 AND ts >= ?3) < 3")
    .bind(ip, ts, since).run();
  if (!slot.meta.changes) return json({ error: "잠시 뒤 다시 눌러 주세요." }, 429);

  const test = d.t === 1 ? 1 : 0;
  const digits = (p) => p.replace(/\D/g, "");
  await env.DB.prepare(
    `INSERT INTO applications (ts, name, phone, job, pass, people, companions, subjects, times, consult, memo,
       per_price, total_price, consent_ver, agree_companion, ip, test)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15, ?16, ?17)`,
  ).bind(ts, name, digits(phone), job, pass, people, JSON.stringify(comps.map((c) => ({ name: c.name, phone: digits(c.phone) }))),
    JSON.stringify(subjects), JSON.stringify(times), d.consult, memo, per, total, CONSENT_VER, people > 1 ? 1 : 0, ip, test).run();

  const lines = [
    `${test ? "[시험] " : ""}🎓 수강권 신청 — 상담 대기`,
    `${name} · ${phone}${job ? " · " + job : ""}`,
    `${pass}회 수강권 · ${people}인 (1인 ${won(per)} · 총 ${won(total)})`,
    ...comps.map((c) => `함께: ${c.name} · ${c.phone}`),
    `관심 과목: ${subjects.join(", ")}`,
    `희망 시간: ${times.join(", ")}`,
    `상담 방법: ${d.consult}`,
    memo ? `하고 싶은 말: ${memo}` : "",
    "→ 하루 안에 연락해 상담 일정 잡기",
  ].filter(Boolean);
  await tg(env, lines.join("\n"));
  return json({ ok: true });
}
