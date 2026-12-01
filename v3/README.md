# モロッコ旅行記 v3（実験版）

`v3/index.html` 1ページで、文体を切り替えるとテーマ（配色・フォント・背景・写真の扱い）、レイアウト、章立て、写真までページ全体が入れ替わる。
`file://` でも GitHub Pages の `/morocco-2026/v3/` でも動く。v2（`site/` 直下）のファイルは一切変更しない。
データ形式は `SCHEMA.md` を参照。

## 構成
```
v3/
  index.html            エントリ。photos.js → ed_*.js（無くても可）→ Leaflet → core/render/app の順に読む
  SCHEMA.md             編集版データの形式（契約）
  README.md             このファイル
  assets/
    base.css            構造・ヘッダー・ボトムバー・シート・カーテン・ライトボックス・地図・共通ブロックの既定
    themes.css          レイアウトごとのテーマ（body[data-layout=…] でスコープ）
    core.js             ヘルパー、Live Photo 再生、写真クリック→ライトボックス、ルート地図（window.V3）
    render.js           編集版オブジェクト → HTML（表紙・目次・章・ブロック・アウトロ・フッター）
    app.js              シェル：文体切替（カーテン）、シート、目次ジャンプ、進捗バー、縦書きのホイール横スクロール
  data/
    ed_funny.js ed_serious.js ed_travelogue.js ed_sawaki.js ed_hardboiled.js ed_kansai.js
```
共有データは `../data/photos.js`（`PHOTOS`/`PLACES`）、画像は `../img/thumb|large/ID.jpg`、動画は `../video/ID.mp4`。

## 文体とレイアウト
| tone | layout | 見た目 |
|---|---|---|
| funny | `ranking` | ポップ雑誌。サフラン/ピンク/ティール、Dela Gothic One + M PLUS Rounded、ポラロイド＋テープ、「第N位」、シール風 score、バウンス表示、stat はカウントアップ |
| serious | `documentary` | 白と黒、Shippori Mincho / Noto Serif JP。全画面の章扉、画面幅いっぱいの写真、小さな灰色キャプション、大きなプルクォート |
| travelogue | `guide` | 砂色のガイドブック。日別の章、PC は左に sticky の章インデックス・スマホは横スクロールのチップ、tip は色付き囲み、cost はレシート風 |
| sawaki | `vertical` | 紙のテクスチャ、写真はグレー寄り。PC（769px〜）は `writing-mode: vertical-rl` の横スクロール（マウスホイール→横スクロール）、スマホ（〜768px）は横書き |
| hardboiled | `noir` | 黒地、Special Elite + Noto Serif JP、モノクロ写真＋ビネット、フィルムグレイン、case は事件ファイル（赤い CLOSED スタンプ）、ゆっくりフェード |
| kansai | `chat` | LINE 風トークルーム。me は右・緑、相手は左・丸アバター（ワ/相/警/子）、narr は中央、スクロールでポップイン。章＝トークルーム、目次＝トーク一覧風 |

どのレイアウトでも全ブロック（p, photo, photos, quote, chat, rank, case, tip, cost, stat, map, timeline, divider）を表示でき、見た目だけがレイアウトに合わせて変わる。

## 切替の仕組み
- 既定は `funny`。優先順位は `?tone=` → localStorage `moroccoV3Tone` → `funny`。切り替えると `history.replaceState` で URL の `?tone=` も更新する。
- PC（〜1280px は select、それ以上はセグメント）はヘッダーから、スマホ（≤768px）は下部バーの「文体」→ボトムシートから切り替える。「目次」は両方にある（PC はポップオーバー）。
- 切替時は次のテーマ色のカーテンが画面を覆い、その間に描画して先頭へスクロールし、カーテンが抜ける。`prefers-reduced-motion` ではフェードのみ。連打しても最後の選択で止まる。
- `data/ed_*.js` が無い／読み込めない文体は切替から外れる。1つも無ければメッセージを表示する。

## 写真・動画・地図・ライトボックス
- 写真 ID が `photos.js` に無い場合は黙って無視（コンソールに警告のみ）。画像の読み込み失敗は縞模様の枠になる。
- `live: true` の写真は LIVE バッジ付き。PC はホバー、スマホは長押し（またはバッジのタップ）で `../video/ID.mp4` を再生。失敗しても静止画のまま。
- ライトボックスは章（または表紙）内の写真を順に巡る。←→・Esc・スワイプ・下スワイプで閉じる。キャプションはブロックの `caption`（無ければ非表示）。
- `map` ブロックは `dates`（無ければ `places`、それも無ければ全行程。モロッコの範囲 lat 27–36.5, lng -13〜-1 に限定）の GPS 写真から線と点を描く。点をクリックするとライトボックス。タイルは Esri World_Topo_Map（OSM は file:// で遮断されるため使わない）。スマホは「タップで操作」のオーバーレイで、タップするまでページスクロールを奪わない。表示領域に入ってから初期化する。

## 編集版を追加・編集するには
1. `data/ed_<key>.js` を作る。中身は `window.EDITIONS = window.EDITIONS || {}; window.EDITIONS["<key>"] = { …JSON… };`。形式は `SCHEMA.md`。
2. 新しい tone key を増やす場合は `assets/app.js` の `ORDER` と `META`（カーテン色・表示名）、`index.html` の `<script>` を追加する。
3. レイアウト（`layout`）は `ranking | documentary | guide | vertical | noir | chat` のいずれか。新しい見た目が欲しいときは `LAYOUTS`（app.js）に名前を足し、`themes.css` に `body[data-layout=名前]` のブロックを書く。ブロックのマークアップは `render.js` の `B`（ブロック種別ごとの関数）が出す共通 HTML で、クラス名は `b-p / b-photo / b-photos / b-quote / b-chat / b-rank / b-case / b-tip / b-cost / b-stat / b-map / b-tl / b-div`。
4. 事実のルールは `SCHEMA.md` を守る。

## 動作確認メモ
Playwright で 6 文体 × PC(1440x900)/スマホ(390x844) を確認。文体切替・URL/localStorage・ライトボックス・地図・縦書きのホイール横スクロール・ボトムシート・reduced-motion・欠けた編集版の無視を確認済み。
