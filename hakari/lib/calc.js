// 純粋関数だけを置く。DOM に触らないこと（test/calc.test.js から直接呼べる状態を保つ）。
import {
  roundHalfUp, MULTIPLIER, DOMESTIC_FARES, INTL_CLASSES, INTL_PACKAGE,
  INTL_DOM_BP_CLASSES, INTL_DOM_OVERRIDE, PARTNER_BP,
} from "./rules.js?v=b14409b0";
import { DOMESTIC_ROUTES } from "./domestic.js?v=b14409b0";
import { INTL_ROUTES } from "./intl.js?v=b14409b0";

// ─── 区間マイル ─────────────────────────────────────────────────────────────
const MILE_INDEX = new Map();
for (const [a, b, m] of DOMESTIC_ROUTES) {
  MILE_INDEX.set(a + " " + b, m);
  MILE_INDEX.set(b + " " + a, m);
}

export function baseMiles(from, to) {
  if (!from || !to) return null;
  const m = MILE_INDEX.get(from + " " + to);
  return m === undefined ? null : m;
}

// 空港の並び順。先頭は主要空港。以降は北から南へ（JAL公式の区間マイル表の掲載順に寄せる）。
const PRIORITY = ["東京", "大阪", "名古屋", "札幌", "福岡", "沖縄", "石垣", "宮古"];
const JAL_ORDER = [
  // 北海道
  "利尻", "女満別", "旭川", "根室中標津", "釧路", "帯広", "札幌", "函館", "奥尻",
  // 東北
  "青森", "三沢", "秋田", "花巻", "仙台", "山形",
  // 関東・信越・東海・北陸
  "東京", "新潟", "松本", "小松", "静岡", "名古屋",
  // 関西・中国
  "大阪", "神戸", "南紀白浜", "但馬", "隠岐", "出雲", "岡山", "広島", "山口宇部",
  // 四国
  "徳島", "高松", "高知", "松山",
  // 九州
  "福岡", "北九州", "大分", "長崎", "対馬", "壱岐", "五島福江", "熊本", "天草", "宮崎", "鹿児島",
  // 南西諸島（鹿児島県）
  "種子島", "屋久島", "喜界島", "奄美大島", "徳之島", "沖永良部", "与論",
  // 沖縄県
  "沖縄", "北大東", "南大東", "久米島", "宮古", "多良間", "石垣", "与那国",
];
const JAL_INDEX = new Map(JAL_ORDER.map((a, i) => [a, i]));

export function sortAirports(list) {
  return [...list].sort((a, b) => {
    const pa = PRIORITY.indexOf(a), pb = PRIORITY.indexOf(b);
    if (pa >= 0 && pb >= 0) return pa - pb;
    if (pa >= 0) return -1;
    if (pb >= 0) return 1;
    const ia = JAL_INDEX.has(a) ? JAL_INDEX.get(a) : Infinity;
    const ib = JAL_INDEX.has(b) ? JAL_INDEX.get(b) : Infinity;
    if (ia !== ib) return ia - ib;
    return a.localeCompare(b, "ja");
  });
}

export const ALL_AIRPORTS = (() => {
  const s = new Set();
  for (const [a, b] of DOMESTIC_ROUTES) { s.add(a); s.add(b); }
  return sortAirports([...s]);
})();

export function destinations(from) {
  const s = new Set();
  for (const [a, b] of DOMESTIC_ROUTES) {
    if (a === from) s.add(b);
    else if (b === from) s.add(a);
  }
  return sortAirports([...s]);
}

// ─── 国際線（JAL便）の路線 ──────────────────────────────────────────────────
export const INTL_ORIGINS = Object.keys(INTL_ROUTES);
export function intlDests(origin) {
  return (INTL_ROUTES[origin] || []).map((r) => r.dest);
}
export function intlRoute(origin, dest) {
  return (INTL_ROUTES[origin] || []).find((r) => r.dest === dest) || null;
}

