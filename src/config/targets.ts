export type SearchRankTarget = {
  readonly asin: string;
  readonly keywords: readonly string[];
  readonly label?: string;
};

/**
 * 検索順位トラッキング対象。
 * issue #61 の初期要件: ASIN B0GWQ8FDN6 / キーワード「バートル」「空調服」
 */
export const TARGETS: readonly SearchRankTarget[] = [
  {
    asin: "B0GWQ8FDN6",
    keywords: ["バートル", "空調服","バートル ファン", "バートル AC10", "バートル 30V", "バートル 2026", "バートル ファンバッテリーセット"],
  },
];
