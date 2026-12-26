// 12/26 관리 화면 사진·영상 올리기 → R2 sotong-media (주소 https://media.sotongmk.com/…)
// 문지기: 관리 화면이 이미 쓰는 GitHub 열쇠로 「이 저장소에 쓸 권한이 있는 사람인가」를 매번 GitHub 에 물어본다. 새 비밀번호 없음.
// 파일 종류는 확장자가 아니라 앞머리 바이트로 판정, 이름은 서버가 무작위로 붙인다(보안 기준 12번).
import { json, sameOrigin } from "./_lib.js";

const REPO = "choikiho20-cyber/sotong-marketing";
const MEDIA_HOST = "https://media.sotongmk.com";
const MAX_IMG = 8 * 1024 * 1024;   // 관리 화면이 1200px WebP 로 줄여 보내므로 넉넉한 상한
const MAX_VID = 95 * 1024 * 1024;  // Cloudflare 무료 요청 상한(100MB) 안쪽

// 앞머리 바이트 → [종류, 확장자, content-type]
export function sniff(b) {
  const s = (i, n) => String.fromCharCode(...b.slice(i, i + n));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["p", "jpg", "image/jpeg"];
  if (b[0] === 0x89 && s(1, 3) === "PNG") return ["p", "png", "image/png"];
  if (s(0, 4) === "RIFF" && s(8, 4) === "WEBP") return ["p", "webp", "image/webp"];
  if (s(4, 4) === "ftyp") return ["v", "mp4", "video/mp4"];
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return ["v", "webm", "video/webm"];
  return null;
}

// 그 사람의 역할이 아니라 「이 열쇠로 이 저장소에 쓸 수 있나」를 본다: 쓰기 권한이 있어야만 되는 blob 만들기를 시켜 본다.
// 내용이 늘 같아 GitHub 안에서 같은 blob 하나로 합쳐진다(저장소가 커지지 않음, 어디에도 연결되지 않음).
async function canWrite(token) {
  if (!/^[A-Za-z0-9_]{20,255}$/.test(token)) return false;
  const r = await fetch(`https://api.github.com/repos/${REPO}/git/blobs`, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "User-Agent": "sotongmk-media", "content-type": "application/json" },
    body: JSON.stringify({ content: "sotongmk media upload check", encoding: "utf-8" }),
  });
  return r.status === 201;
}

// 휴대폰 영상의 찍은 위치·기기 정보(moov·trak 안 udta·meta 상자)는 이름을 free 로 바꿔 재생기가 건너뛰게 한다.
// 이름은 free, 속은 0으로 채워 파일 안에서도 지운다. 크기는 그대로라 영상 자체는 안 바뀐다. 상자 구조가 이상하면 null → 올리지 않는다.
export function stripMp4Meta(b) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const type = (o) => String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7]);
  const walk = (start, end, depth) => {
    for (let o = start; o + 8 <= end; ) {
      let size = dv.getUint32(o), head = 8;
      if (size === 1) { if (o + 16 > end) return false; size = Number(dv.getBigUint64(o + 8)); head = 16; }
      else if (size === 0) size = end - o;
      if (size < head || o + size > end) return false;
      const t = type(o);
      if (depth > 0 && (t === "udta" || t === "meta")) { b.set([0x66, 0x72, 0x65, 0x65], o + 4); b.fill(0, o + head, o + size); }   // 이름은 free, 속 내용(위치 숫자)은 0으로
      else if (t === "moov" || t === "trak") { if (!walk(o + head, o + size, depth + 1)) return false; }
      o += size;
    }
    return true;
  };
  return walk(0, b.length, 0) ? b : null;
}

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: "다른 사이트에서는 올릴 수 없습니다." }, 403);
  if (!env.MEDIA) return json({ error: "사진 창고(R2) 연결이 없습니다." }, 500);
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!(await canWrite(token))) return json({ error: "관리 화면 열쇠를 확인해 주세요." }, 401);

  const len = +request.headers.get("content-length") || 0;
  if (len > MAX_VID) return json({ error: "95MB 이하 파일만 올릴 수 있습니다. 긴 영상은 유튜브에 올려 끼워 주세요." }, 413);
  const buf = new Uint8Array(await request.arrayBuffer());
  const kind = sniff(buf);
  if (!kind) return json({ error: "사진(JPG·PNG·WebP)이나 영상(MP4·WebM)만 올릴 수 있습니다." }, 415);
  const [k, ext, type] = kind;
  if (buf.length > (k === "p" ? MAX_IMG : MAX_VID)) return json({ error: "파일이 너무 큽니다." }, 413);
  if (ext === "mp4" && !stripMp4Meta(buf)) return json({ error: "영상 파일을 읽지 못했습니다. 다른 영상으로 해 주세요." }, 415);

  const rand = [...crypto.getRandomValues(new Uint8Array(8))].map((x) => x.toString(16).padStart(2, "0")).join("");
  const key = `${k}/${new Date().toISOString().slice(0, 7).replace("-", "")}/${rand}.${ext}`;
  await env.MEDIA.put(key, buf, { httpMetadata: { contentType: type, cacheControl: "public, max-age=31536000, immutable" } });
  return json({ url: `${MEDIA_HOST}/${key}` });
}