const fareById = (id) => DOMESTIC_FARES.find((f) => f.id === id) || null;
const intlByCode = (c) => INTL_CLASSES.find((x) => x.code === c) || null;
const PREMIUM_ECONOMY = new Set(["W", "R", "E"]);

// その運賃がそのクラスで買えるか。買えない組み合わせは選択肢から外す。
export function faresFor(seat) {
  return DOMESTIC_FARES.filter((f) => f[seat] !== null && f[seat] !== undefined);
}

// ─── 区間1本の計算 ──────────────────────────────────────────────────────────
// seg = {
//   type: "domestic" | "intlDom" | "intl" | "partner",
//   from, to,                  // domestic / intlDom（国内の都市名）
//   seat: "economy"|"classJ"|"first",   // domestic / intlDom
//   fare: <fare id>,           // domestic
//   cls: <予約クラス>,          // intlDom / intl
//   package: bool,             // intl / intlDom: 包括旅行運賃（パッケージツアー）・団体
//   cabinDiffers: bool,        // intlDom: 国際線と国内区間で発券クラスが異なる
//   intlFrom, intlTo,          // intl
//   partnerMiles, partnerRate, // partner
//   roundtrip: bool,
// }
// 戻り値は1区間（片道）の内訳。往復は legs=2 として呼び出し側でまとめる。
export function calcSegment(seg) {
  const out = {
    ok: false, reason: "", base: null, rate: null, mult: null, bp: null,
    flightPerLeg: 0, fopPerLeg: 0, legs: seg.roundtrip ? 2 : 1,
    isJalGroup: seg.type !== "partner", note: "",
  };

  if (seg.type === "domestic") {
    const base = baseMiles(seg.from, seg.to);
    if (base === null) { out.reason = seg.from && seg.to ? "この区間の公式データがありません" : "区間を選んでください"; return out; }
    const fare = fareById(seg.fare);
    if (!fare) { out.reason = "運賃を選んでください"; return out; }
    const table = fare[seg.seat];
    if (!table) { out.reason = "この運賃はそのクラスでは購入できません"; return out; }
    out.base = base; out.rate = table.rate; out.bp = table.bp; out.mult = MULTIPLIER.domestic;
  } else if (seg.type === "intlDom") {
    const base = baseMiles(seg.from, seg.to);
    if (base === null) { out.reason = seg.from && seg.to ? "この区間の公式データがありません" : "区間を選んでください"; return out; }
    const c = intlByCode(seg.cls);
    if (!c) { out.reason = "予約クラスを選んでください"; return out; }
    const seat = seg.seat === "classJ" ? "classJ" : "economy";
    if (seg.package) {
      // 包括旅行運賃・団体記録: クラスJ 70%／普通席 50%、搭乗ボーナス0
      out.rate = seat === "classJ" ? 70 : 50; out.bp = 0;
      out.note = "包括旅行運賃・団体の国内区間はクラスJ 70%／普通席 50%。搭乗ボーナスは付きません";
    } else if (PREMIUM_ECONOMY.has(c.code) && seat === "economy") {
      out.rate = 100; out.bp = INTL_DOM_BP_CLASSES.has(c.code) ? 400 : 0;
      out.note = "国際線プレミアムエコノミー利用時の国内区間（普通席）は100%";
    } else if (seg.cabinDiffers) {
      out.rate = INTL_DOM_OVERRIDE[seat]; out.bp = INTL_DOM_BP_CLASSES.has(c.code) ? 400 : 0;
      out.note = `国際線と国内区間のクラスが異なる場合、国内区間は${seat === "classJ" ? "クラスJ 125%" : "普通席 100%"}`;
    } else {
      out.rate = c.rate; out.bp = INTL_DOM_BP_CLASSES.has(c.code) ? 400 : 0;
    }
    out.base = base; out.mult = MULTIPLIER.domestic;
  } else if (seg.type === "intl") {
    const route = intlRoute(seg.intlFrom, seg.intlTo);
    if (!route) { out.reason = seg.intlFrom && seg.intlTo ? "この区間の公式データがありません" : "区間を選んでください"; return out; }
    const c = intlByCode(seg.cls);
    if (!c) { out.reason = "予約クラスを選んでください"; return out; }
    if (route.mult === null || route.mult === undefined) { out.reason = "この路線のFLY ONポイント換算率がまだ確認できていません"; return out; }
    if (seg.package) {
      const biz = ["J", "C", "D", "I", "X"].includes(c.code);
      const first = ["F", "A"].includes(c.code);
      if (first) { out.reason = "包括旅行運賃にファーストクラスの設定はありません"; return out; }
      out.rate = biz ? INTL_PACKAGE.business : INTL_PACKAGE.economy; out.bp = INTL_PACKAGE.bp;
      out.note = "包括旅行運賃（パッケージツアー）・団体はビジネス70%／プレエコ・エコノミー50%。搭乗ボーナスは付きません";
    } else {
      out.rate = c.rate; out.bp = c.bp;
    }
    out.base = route.miles; out.mult = route.mult;
    if (!route.verified) out.note = (out.note ? out.note + "。" : "") + "この路線の換算率はJAL公式の地域区分から判断しています（公式シミュレーターでは確認できない路線）";
  } else if (seg.type === "partner") {
    const base = Number(seg.partnerMiles);
    const rate = Number(seg.partnerRate);
    if (!Number.isFinite(base) || base <= 0) { out.reason = "区間マイルを入れてください"; return out; }
    if (!Number.isFinite(rate) || rate <= 0) { out.reason = "積算率を入れてください"; return out; }
    out.base = base; out.rate = rate; out.mult = MULTIPLIER.partner; out.bp = PARTNER_BP;
  } else {
    out.reason = "不明な区間種別です";
    return out;
  }

  // フライトマイル ＝ round(区間マイル × 積算率)   ← JALは四捨五入（RULES_SOURCE_JAL.md §4）
  // FOP の端数の取り方は国内線と国際線で違う（公式シミュレーターの実値。§4）:
  //   国内線・国際券の国内区間 ＝ round(フライトマイル) × 2 ＋ 搭乗ボーナス
  //   国際線・提携社便          ＝ round(区間マイル × 積算率 × 換算率) ＋ 搭乗ボーナス（丸める前の値に換算率を掛ける）
  out.flightPerLeg = roundHalfUp(out.base * out.rate / 100);
  if (seg.type === "domestic" || seg.type === "intlDom") {
    out.fopPerLeg = out.flightPerLeg * out.mult + out.bp;
  } else {
    out.fopPerLeg = roundHalfUp(out.base * out.rate / 100 * out.mult) + out.bp;
  }
  out.ok = true;
  return out;
}

