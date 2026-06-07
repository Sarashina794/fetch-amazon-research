import { describe, expect, it } from "vitest";
import { formatSearchRankNotification } from "./notification-formatter";

describe("formatSearchRankNotification", () => {
  describe("正常系", () => {
    it("正常系: label付き・キーワード1件で organic/sponsored 両方ありのresultが期待通りのフォーマットで返される", () => {
      // Arrange
      const params = {
        date: "2026-06-05",
        results: [
          {
            asin: "B000000001",
            label: "商品A",
            ranks: [{ keyword: "作業着", organicRank: 3, sponsoredRank: 1 }],
            reviewCount: 1234,
            reviewRating: 4.3,
          },
        ],
        errors: [],
      };
      const expected = [
        "*検索順位トラッキング完了（2026-06-05）*",
        "*ASIN: B000000001* (商品A)",
        "• 作業着: 自然 3位 / スポンサー 1位",
        "レビュー: 1,234件（4.3点）",
      ].join("\n");

      // Act
      const result = formatSearchRankNotification(params);

      // Assert
      expect(result).toBe(expected);
    });

    it("正常系: 複数キーワード（organic/sponsored の null パターン混在）が定義順に並ぶ", () => {
      // Arrange
      const params = {
        date: "2026-06-05",
        results: [
          {
            asin: "B000000002",
            label: "商品B",
            ranks: [
              { keyword: "作業着", organicRank: 3, sponsoredRank: 1 },
              { keyword: "つなぎ", organicRank: null, sponsoredRank: 2 },
              {
                keyword: "オーバーオール",
                organicRank: 12,
                sponsoredRank: null,
              },
              { keyword: "圏外ワード", organicRank: null, sponsoredRank: null },
            ],
            reviewCount: 50,
            reviewRating: 4.0,
          },
        ],
        errors: [],
      };

      // Act
      const result = formatSearchRankNotification(params);

      // Assert
      expect(result).toContain("• 作業着: 自然 3位 / スポンサー 1位");
      expect(result).toContain("• つなぎ: 自然 圏外 / スポンサー 2位");
      expect(result).toContain("• オーバーオール: 自然 12位 / スポンサー 圏外");
      expect(result).toContain("• 圏外ワード: 自然 圏外 / スポンサー 圏外");
      const sagyouIndex = result.indexOf("• 作業着:");
      const tsunagiIndex = result.indexOf("• つなぎ:");
      const overallIndex = result.indexOf("• オーバーオール:");
      const kengaiIndex = result.indexOf("• 圏外ワード:");
      expect(sagyouIndex).toBeLessThan(tsunagiIndex);
      expect(tsunagiIndex).toBeLessThan(overallIndex);
      expect(overallIndex).toBeLessThan(kengaiIndex);
    });

    it("正常系: label 未指定のとき (label) 部分が含まれない", () => {
      // Arrange
      const params = {
        date: "2026-06-05",
        results: [
          {
            asin: "B000000003",
            ranks: [{ keyword: "作業着", organicRank: 5, sponsoredRank: 8 }],
            reviewCount: 10,
            reviewRating: 3.5,
          },
        ],
        errors: [],
      };
      const expected = [
        "*検索順位トラッキング完了（2026-06-05）*",
        "*ASIN: B000000003*",
        "• 作業着: 自然 5位 / スポンサー 8位",
        "レビュー: 10件（3.5点）",
      ].join("\n");

      // Act
      const result = formatSearchRankNotification(params);

      // Assert
      expect(result).toBe(expected);
    });

    it("正常系: reviewCountが7桁の場合カンマ区切りで出力される", () => {
      // Arrange
      const params = {
        date: "2026-06-05",
        results: [
          {
            asin: "B000000004",
            label: "商品D",
            ranks: [{ keyword: "作業着", organicRank: 1, sponsoredRank: 1 }],
            reviewCount: 1234567,
            reviewRating: 4.8,
          },
        ],
        errors: [],
      };

      // Act
      const result = formatSearchRankNotification(params);

      // Assert
      expect(result).toContain("レビュー: 1,234,567件（4.8点）");
    });
  });

  describe("準正常系", () => {
    it("準正常系: results が空のときタイトル直後に「結果はありませんでした」が含まれる", () => {
      // Arrange
      const params = {
        date: "2026-06-05",
        results: [],
        errors: [],
      };
      const expected = [
        "*検索順位トラッキング完了（2026-06-05）*",
        "結果はありませんでした",
      ].join("\n");

      // Act
      const result = formatSearchRankNotification(params);

      // Assert
      expect(result).toBe(expected);
    });

    it("準正常系: errors が1件以上のとき末尾に [エラー] セクションが含まれる", () => {
      // Arrange
      const params = {
        date: "2026-06-05",
        results: [
          {
            asin: "B000000005",
            label: "商品E",
            ranks: [{ keyword: "作業着", organicRank: 1, sponsoredRank: 1 }],
            reviewCount: 100,
            reviewRating: 4.0,
          },
        ],
        errors: [{ asin: "B000000099", error: new Error("API timeout") }],
      };

      // Act
      const result = formatSearchRankNotification(params);

      // Assert
      expect(result).toContain("[エラー]");
      expect(result).toContain("B000000099: API timeout");
      const errorHeaderIndex = result.indexOf("[エラー]");
      const reviewLineIndex = result.indexOf("レビュー:");
      expect(reviewLineIndex).toBeLessThan(errorHeaderIndex);
    });
  });
});
