import { describe, expect, it } from "vitest";
import { findAsinRanks, parseReviewSummary } from "./parser";

/**
 * Amazon検索結果ページの検索結果カードを組み立てるヘルパー。
 * 実際のHTMLには他属性・装飾も含まれるが、パーサが依拠するのは
 * `data-component-type="s-search-result"` と `data-asin` のみ。
 */
const buildSearchResultCard = (asin: string): string =>
  `<div data-component-type="s-search-result" data-asin="${asin}"><span>dummy</span></div>`;

/**
 * スポンサープロダクト広告の検索結果カードを組み立てるヘルパー。
 * 実Amazonの検索結果ではスポンサーカードもオーガニックと同じ
 * `data-component-type="s-search-result"` を持つが、子孫に
 * `puis-sponsored-label-text` クラスを含む要素が存在する。
 */
const buildSponsoredSearchResultCard = (asin: string): string =>
  `<div data-component-type="s-search-result" data-asin="${asin}"><span class="puis-label-popover puis-sponsored-label-text">スポンサー</span></div>`;

/** 複数の検索結果カードを並べた検索結果ページHTMLを組み立てる */
const buildSearchResultsHtml = (asins: readonly string[]): string => {
  const cards = asins.map(buildSearchResultCard).join("\n");
  return `<html><body><div id="search">${cards}</div></body></html>`;
};