// ─── 旅程まるごと ───────────────────────────────────────────────────────────
export function calcItinerary(segments, opts = {}) {
  const { amounts = [] } = opts;
  const details = segments.map(calcSegment);
  let totalFOP = 0, jalGroupFOP = 0, flightMiles = 0, boardings = 0, jalGroupBoardings = 0;

  details.forEach((d) => {
    if (!d.ok) return;
    totalFOP += d.fopPerLeg * d.legs;
    flightMiles += d.flightPerLeg * d.legs;
    boardings += d.legs;
    if (d.isJalGroup) { jalGroupFOP += d.fopPerLeg * d.legs; jalGroupBoardings += d.legs; }
  });

  const totalAmount = amounts.reduce((s, a) => s + (parseFloat(a) || 0), 0);
  const fopCost = totalFOP > 0 && totalAmount > 0 ? totalAmount / totalFOP : null;

  // ボーナスマイル（JALカード搭乗ボーナス・FLY ONステイタスのマイルUPボーナス）は出さない。
  // このツールはFOPの道具で、マイルはフライトマイル（区間マイル×積算率）だけを参考に添える。
  // ステイタス達成判定（「あと◯FOP」）も持たない。1年分の実績を保持しないため。
  return {
    details, totalFOP, jalGroupFOP, flightMiles, boardings, jalGroupBoardings,
    totalAmount, fopCost,
    hasError: details.some((d) => !d.ok),
  };
}
