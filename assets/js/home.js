// 소통마케팅센터 첫 화면 (12/21 개편) — 머리 배경, 나타나기, 진열대 가로 이동, 무료 진단 신청서
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // 머리: 첫 화면을 벗어나면 어두운 바탕
  const hdr = $(".hdr");
  const onTop = () => hdr.classList.toggle("is-solid", scrollY > 40);
  addEventListener("scroll", onTop, { passive: true }); onTop();

  // 나타나기 — 한 번만
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -12% 0px" });
  $$("[data-rv],.shot,.flow,.learn").forEach((el) => io.observe(el));

  // 진열대: 넓은 화면에서 세로 스크롤만큼 가로로 민다
  const rail = $(".rail"), track = $(".rail__track");
  const wide = matchMedia("(min-width: 1025px)");
  const size = () => {
    $$(".work__frame").forEach((f) => f.style.setProperty("--fh", f.clientHeight + "px"));
    if (!rail || calm || !wide.matches) { if (rail) rail.style.height = ""; return; }
    rail.style.height = (track.scrollWidth - innerWidth + innerHeight) + "px";
    move();
  };
  const move = () => {
    if (!rail || calm || !wide.matches) return;
    const r = rail.getBoundingClientRect();
    const run = rail.offsetHeight - innerHeight;
    const p = Math.min(1, Math.max(0, -r.top / run));
    track.style.transform = `translate3d(${-p * (track.scrollWidth - innerWidth)}px,0,0)`;
  };
  addEventListener("scroll", move, { passive: true });
  addEventListener("resize", size);
  addEventListener("load", size); size();

  // 무료 진단 신청서
  const form = $("#diag-form");
  if (!form) return;
  const msg = $(".form__msg", form);
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const f = new FormData(form);
    const d = Object.fromEntries(["name", "area", "job", "site", "phone", "website"].map((k) => [k, String(f.get(k) || "").trim()]));
    d.agree_privacy = f.get("agree") === "on";
    msg.className = "form__msg";
    if (!d.name || !d.area || !d.job || !d.phone) { msg.textContent = "이름(상호), 지역, 하시는 일, 연락처를 채워 주세요."; msg.classList.add("is-err"); return; }
    if (!d.agree_privacy) { msg.textContent = "개인정보 수집·이용에 동의해 주세요."; msg.classList.add("is-err"); return; }
    const btn = $("button", form); btn.disabled = true; msg.textContent = "보내는 중입니다…";
    try {
      const r = await fetch("/api/diagnose", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(d) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "잠시 뒤 다시 눌러 주세요.");
      form.innerHTML = '<div class="form__done"><b>신청을 받았습니다.</b><p class="mute">직접 검색해 본 결과를 정리해서, 남겨 주신 번호로 연락드리겠습니다.</p></div>';
    } catch (e) {
      msg.textContent = e.message || "보내지 못했습니다. 전화 043-651-5662 로 말씀해 주세요."; msg.classList.add("is-err"); btn.disabled = false;
    }
  });
})();

/* 12/26 공지 띠 닫기 — 같은 띠 번호는 다시 안 보임 */
(() => {
  const x = document.querySelector("[data-band-close]");
  if (x) x.addEventListener("click", () => {
    document.documentElement.classList.remove("band-on");
    try { localStorage.setItem("band-insurance-closed", document.querySelector(".band").dataset.v || "1"); } catch (e) {}
  });
})();
