// 소통아카데미 신청서 — 인원에 따라 함께 등록하는 분 칸을 열고, 예상 금액을 바로 계산하고, /api/academy/apply 로 보낸다.
import { LIMITS, PRICES, WEEKS, won } from "./academy-config.js";

const $ = (s, el = document) => el.querySelector(s);
const form = $("#apply-form");
if (form) {
  const est = $("#est"), comps = $("#companions"), agreeComp = $("#agree-companion-wrap"), msg = $("#form-msg"), btn = $("#submit");
  const v = () => ({ pass: Number((form.elements.pass.value || 0)), people: Number(form.elements.people.value || 1) });

  function render() {
    const { pass, people } = v();
    // 함께 등록하는 분 칸: 인원 - 1 만큼만 보인다
    [...comps.children].forEach((row, i) => {
      const on = i < people - 1;
      row.hidden = !on;
      row.querySelectorAll("input").forEach((inp) => { inp.required = on; inp.disabled = !on; });
    });
    agreeComp.hidden = people < 2;
    $("input", agreeComp).required = people >= 2;
    if (!pass) { est.hidden = true; return; }
    const per = PRICES[pass][people - 1];
    $("#est-per").textContent = won(per);
    $("#est-total").textContent = won(per * people);
    $("#est-desc").textContent = `${pass}회 수강권 · ${people}인 동시 등록 · 유효기간 ${WEEKS[pass]}주`;
    est.hidden = false;
  }
  form.addEventListener("change", render);
  render();

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const f = form.elements, { pass, people } = v();
    const companions = [...comps.children].filter((r) => !r.hidden)
      .map((r) => ({ name: $("[data-c-name]", r).value, phone: $("[data-c-phone]", r).value }));
    const data = {
      name: f.name.value, phone: f.phone.value, job: f.job.value, pass, people, companions,
      subjects: [...form.querySelectorAll("input[name=subjects]:checked")].map((i) => i.value),
      times: [...form.querySelectorAll("input[name=times]:checked")].map((i) => i.value),
      consult: f.consult.value, memo: f.memo.value.slice(0, LIMITS.memo),
      agree_privacy: f.agree_privacy.checked, agree_companion: people > 1 ? f.agree_companion.checked : false,
      website: f.website.value,
      t: location.search.includes("t=1") ? 1 : 0,   // ?t=1 = 우리 시험 신청(알림에 [시험] 표시)
    };
    btn.disabled = true; msg.textContent = "보내는 중…";
    try {
      const r = await fetch("/api/academy/apply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "잠시 뒤 다시 시도해 주세요.");
      form.hidden = true;
      $("#apply-done").hidden = false;
      $("#apply-done").scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (ex) {
      msg.textContent = ex.message;
      btn.disabled = false;
    }
  });
}
