// JAL FLY ONポイント／フライトマイル 制度の数値をここに集約する。
// 根拠はすべて docs/RULES_SOURCE_JAL.md（2026-09-20 にJAL公式から一次取得）。
// このファイル以外に制度の数値を直書きしないこと。改定時は RULES_SOURCE_JAL.md を先に直す。

export const RULE_CHECKED_AT = "2026-10-25"; // 初回取得 2026-09-20。2026-10-25 に公式ページを再確認（RULES_SOURCE_JAL.md §7）

// ─── 端数処理 ────────────────────────────────────────────────────────────────
// JALは四捨五入（0.5は切り上げ）。公式シミュレーターのAPI 144件で全一致（RULES_SOURCE_JAL.md §4）。
// ANA（切り捨て）のコードを流用しないこと。
export const roundHalfUp = (x) => Math.floor(x + 0.5 + 1e-9);

// ─── FLY ON ポイント換算率 ────────────────────────────────────────────────────
// 出典: RULES_SOURCE_JAL.md §1（flyon/guide.html）
export const MULTIPLIER = {
  domestic: 2.0,   // 日本国内線
  intlAsia: 1.5,   // JAL便の日本発着 アジア・オセアニア線、ウラジオストク線
  intlOther: 1.0,  // 上記以外の国際線
  partner: 1.0,    // ワンワールド加盟航空会社便（「JAL便の」1.5倍には含まれない）
};

// ─── 国内線 座席クラス ───────────────────────────────────────────────────────
export const SEATS = [
  { id: "economy", label: "普通席" },
  { id: "classJ",  label: "クラス J" },
  { id: "first",   label: "ファーストクラス" },
];

// ─── 国内線 運賃 ─────────────────────────────────────────────────────────────
// rate: 積算率(%)  bp: 搭乗ボーナスFLY ONポイント  null は「そのクラスでは設定なし」
// 積算率の出典: §2-1（jal.html）。搭乗ボーナスの出典: §1（guide.html）。
// 搭乗ボーナスは運賃種別だけで決まり、クラスには依らない（ANAと違う）。
// 株主割引だけ「積算率はセイバーと同じ、ボーナスはフレックスと同じ400」。
export const DOMESTIC_FARES = [
  { id: "flex",        label: "フレックス",           economy: { rate: 100, bp: 400 }, classJ: { rate: 110, bp: 400 }, first: { rate: 150, bp: 400 } },
  { id: "jalcard",     label: "JALカード割引",         economy: { rate: 100, bp: 400 }, classJ: { rate: 110, bp: 400 }, first: { rate: 150, bp: 400 } },
  { id: "bizflex",     label: "ビジネスフレックス",     economy: { rate: 100, bp: 400 }, classJ: { rate: 110, bp: 400 }, first: { rate: 150, bp: 400 } },
  { id: "rito",        label: "離島割引",             economy: { rate: 100, bp: 400 }, classJ: { rate: 110, bp: 400 }, first: null },
  { id: "rito_route",  label: "特定路線離島割引",       economy: { rate: 100, bp: 400 }, classJ: null,                    first: null },
  { id: "kabunushi",   label: "株主割引",             economy: { rate: 75,  bp: 400 }, classJ: { rate: 85,  bp: 400 }, first: { rate: 125, bp: 400 } },
  { id: "saver",       label: "セイバー",             economy: { rate: 75,  bp: 200 }, classJ: { rate: 85,  bp: 200 }, first: { rate: 125, bp: 200 } },
  { id: "rt_saver",    label: "往復セイバー",          economy: { rate: 75,  bp: 200 }, classJ: { rate: 85,  bp: 200 }, first: { rate: 125, bp: 200 } },
  { id: "sp_saver",    label: "スペシャルセイバー",     economy: { rate: 75,  bp: 200 }, classJ: { rate: 85,  bp: 200 }, first: null },
  { id: "promo",       label: "プロモーション",         economy: { rate: 50,  bp: 0 },   classJ: null,                    first: null },
  { id: "skymate",     label: "スカイメイト",          economy: { rate: 50,  bp: 0 },   classJ: { rate: 60,  bp: 0 },   first: { rate: 100, bp: 0 } },
  { id: "jc_skymate",  label: "JALカードスカイメイト",  economy: { rate: 50,  bp: 0 },   classJ: { rate: 60,  bp: 0 },   first: { rate: 100, bp: 0 } },
  { id: "senior",      label: "当日シニア割引",         economy: { rate: 50,  bp: 0 },   classJ: { rate: 60,  bp: 0 },   first: { rate: 100, bp: 0 } },
  { id: "it",          label: "個人包括旅行運賃（ツアー）", economy: { rate: 50, bp: 0 }, classJ: { rate: 60,  bp: 0 },   first: null },
  { id: "it_group",    label: "受注型／募集型企画旅行割引運賃", economy: { rate: 50, bp: 0 }, classJ: null,              first: null },
  { id: "school",      label: "学校研修割引運賃",       economy: { rate: 50,  bp: 0 },   classJ: null,                    first: null },
];

// 当日アップグレード（料金支払い）は、購入時の運賃・クラスで積算する（§2-1 注記）。
// ANAの「+50%」のような加算は無いので、有償アップグレードの選択肢は持たない。

