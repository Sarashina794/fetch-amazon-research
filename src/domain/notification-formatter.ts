type SearchRankResult = {
  readonly asin: string;
  readonly label?: string;
  readonly ranks: readonly {
    readonly keyword: string;
    readonly organicRank: number | null;
    readonly sponsoredRank: number | null;
  }[];
  readonly reviewCount: number;
  readonly reviewRating: number;
};

type FormatSearchRankNotificationParams = {
  readonly date: string;
  readonly results: readonly SearchRankResult[];
  readonly errors: ReadonlyArray<{ readonly asin: string; readonly error: Error }>;
};

const formatRankPart = (
  label: "自然" | "スポンサー",
  rank: number | null,
): string => `${label} ${rank === null ? "圏外" : `${rank}位`}`;

const formatResultBlock = (result: SearchRankResult): readonly string[] => {
  const header = result.label
    ? `*ASIN: ${result.asin}* (${result.label})`
    : `*ASIN: ${result.asin}*`;
  const rankLines = result.ranks.map(
    ({ keyword, organicRank, sponsoredRank }) =>
      `• ${keyword}: ${formatRankPart("自然", organicRank)} / ${formatRankPart("スポンサー", sponsoredRank)}`,
  );
  const reviewLine = `レビュー: ${result.reviewCount.toLocaleString()}件（${result.reviewRating}点）`;
  return [header, ...rankLines, reviewLine];
};

export const formatSearchRankNotification = (
  params: FormatSearchRankNotificationParams,
): string => {
  const titleLine = `*検索順位トラッキング完了（${params.date}）*`;

  const bodyLines =
    params.results.length === 0
      ? ["結果はありませんでした"]
      : params.results.flatMap(formatResultBlock);

  const errorLines =
    params.errors.length === 0
      ? []
      : [
          "[エラー]",
          ...params.errors.map(({ asin, error }) => `${asin}: ${error.message}`),
        ];

  return [titleLine, ...bodyLines, ...errorLines].join("\n");
};
