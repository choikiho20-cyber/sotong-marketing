// 소통아카데미 설정값 한 곳 — 화면(assets/js/academy.js)과 서버(functions/api/academy/apply.js)가 같이 읽는다.
// 가격은 12/15 요청서의 가정값(⚠ 칸 포함)을 대표님 결정대로 그대로 넣었다. 바꿀 때는 여기 한 곳 + class.html 가격표 글자(검사: test_academy.py).
export const PHONE = "010-5089-5662";          // 아카데미 전용 번호 (센터 대표 번호 043-651-5662 와 다름)
export const ADDRESS = "충북 제천시 하소로 20, 2층";
// 1인 기준 가격. 칸 순서 = 1인 · 2인 · 3인 · 4인 동시 등록
export const PRICES = {
  4:  [180000, 150000, 120000, 90000],
  8:  [360000, 300000, 240000, 180000],
  12: [540000, 450000, 360000, 270000],
};
export const WEEKS = { 4: 5, 8: 9, 12: 13 };   // 유효기간(주)
export const SLOTS = ["10:00", "12:00", "14:00", "16:00", "18:00", "20:00"];
export const SUBJECTS = ["AI 업무자동화", "AI 크리에이터", "온라인 판매·수익화", "잘 모르겠어요"];
export const CONSULT = ["전화", "방문"];
export const CONSENT_VER = "2026-12-15";       // 개인정보 동의문 판 (privacy.html 시행일과 같이 올린다)
export const LIMITS = { name: 20, job: 40, memo: 500 };
export const won = (n) => n.toLocaleString("ko-KR") + "원";
