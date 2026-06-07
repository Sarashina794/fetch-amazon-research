/**
 * Amazon検索順位トラッキング オーケストレーションサービス
 */
import {
  fetchAmazonSearchHtml,
  fetchAmazonProductHtml,
} from "../clients/amazon-search.client.ts";
import { findAsinRanks, parseReviewSummary } from "../domain/parser.ts";
import { sendSlackNotification } from "../clients/slack.client.ts";
import { formatSearchRankNotification } from "../domain/notification-formatter.ts";
import { TARGETS, type SearchRankTarget } from "../config/targets.ts";

type RankEntry = {
  readonly keyword: string;
  readonly organicRank: number | null;
  readonly sponsoredRank: number | null;
};

type SearchRankResult = {
  readonly asin: string;
  readonly label?: string;
  readonly ranks: readonly RankEntry[];
  readonly reviewCount: number;
  readonly reviewRating: number;
};

type SearchRankError = {
  readonly asin: string;
  readonly error: Error;
};

const getTodayJstDate = (): string => {
  const now = new Date();
  // JST = UTC+9
  const jstNow = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  const year = jstNow.getUTCFullYear();
  const month = String(jstNow.getUTCMonth() + 1).padStart(2, "0");
  const day = String(jstNow.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const log = (step: string, detail: unknown): void => {
  console.log(
    JSON.stringify({ step, detail, timestamp: new Date().toISOString() }),
  );
};

const processTarget = async (
  target: SearchRankTarget,
): Promise<SearchRankResult> => {
  let ranks: readonly RankEntry[] = [];
  for (const keyword of target.keywords) {
    const html = await fetchAmazonSearchHtml(keyword);
    const sponsoredMarkCount = (html.match(/puis-sponsored-label-text/g) ?? [])
      .length;
    const { organicRank, sponsoredRank } = findAsinRanks(html, target.asin);
    log("fetchAmazonSearchHtml", {
      asin: target.asin,
      keyword,
      htmlLength: html.length,
      sponsoredMarkCount,
      organicRank,
      sponsoredRank,
    });
    ranks = [...ranks, { keyword, organicRank, sponsoredRank }];
  }

  const productHtml = await fetchAmazonProductHtml(target.asin);
  const { reviewCount, reviewRating } = parseReviewSummary(productHtml);
  log("fetchAmazonProductHtml", {
    asin: target.asin,
    htmlLength: productHtml.length,
    reviewCount,
    reviewRating,
  });

  return {
    asin: target.asin,
    label: target.label,
    ranks,
    reviewCount,
    reviewRating,
  };
};

export const trackAmazonSearchRank = async (
  targets: readonly SearchRankTarget[] = TARGETS,
): Promise<void> => {
  if (targets.length === 0) {
    await sendSlackNotification({
      message: "検索順位トラッキング対象が登録されていません。",
    });
    return;
  }

  const date = getTodayJstDate();

  let results: readonly SearchRankResult[] = [];
  let errors: readonly SearchRankError[] = [];

  for (const target of targets) {
    try {
      const result = await processTarget(target);
      results = [...results, result];
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      errors = [...errors, { asin: target.asin, error }];
    }
  }

  const message = formatSearchRankNotification({ date, results, errors });
  await sendSlackNotification({ message });
};
