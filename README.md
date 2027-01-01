# 旅ログ (TabiLog) — 地図でつなぐ旅の記録＆47都道府県制覇マップ

世界・日本の旅行スポットをインタラクティブな地図上にピン留めし、旅行単位（トリップ）でルート線をつないだり、日本の47都道府県制覇率・経県値を自動集計してスマホ・PC間でクラウド同期できるWebアプリケーションです。

## 公開サイトURL

- **Firebase Hosting 版（Googleログイン同期すぐ利用可）**: https://tabilog-shunto-2026.web.app
- **GitHub Pages 版**: https://kanoya0701-spec.github.io/trip.log/
  - ※ GitHub リポジトリの **Settings → Pages** で **Build and deployment > Source** を **`Deploy from a branch`（Branch: `main` / `/(root)`）** または **`GitHub Actions`** に設定すると上記 URL で公開されます。
  - ※ GitHub Pages のドメインで Google ログイン同期を使う場合は、[Firebase Console (Authentication > 設定 > 承認済みドメイン)](https://console.firebase.google.com/project/tabilog-shunto-2026/authentication/settings) に `kanoya0701-spec.github.io` を追加してください。

## 主な機能

1. **世界・日本対応インタラクティブマップ（4種類の地図切替）**
   - 標準ワールド・日本地図 / 国土地理院（日本淡色） / 航空・衛星写真 / ナイト・ダーク地図をワンクリック切替
   - **場所検索**：日本国内・海外の都市・観光名所・駅・施設を日本語で検索してそのまま記録
   - **地図クリック追加**：地図上の好きな場所をクリックすると逆ジオコーディングで国名・都道府県・地名を自動判定
   - **現在地（GPS）追加**：旅先でスマホからワンタップ記録
2. **旅行ルート・旅程グループ化（トリップ機能）**
   - トリップ（タイトル・日程・テーマカラー・アイコン・移動手段・メモ）を作成し、複数スポットを紐づけ可能
   - 地図上に**順番付きピン（①→②→③...）**と**カラーの破線ルートライン**を自動描画
   - サイドバーのタイムライン旅程表から巡回順（↑/↓）の並び替え・総移動距離（直線概算km）の確認が可能
3. **日本の47都道府県 制覇マップ＆経県値ダッシュボード**
   - 日本国内のスポットをピン留めすると該当都道府県を**自動的に制覇カウント**
   - 日本列島タイルマップから都道府県をタップして「宿泊 (4pt)」「訪問 (3pt)」「通過 (1pt)」「未訪問 (0pt)」の手動記録や都道府県ごとの思い出メモも保存可能
   - 制覇率プログレスバー（`XX / 47`）・経県値（満点188pt）・地方別進捗を表示
4. **スマホ・PC間のリアルタイムクラウド同期（Firebase）＋ゲストモード**
   - **Googleアカウントでログイン**すると Cloud Firestore により複数端末間でリアルタイム同期
   - 写真もブラウザ内で自動軽量圧縮されるためクラウド同期に対応
   - ログイン前のお試し（ローカル保存）や JSON バックアップ書き出し・復元にも対応

## ローカル開発の手順

```bash
npm install
npm run dev
```

## 本番ビルド＆デプロイ

```bash
npm run build
git add -A && git commit -m "Update build" && git push
npx -y firebase-tools@latest deploy --project tabilog-shunto-2026
```
