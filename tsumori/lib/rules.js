// JAL Life Status ポイント（LSP）制度の数値をここに集約する。
// 根拠はすべて docs/RULES_SOURCE_JAL.md（2026-12-24 にJAL公式をブラウザで開いて確認）。
// このファイル以外に制度の数値を直書きしないこと。改定時は RULES_SOURCE_JAL.md を先に直す。

export const RULE_CHECKED_AT = "2026-12-24";

// ─── LSPの積算基準（RULES_SOURCE_JAL.md §1・§2） ───────────────────────────
// 生涯累計・有効期限なし・家族合算なし。基準に到達した翌日に積算される。
export const LSP = {
  // JALグループ国内線: 1搭乗（片道）5ポイント。距離・運賃・クラスに関係なし。
  // 条件は「マイル積算対象運賃で搭乗し、JMBにマイル積算された場合」。特典航空券は対象外。
  domestic: { unit: 1, pts: 5 },
  // JAL国際線: 1,000区間マイルごと5ポイント。積算率に関係なく区間マイル100%で数える。端数は次へ繰り越し。
  intl: { unit: 1000, pts: 5 },
  // JALカード: ショッピングマイル2,000マイルごと5ポイント
  //（特約店・ショッピングマイル・プレミアム・アドオンマイルを含む。搭乗ボーナスマイルは対象外）。
  jalcard: { unit: 2000, pts: 5 },
  // JAL Pay: 基本マイル400マイルごと1ポイント（マイルUPプログラム・キャンペーンのボーナスマイルは対象外）。
  jalpay: { unit: 400, pts: 1 },
  // ジャルパック: 国内ツアー1回3ポイント、海外ツアー1回10ポイント（2025-07-01出発分から）。
  jalpackDomestic: { unit: 1, pts: 3 },
  jalpackIntl: { unit: 1, pts: 10 },
  // 「そのほか」は年間のポイント数を直接受ける（JAL Mall・機内販売・でんき・光・NEOBANKなど）。
  other: { unit: 1, pts: 1 },
};

// ─── 決済額をマイルに直す率（RULES_SOURCE_JAL.md §7） ───────────────────────
// JALカード ショッピングマイル: 未加入 200円=1マイル／ショッピングマイル・プレミアム入会 100円=1マイル。
export const JALCARD_YEN_PER_MILE = { standard: 200, premium: 100 };
// JAL Pay 基本マイル: 日本円決済 0.5%（200円=1マイル）／外貨決済 1.2%。
export const JALPAY_MILES_PER_YEN = { domestic: 0.005, overseas: 0.012 };

// ─── 到達の線（RULES_SOURCE_JAL.md §3） ────────────────────────────────────
// 2026-12-24 CHIKAさん決定: 目標は4つから選ぶ。JMB elite 250・elite plus 500 は入れない。
export const GOALS = [
  { id: "jgc3", label: "JALグローバルクラブ入会", short: "JGC入会（Three Star）", pts: 1500 },
  { id: "jgc4", label: "JGC Four Star", short: "Four Star", pts: 3000 },
  { id: "jgc5", label: "JGC Five Star", short: "Five Star", pts: 6000 },
  { id: "jgc6", label: "JGC Six Star", short: "Six Star", pts: 12000 },
];
// JGC入会には 1,500pt に加えて、JGC CLUB-Aカード以上のJALカードの保有が要る（§3）。
export const JGC_CARD_NOTE = "JALグローバルクラブに入るには、1,500ポイントのほかに、CLUB-Aカード・CLUB-Aゴールドカード・JALダイナースカード・プラチナ・プラチナ ProのいずれかのJGC JALカードが要ります。";

// ─── 2027年 ダブルLSPキャンペーン（RULES_SOURCE_JAL.md §5） ─────────────────
// 2026-12-24 CHIKAさん決定: 計算には入れない。注記だけ出す。期間が過ぎたら消す。
export const CAMPAIGN = {
  showUntil: "2027-03-31",
  text: "2027年1月から3月は、JAL Life Status プログラム3周年のダブルLSPキャンペーンがあります。エントリーすると、国内線（1月4日〜2月28日搭乗分、片道5搭乗まで）・JALカード（1月〜2月、20万円ごと）・JAL Pay（1月〜3月）にボーナスが付き、全部合わせて最大70ポイントです。この計算には入れていません。",
  url: "https://www.jal.co.jp/jp/ja/121campaign/lsp/2027/3rd-anniversary/",
};

// ─── 何年先まで追うか ───────────────────────────────────────────────────────
export const MAX_YEARS = 50;
export const DEADLINE_CHOICES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 15, 20];

export const SOURCES = [
  ["Life Status ポイント（LSP）をためる（積算基準の表）", "https://www.jal.co.jp/jp/ja/jmb/lsp/service/"],
  ["Life Status ポイント 積算対象サービス詳細（積算条件）", "https://www.jal.co.jp/jp/ja/jmb/lsp/service/detail/"],
  ["Star グレード達成基準", "https://www.jal.co.jp/jp/ja/jmb/lsp/jgc/"],
  ["JALグローバルクラブ ご入会にあたって（入会資格）", "https://www.jal.co.jp/jp/ja/jmb/lsp/jgc/qualification/"],
  ["JAL国際線区間マイル表", "https://www.jal.co.jp/jmb/earn/travel/flight/jal5.html"],
  ["JALカード ショッピングマイル・プレミアム（200円=1マイル／100円=1マイル）", "https://www.jal.co.jp/jp/ja/jalcard/function/jpp.html"],
  ["JAL PayマイルUPプログラム（基本マイル0.5%・1.2%。LSPはボーナス分を除く）", "https://www.jal.co.jp/jp/ja/jmb/jalpay/pay/mileup/"],
  ["JAL Life Status プログラム3周年 ダブルLSPキャンペーン", "https://www.jal.co.jp/jp/ja/121campaign/lsp/2027/3rd-anniversary/"],
];
