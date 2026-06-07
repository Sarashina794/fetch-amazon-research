# fetch-amazon-research

Amazon.co.jp 上の対象商品について、検索キーワードごとの順位とレビュー要約を毎日 JST 12:00 に取得し、Slack へ通知するローカル常駐サーバー。

## 対象 (初期設定)

- ASIN: `B0GWQ8FDN6`
- 検索キーワード: `バートル`, `空調服`

対象を変更するときは `src/config/targets.ts` を編集する。

## セットアップ

```bash
npm install
cp .env.example .env
# .env を編集して SLACK_WEBHOOK_URL を設定
```

## 起動

```bash
# 常駐モード (JST 12:00 に毎日実行)
npm start

# 1 回だけ即時実行して終了
npm run run-once
```

## テスト

```bash
npm test
```

## 環境変数

| 変数名 | 必須 | 内容 |
| --- | --- | --- |
| `SLACK_WEBHOOK_URL` | ◯ | Slack Incoming Webhook URL |
| `AMAZON_COOKIE` | △ | Amazon.co.jp のログイン Cookie。未設定でも動作するが、結果がスポンサー圏外などになりやすい |

## 構成

```
src/
├── index.ts                              # node-cron で 12:00 に発火するエントリ
├── config/targets.ts                     # 取得対象 (ASIN / キーワード)
├── clients/
│   ├── amazon-search.client.ts           # Amazon ページ取得
│   └── slack.client.ts                   # Slack Webhook 通知
├── domain/
│   ├── parser.ts                         # HTML から順位・レビュー抽出
│   └── notification-formatter.ts         # 通知テキスト整形
└── services/
    └── track-amazon-search-rank.service.ts  # オーケストレーション
```