describe("parser", () => {
  describe("findAsinRanks", () => {
    describe("正常系", () => {
      it("正常系: 該当ASINが自然検索の2番目に登場するとき、organicRank=2 / sponsoredRank=null を返す", () => {
        // Arrange
        const html = buildSearchResultsHtml([
          "B000000001",
          "B000000002",
          "B000000003",
        ]);
        const asin = "B000000002";

        // Act
        const result = findAsinRanks(html, asin);

        // Assert
        expect(result).toEqual({ organicRank: 2, sponsoredRank: null });
      });

      it("正常系: 該当ASINが自然検索の1番目に登場するとき、organicRank=1 / sponsoredRank=null を返す", () => {
        // Arrange
        const html = buildSearchResultsHtml(["B0AAAAAAAA", "B0BBBBBBBB"]);
        const asin = "B0AAAAAAAA";

        // Act
        const result = findAsinRanks(html, asin);

        // Assert
        expect(result).toEqual({ organicRank: 1, sponsoredRank: null });
      });

      it("正常系: 自然/スポンサー両方に同一ASINが出現するとき、organicRank/sponsoredRank の両方が返る", () => {
        // Arrange: スポンサー2枚（1枚目に対象ASIN）、自然2枚（2枚目に対象ASIN）
        const html = [
          buildSponsoredSearchResultCard("B0X"),
          buildSponsoredSearchResultCard("B0Y"),
          buildSearchResultCard("B0Z"),
          buildSearchResultCard("B0X"),
        ].join("\n");

        // Act
        const result = findAsinRanks(html, "B0X");

        // Assert: 自然検索内ではB0Xは2番目、スポンサー内ではB0Xは1番目
        expect(result).toEqual({ organicRank: 2, sponsoredRank: 1 });
      });
    });

    describe("準正常系", () => {
      it("準正常系: 該当ASINが検索結果に含まれないとき、organicRank=null / sponsoredRank=null を返す", () => {
        // Arrange
        const html = buildSearchResultsHtml(["B000000001", "B000000002"]);
        const asin = "B0ZZZZZZZZ";

        // Act
        const result = findAsinRanks(html, asin);

        // Assert
        expect(result).toEqual({ organicRank: null, sponsoredRank: null });
      });

      it('準正常系: 先頭の data-asin="" スポンサー枠を除外し、直後のASINが自然1位として返る', () => {
        // Arrange: 先頭にスポンサー枠（data-asin=""）を置き、その後ろにASINを並べる
        const html = [
          buildSearchResultCard(""),
          buildSearchResultCard("B000000001"),
          buildSearchResultCard("B000000002"),
        ].join("\n");
        const asin = "B000000001";

        // Act
        const result = findAsinRanks(html, asin);

        // Assert
        expect(result).toEqual({ organicRank: 1, sponsoredRank: null });
      });

      it("準正常系: puis-sponsored-label-text を含むスポンサーカードを自然順位カウントから除外する", () => {
        // Arrange: 先頭2枚がスポンサー、続く2枚が自然検索結果
        const html = [
          buildSponsoredSearchResultCard("B000000010"),
          buildSponsoredSearchResultCard("B000000020"),
          buildSearchResultCard("B000000001"),
          buildSearchResultCard("B000000002"),
        ].join("\n");

        // Act
        const firstNatural = findAsinRanks(html, "B000000001");
        const secondNatural = findAsinRanks(html, "B000000002");

        // Assert: 自然1位/2位、それぞれスポンサーには出現していない
        expect(firstNatural).toEqual({ organicRank: 1, sponsoredRank: null });
        expect(secondNatural).toEqual({ organicRank: 2, sponsoredRank: null });
      });

      it("準正常系: スポンサーカードにのみ存在し自然検索側にないASINは organicRank=null / sponsoredRank が返る", () => {
        // Arrange: 指定ASINはスポンサー枠にしか出現しない
        const html = [
          buildSponsoredSearchResultCard("B0SPONSORX"),
          buildSearchResultCard("B0NATURAL1"),
        ].join("\n");

        // Act
        const result = findAsinRanks(html, "B0SPONSORX");

        // Assert
        expect(result).toEqual({ organicRank: null, sponsoredRank: 1 });
      });
    });
  });

  describe("parseReviewSummary", () => {
    describe("正常系", () => {
      it("正常系: 「12,345個の評価」「5つ星のうち4.3」が含まれるHTMLから { reviewCount: 12345, reviewRating: 4.3 } を返す", () => {
        // Arrange
        const html = `
          <html><body>
            <span id="acrCustomerReviewText">12,345個の評価</span>
            <span id="acrPopover" title="5つ星のうち4.3"></span>
          </body></html>
        `;

        // Act
        const result = parseReviewSummary(html);

        // Assert
        expect(result).toEqual({ reviewCount: 12345, reviewRating: 4.3 });
      });

      it("正常系: カンマなし「7個の評価」「5つ星のうち5」から { reviewCount: 7, reviewRating: 5 } を返す", () => {
        // Arrange
        const html = `
          <html><body>
            <span id="acrCustomerReviewText">7個の評価</span>
            <span id="acrPopover" title="5つ星のうち5"></span>
          </body></html>
        `;

        // Act
        const result = parseReviewSummary(html);

        // Assert
        expect(result).toEqual({ reviewCount: 7, reviewRating: 5 });
      });

      it("正常系: 括弧形式「(43)」をレビュー数として抽出し { reviewCount: 43, reviewRating: 4.5 } を返す", () => {
        // Arrange: 実際の商品ページに見られる括弧形式のレビュー数表示
        const html = `
          <html><body>
            <span id="acrCustomerReviewText" aria-label="43 レビュー">(43)</span>
            <span id="acrPopover" title="5つ星のうち4.5"></span>
          </body></html>
        `;

        // Act
        const result = parseReviewSummary(html);

        // Assert
        expect(result).toEqual({ reviewCount: 43, reviewRating: 4.5 });
      });
    });

    describe("異常系", () => {
      it("異常系: 要素が存在しないHTMLでは { reviewCount: 0, reviewRating: 0 } を返す", () => {
        // Arrange
        const html = "<html><body><div>no review info here</div></body></html>";

        // Act
        const result = parseReviewSummary(html);

        // Assert
        expect(result).toEqual({ reviewCount: 0, reviewRating: 0 });
      });
    });
  });
});
