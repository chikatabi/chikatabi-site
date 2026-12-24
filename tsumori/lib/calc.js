// 純粋関数だけを置く。DOM に触らないこと（test/calc.test.js から直接呼べる状態を保つ）。
import { LSP, JALCARD_YEN_PER_MILE, JALPAY_MILES_PER_YEN, GOALS, MAX_YEARS } from "./rules.js?v=ee2f06e0";
import { INTL_ROUTES } from "./intl.js?v=ee2f06e0";

// ─── 国際線の区間マイル ─────────────────────────────────────────────────────
export const INTL_ORIGINS = Object.keys(INTL_ROUTES);
export function intlDests(origin) {
  return (INTL_ROUTES[origin] || []).map((r) => r.dest);
}
export function intlMiles(origin, dest) {
  const r = (INTL_ROUTES[origin] || []).find((x) => x.dest === dest);
  return r ? r.miles : null;
}

export const goalById = (id) => GOALS.find((g) => g.id === id) || null;

const num = (v) => {
  const x = typeof v === "number" ? v : parseFloat(String(v ?? "").replace(/,/g, ""));
  return Number.isFinite(x) && x > 0 ? x : 0;
};

// ─── 1年分の入力を「指標」に直す ─────────────────────────────────────────────
// input = {
//   domesticLegs,                 // 国内線の年間の片道搭乗数
//   intl: [{ origin, dest, roundtrips }],  // 国際線。行き先ごとの年間の往復数
//   cardYen, premium,             // JALカードの年間決済額、ショッピングマイル・プレミアム加入
//   payDomYen, payOvsYen,         // JAL Pay の年間決済額（日本円決済・外貨決済）
//   packDomestic, packIntl,       // ジャルパック 国内ツアー・海外ツアーの年間の回数
//   otherPts,                     // そのほかで年に貯まるポイント
// }
export function yearlyMetrics(input) {
  const intlRows = (input.intl || []).map((r) => {
    const miles = intlMiles(r.origin, r.dest);
    const rt = num(r.roundtrips);
    return { origin: r.origin, dest: r.dest, miles, roundtrips: rt, yearMiles: miles === null ? 0 : miles * 2 * rt };
  });
  const yenPerMile = input.premium ? JALCARD_YEN_PER_MILE.premium : JALCARD_YEN_PER_MILE.standard;
  return {
    domestic: num(input.domesticLegs),
    intl: intlRows.reduce((s, r) => s + r.yearMiles, 0),
    intlRows,
    jalcard: num(input.cardYen) / yenPerMile,
    jalpay: num(input.payDomYen) * JALPAY_MILES_PER_YEN.domestic + num(input.payOvsYen) * JALPAY_MILES_PER_YEN.overseas,
    jalpackDomestic: num(input.packDomestic),
    jalpackIntl: num(input.packIntl),
    other: num(input.otherPts),
  };
}

const SOURCES = ["domestic", "intl", "jalcard", "jalpay", "jalpackDomestic", "jalpackIntl", "other"];

// ─── 月ごとの積み上げ ─────────────────────────────────────────────────────────
// 1年の利用が毎月同じ量で起きるとみなし、月ごとに指標を足して、基準に届いた分だけポイントに変える。
// JALは基準の端数を次へ繰り越すので、ここでも繰り越す（例: 国際線 3,032マイルなら15pt、残り32マイルは翌年へ）。
// 戻り値の months は「その月の終わりに届く」月数。届かなければ reached=false。
const EPS = 1e-9;
function stepMonth(counters, metrics, earned) {
  for (const k of SOURCES) {
    const rule = LSP[k];
    counters[k] += metrics[k] / 12;
    const units = Math.floor(counters[k] / rule.unit + EPS);
    if (units > 0) {
      earned[k] += units * rule.pts;
      counters[k] -= units * rule.unit;
    }
  }
}
const zero = () => Object.fromEntries(SOURCES.map((k) => [k, 0]));
const sum = (o) => SOURCES.reduce((s, k) => s + o[k], 0);

export function simulate(current, goalPts, metrics, maxMonths = MAX_YEARS * 12) {
  const counters = zero(), earned = zero();
  const need = goalPts - current;
  if (need <= 0) return { reached: true, months: 0, earned, total: 0 };
  for (let m = 1; m <= maxMonths; m++) {
    stepMonth(counters, metrics, earned);
    if (sum(earned) >= need) return { reached: true, months: m, earned, total: sum(earned) };
  }
  return { reached: false, months: maxMonths, earned, total: sum(earned) };
}

// 期限（月数）までに貯まるポイント
export function earnedBy(months, metrics) {
  const counters = zero(), earned = zero();
  for (let m = 1; m <= months; m++) stepMonth(counters, metrics, earned);
  return { earned, total: sum(earned) };
}

// 1年に貯まる見込み（最初の12か月。端数は翌年へ繰り越すので、長く続ければ年平均はこれより少し多くなる）
export function yearlyPoints(metrics) {
  return earnedBy(12, metrics);
}

// ─── 足りない分の埋め方 ──────────────────────────────────────────────────────
// shortfall ポイントを、その貯め方だけで足すならいくら要るか。いまのペースに上乗せする分。
export function fillOptions(shortfall, premium, years) {
  if (shortfall <= 0) return null;
  const legs = Math.ceil(shortfall / LSP.domestic.pts);
  const cardUnits = Math.ceil(shortfall / LSP.jalcard.pts);
  const cardYen = cardUnits * LSP.jalcard.unit * (premium ? JALCARD_YEN_PER_MILE.premium : JALCARD_YEN_PER_MILE.standard);
  const payUnits = Math.ceil(shortfall / LSP.jalpay.pts);
  const payYen = Math.ceil(payUnits * LSP.jalpay.unit / JALPAY_MILES_PER_YEN.domestic);
  const y = Math.max(1, years || 1);
  return {
    domesticLegs: legs, domesticLegsPerYear: Math.ceil(legs / y),
    cardYen, cardYenPerYear: Math.ceil(cardYen / y),
    payYen, payYenPerYear: Math.ceil(payYen / y),
  };
}

// ─── まとめ ──────────────────────────────────────────────────────────────────
export function calcPlan(input) {
  const goal = goalById(input.goal) || GOALS[0];
  const current = Math.floor(num(input.current));
  const years = Math.max(0, Math.floor(num(input.years)));
  const metrics = yearlyMetrics(input);
  const yearly = yearlyPoints(metrics);
  const remaining = Math.max(0, goal.pts - current);
  const pace = simulate(current, goal.pts, metrics);
  const hasPace = SOURCES.some((k) => metrics[k] > 0);

  let deadline = null;
  if (years > 0 && remaining > 0) {
    const by = earnedBy(years * 12, metrics);
    const shortfall = Math.max(0, remaining - by.total);
    deadline = {
      years, earned: by.total, shortfall,
      inTime: shortfall === 0,
      fill: fillOptions(shortfall, !!input.premium, years),
    };
  }

  return {
    goal, current, remaining, achieved: remaining === 0,
    metrics, yearly: yearly.earned, yearlyTotal: yearly.total,
    hasPace,
    pace: { reached: pace.reached, months: pace.months, years: Math.floor(pace.months / 12), rem: pace.months % 12 },
    deadline,
  };
}
