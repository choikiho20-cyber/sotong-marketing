// Pages 함수 공용 — 응답·같은 출처 확인·본문 읽기·IP 가명·텔레그램 (ga-sian/functions/api/_lib.js 와 같은 틀)
export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

export const now = () => new Date().toISOString();

// 다른 사이트에서 이 창구로 쏘는 요청은 받지 않는다(브라우저가 Origin 을 붙임)
export function sameOrigin(request) {
  const o = request.headers.get("origin");
  return !o || o === new URL(request.url).origin;
}

// 본문 크기 상한 + JSON 만
export async function body(request, max) {
  if (!(request.headers.get("content-type") || "").startsWith("application/json")) return null;
  const raw = await request.text();
  if (raw.length > max) return null;
  try { const d = JSON.parse(raw); return d && typeof d === "object" ? d : null; } catch { return null; }
}

// IP 는 원문 대신 가명(해시 앞 16자)만 — 빈도 제한용
export async function ipKey(request, env) {
  const ip = request.headers.get("cf-connecting-ip") || "";
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode((env.IP_SALT || "sotong-academy") + ip));
  return [...new Uint8Array(h)].slice(0, 8).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// 텔레그램 — 토큰·채팅 번호는 Pages 비밀값(TG_TOKEN·TG_CHAT). 받는 사람이 여럿이면 TG_CHAT 에 쉼표로 나열(12/15 대표님: 다른 분도 같이 받게).
// 없거나 실패해도 손님 응답은 막지 않는다
export async function tg(env, text) {
  if (!env.TG_TOKEN || !env.TG_CHAT) return false;
  const chats = String(env.TG_CHAT).split(",").map((c) => c.trim()).filter(Boolean);
  const results = await Promise.all(chats.map(async (chat_id) => {
    try {
      const r = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id, text: text.slice(0, 3500), disable_web_page_preview: true }),
      });
      return r.ok;
    } catch { return false; }
  }));
  return results.some(Boolean);
}
