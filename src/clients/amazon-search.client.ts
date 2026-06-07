const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36";

const DEFAULT_COOKIE = "i18n-prefs=JPY; lc-acbjp=ja_JP";

const buildHeaders = (): Record<string, string> => ({
  "User-Agent": USER_AGENT,
  "Accept-Language": "ja-JP,ja;q=0.9,en-US;q=0.8,en;q=0.7",
  Accept:
    "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Encoding": "gzip, deflate, br",
  "Cache-Control": "max-age=0",
  "Upgrade-Insecure-Requests": "1",
  "Sec-Ch-Ua":
    '"Google Chrome";v="124", "Chromium";v="124", "Not-A.Brand";v="99"',
  "Sec-Ch-Ua-Mobile": "?0",
  "Sec-Ch-Ua-Platform": '"Windows"',
  "Sec-Fetch-Dest": "document",
  "Sec-Fetch-Mode": "navigate",
  "Sec-Fetch-Site": "none",
  "Sec-Fetch-User": "?1",
  Cookie: process.env.AMAZON_COOKIE?.trim() || DEFAULT_COOKIE,
});

/**
 * Amazon検索結果ページのHTMLを取得する
 * @param keyword 検索キーワード
 * @returns 検索結果ページのHTML文字列
 */
export async function fetchAmazonSearchHtml(keyword: string): Promise<string> {
  const url = `https://www.amazon.co.jp/s?k=${encodeURIComponent(keyword)}`;
  const response = await fetch(url, { headers: buildHeaders() });

  if (!response.ok) {
    throw new Error(`Amazon search fetch failed: ${response.status}`);
  }

  return response.text();
}

/**
 * Amazon商品ページのHTMLを取得する
 * @param asin 商品のASIN
 * @returns 商品ページのHTML文字列
 */
export async function fetchAmazonProductHtml(asin: string): Promise<string> {
  const url = `https://www.amazon.co.jp/dp/${asin}`;
  const response = await fetch(url, { headers: buildHeaders() });

  if (!response.ok) {
    throw new Error(`Amazon product fetch failed: ${response.status}`);
  }

  return response.text();
}