// ─── 国際線 JAL便 予約クラス ─────────────────────────────────────────────────
// rate: 積算率(%)  bp: 搭乗ボーナスFOP（予約クラス基準。O・Z・G・Q・N は 0）
// 出典: §2-2（jal.html / guide.html）
export const INTL_CLASSES = [
  { code: "F", cabin: "ファーストクラス",         rate: 150, bp: 400 },
  { code: "A", cabin: "ファーストクラス",         rate: 150, bp: 400 },
  { code: "J", cabin: "ビジネスクラス",           rate: 125, bp: 400 },
  { code: "C", cabin: "ビジネスクラス",           rate: 125, bp: 400 },
  { code: "D", cabin: "ビジネスクラス",           rate: 125, bp: 400 },
  { code: "I", cabin: "ビジネスクラス",           rate: 125, bp: 400 },
  { code: "X", cabin: "ビジネスクラス",           rate: 70,  bp: 400 },
  { code: "W", cabin: "プレミアムエコノミークラス", rate: 100, bp: 400 },
  { code: "R", cabin: "プレミアムエコノミークラス", rate: 100, bp: 400 },
  { code: "E", cabin: "プレミアムエコノミークラス", rate: 70,  bp: 400 },
  { code: "Y", cabin: "エコノミークラス",         rate: 100, bp: 400 },
  { code: "B", cabin: "エコノミークラス",         rate: 100, bp: 400 },
  { code: "H", cabin: "エコノミークラス",         rate: 70,  bp: 400 },
  { code: "K", cabin: "エコノミークラス",         rate: 70,  bp: 400 },
  { code: "M", cabin: "エコノミークラス",         rate: 70,  bp: 400 },
  { code: "L", cabin: "エコノミークラス",         rate: 50,  bp: 400 },
  { code: "V", cabin: "エコノミークラス",         rate: 50,  bp: 400 },
  { code: "S", cabin: "エコノミークラス",         rate: 50,  bp: 400 },
  { code: "O", cabin: "エコノミークラス",         rate: 30,  bp: 0 },
  { code: "Z", cabin: "エコノミークラス",         rate: 30,  bp: 0 },
  { code: "G", cabin: "エコノミークラス",         rate: 30,  bp: 0 },
  { code: "Q", cabin: "エコノミークラス",         rate: 30,  bp: 0 },
  { code: "N", cabin: "エコノミークラス",         rate: 30,  bp: 0 },
];

// 包括旅行運賃（パッケージツアー）・団体包括旅行運賃・団体記録: ビジネス70%／プレエコ・エコノミー50%、搭乗ボーナス0。
export const INTL_PACKAGE = { business: 70, economy: 50, bp: 0 };

// ─── 国際線航空券で発券された日本国内区間 ───────────────────────────────────
// 原則、国際線クラスと同じ積算率（§2-3）。搭乗ボーナス400の対象クラスは国際線本体より狭い。
// 対象: F・A・J・C・D・I・X・Y・B・H・K・M → 400。W・R・E・L・V・S・O・Z・G・Q・N → 0。
export const INTL_DOM_BP_CLASSES = new Set(["F", "A", "J", "C", "D", "I", "X", "Y", "B", "H", "K", "M"]);
// 例外: 国際線プレミアムエコノミー利用時の国内区間（普通席）は100%。
//       国際線と国内区間のクラスが異なる場合、国内区間がクラスJなら125%、普通席なら100%。
export const INTL_DOM_OVERRIDE = { classJ: 125, economy: 100 };

// ─── 提携社便（ワンワールド加盟航空会社） ────────────────────────────────────
// FOPの対象はワンワールド加盟社のみ。換算率1倍。搭乗ボーナスFOPは0（FAQ 000008044）。
// 積算率は会社ごとの表（手入力で受ける）。
export const PARTNER_BP = 0;

// ─── ステイタス基準（表示用の参考。達成判定はしない） ────────────────────────
// 1年分の実績を持たないので「あと◯FOP」は出さない（旅そろばんと同じ判断）。
// 「うちJALグループ便ぶん」と「搭乗回数」は旅程の性質なので集計だけ出す。
export const STATUS_NOTE = "ステイタスはFOP（うちJALグループ便分）または搭乗回数＋FOPで決まる。詳細はJAL公式。";

// 2027年1月1日搭乗分から、JGCプレミアは「JMBプレミア」に名称が変わり、JGC入会の条件が無くなる
// （達成基準の数字は 80,000FOP または 80回かつ25,000FOP のまま）。出典: §7（info/2026/jmb/jgc-premiere-services/）。
// 2026年の搭乗実績で達成した人は現行どおり。
export const PREMIER_RENAME = { from: "2027-01-01", fromLabel: "2027年1月1日", oldName: "JGCプレミア", newName: "JMBプレミア" };

export const SOURCES = [
  ["FLY ON プログラムとは（計算式・換算率・搭乗ボーナス）", "https://www.jal.co.jp/jp/ja/jalmile/flyon/guide.html"],
  ["サービスステイタス基準一覧", "https://www.jal.co.jp/jalmile/flyon/status_conditions.html"],
  ["FLY ON ステイタス基準およびサービス内容の一部変更について（2027年1月からJGCプレミア→JMBプレミア）", "https://www.jal.co.jp/jp/ja/info/2026/jmb/jgc-premiere-services/"],
  ["JALグループ航空会社 フライトマイル積算率（国内線・国際線）", "https://www.jal.co.jp/jmb/earn/travel/flight/jal.html"],
  ["JAL国内線区間マイル表", "https://www.jal.co.jp/jmb/earn/travel/flight/jal6.html"],
  ["JAL国際線区間マイル表", "https://www.jal.co.jp/jmb/earn/travel/flight/jal5.html"],
  ["マイル数を調べる（公式シミュレーター）", "https://www.jal.co.jp/jp/ja/jalmile/milesearch/dom/"],
];
