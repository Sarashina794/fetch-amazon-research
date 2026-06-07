import * as cheerio from "cheerio";

/** 配列内のASINを1始まり順位として返す。見つからなければ null。 */
const asinRankIn = (asins: readonly string[], asin: string): number | null => {
  const index = asins.indexOf(asin);
  return index === -1 ? null : index + 1;
};

/**
 * Amazonの検索結果ページHTMLから、指定ASINの自然検索順位とスポンサー順位を返す。
 * 検索結果カード `[data-component-type="s-search-result"]` を以下のように分類して順位を算出する:
 * - スポンサーカード: 子孫に `.puis-sponsored-label-text` を含むカード
 * - 自然検索カード: 上記以外（`data-asin=""` の空文字は両方とも除外）
 *
 * 戻り値:
 * - `organicRank`: 自然検索カードを1始まりで数えた中で最初に該当ASINが登場した位置。なければ null
 * - `sponsoredRank`: スポンサーカードを1始まりで数えた中で最初に該当ASINが登場した位置。なければ null
 */
export const findAsinRanks = (
  html: string,
  asin: string,
): { organicRank: number | null; sponsoredRank: number | null } => {
  const $ = cheerio.load(html);
  const cards = $('[data-component-type="s-search-result"]')
    .toArray()
    .map((el) => ({
      asin: $(el).attr("data-asin") ?? "",
      isSponsored: $(el).find(".puis-sponsored-label-text").length > 0,
    }))
    .filter((card) => card.asin !== "");

  const organicAsins = cards.filter((card) => !card.isSponsored).map((card) => card.asin);
  const sponsoredAsins = cards.filter((card) => card.isSponsored).map((card) => card.asin);

  return {
    organicRank: asinRankIn(organicAsins, asin),
    sponsoredRank: asinRankIn(sponsoredAsins, asin),
  };
};

/** 正規表現の1番目のキャプチャを抽出する。マッチしなければ null。 */
const captureFirst = (text: string, pattern: RegExp): string | null => {
  const match = text.match(pattern);
  return match ? (match[1] ?? null) : null;
};

/** 文字列を数値化する。NaN や null 入力時は 0 を返す。 */
const toNumberOrZero = (value: string | null): number => {
  if (value === null) return 0;
  const num = Number(value);
  return Number.isNaN(num) ? 0 : num;
};

/**
 * Amazon商品ページHTMLからレビュー件数と平均評価点を抽出する。
 * 取得できない場合は { reviewCount: 0, reviewRating: 0 } を返す。
 */
export const parseReviewSummary = (
  html: string,
): { reviewCount: number; reviewRating: number } => {
  const $ = cheerio.load(html);

  const reviewCountText = $("#acrCustomerReviewText").text();
  const reviewCountDigits =
    captureFirst(reviewCountText, /([\d,]+)/)?.replace(/,/g, "") ?? null;

  const ratingTitle = $("#acrPopover").attr("title") ?? "";
  const ratingDigits = captureFirst(ratingTitle, /5つ星のうち([\d.]+)/);

  return {
    reviewCount: toNumberOrZero(reviewCountDigits),
    reviewRating: toNumberOrZero(ratingDigits),
  };
};
