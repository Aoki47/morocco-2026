# モロッコ旅行記サイト SPEC

2026/10/31〜11/9 のモロッコ旅行の記録。`index.html` をダブルクリックすれば `file://` のまま動く静的サイト。

## ページ
| ファイル | 内容 |
|---|---|
| `index.html` | ヒーロー（`STORY.heroImage`）、プロローグ、全行程地図（GPS から引いたルート＋日別ピン）、10日分のカード、旅の数字、ベストショット（`STORY.bestShots`）、エピローグ |
| `day.html?d=1..10` | その日のヒーロー、ミニ地図、文体別の本文（`inline` 写真を段落の間に挟む）、その日の全写真、前日／翌日へのナビ |
| `gallery.html` | 全559枚（同構図の重複121枚を除外済み）。Day・場所・LIVE で絞り込める |

共通機能:
- 文体セレクトは 面白おかしい／シリアス／旅行記風／沢木耕太郎風／ハードボイルド／関西弁 の6種類。選んだものは `localStorage` の `moroccoTone2` に保存（既定は funny）される。`?tone=kansai` のように URL でも指定できる。
- ライトボックスは ←→ キー、スワイプ、Esc に対応。
- Live Photo は、PC ではホバー、スマホでは長押しか LIVE バッジのタップで `video/IMG_xxxx.mp4`（`site/video/` 内の圧縮コピー）を再生する。パスは `common.js` の `C.videoSrc(id)` 1か所で管理。動画が無い／読み込み失敗の場合は静止画のまま（`error` で静かにフォールバック）。

## スマホ UI（幅 ≤ 768px。URL はPCと同じ、レスポンシブ。≥1024px は従来どおり）
- 上部ヘッダーは非表示。細いタイトルバー（`.mbar`、スクロールダウンで隠れ、アップで再表示）。日ページでは日名を表示し、上端に本文の進捗バー（`.mprog`）。
- 下部固定タブバー（Top / Days / Map / Gallery / 文体、safe-area 対応、タップ領域 ≥ 48px）。Days はボトムシートで10日分（サムネ・Day N・日付・タイトル）、文体はボトムシートの大きなラジオ一覧（現在値をハイライト、選択で `moroccoTone2` に保存して閉じる）。シートは背景タップ／下スワイプ／Esc で閉じる。実装は `mobile.js`、スタイルは `mobile.css`。
- index: ヒーロー 100svh、日別カードは横スクロールのスナップ式カルーセル、地図は高さ 60svh で「タップで操作」オーバーレイ（タップするまでページスクロールを奪わない。地図外をタッチすると再ガード）、数字は2列、ベストショットは2列。
- day: ヒーロー・本文中画像は左右いっぱい、本文 17px / line-height 1.9、記事部分の左右スワイプで前後の日へ、末尾に大きな前日／翌日カード、写真は2列。
- gallery: 2列、絞り込みチップは横スクロール1行ずつ（高さ 44px）。
- ライトボックス: 全画面、左右スワイプで前後・下スワイプで閉じる（追従アニメ）、ピンチズーム可（`touch-action: pan-y pinch-zoom`、拡大中はスワイプ無効）、LIVE ボタンは 52px。
- Live Photo 長押し: `-webkit-touch-callout:none` / `user-select:none` で iOS のコールアウトを抑止。長押し再生後の click は抑止しライトボックスは開かない。
- `prefers-reduced-motion` 対応。写真枚数はデータ依存でハードコードしない。

## 構成
```
モロッコ/
  photos/                 原本（触らない。サイトは直接参照しない）
  site/
    index.html day.html gallery.html
    video/                Live Photo 用の圧縮 mp4（IMG_xxxx.mp4、小文字）
    assets/css/style.css mobile.css（≤768px のスマホ UI）
    assets/js/common.js mobile.js lightbox.js map.js index.js day.js gallery.js
    data/photos.js        window.PHOTOS / window.PLACES（自動生成）
    data/story.js         window.STORY（本文・写真の選定）
    img/thumb/ img/large/ 縮小画像（自動生成。長辺 640px / 1800px・品質80）
    build/build_photos.py 画像の縮小＋photos.js の生成
    build/exclude.json    除外する写真 {id: "dup of id"}。build_photos.py が読んで photos.js・画像から外す
    build/live_ids.txt    採用写真のうち Live Photo の id 一覧（動画変換用）
    build/dupe_cluster.py 重複候補の抽出（dupe_sheets/ に確認用シート）
    build/sheets/         日別コンタクトシート（写真選びに使う）
    build/gen.js ほか     story.js を生成するスクリプトと本文の原稿
```

## 再ビルド
- 写真を追加・差し替えたら `python site/build/build_photos.py` を実行する。既存の縮小画像はスキップされ、EXIF の日時・GPS から日付と場所（最寄りの `PLACES`）を割り当てる。場所を追加したいときは `build/extra_places.json` に書く。
- 本文を直すときは `build/days_*.js` などを編集してから `node site/build/gen.js` を実行すると `data/story.js` が作り直される。`story.js` を直接編集してもよい（`window.STORY=` の後ろは純粋な JSON）。

## データ形式（要点）
- `PHOTOS[]`: `{id, date, time, ts, lat, lng, w, h, live, place}`
- `STORY.days[]`: `{day, date, photoDates[], title{tone}, route, places[], hero, cover, highlights[], text{tone:[段落]}, inline[], captions{id:文}}`
- 文体のキー: `funny` `serious` `travelogue` `sawaki` `hardboiled` `kansai`

## 外部依存
- Leaflet 1.9（unpkg）、Esri のタイル（地図 World_Topo_Map と 衛星写真 World_Imagery。右上のボタンで切り替え）、Google Fonts。地図とフォントの表示にはネット接続が必要。
- OpenStreetMap 公式のタイルは file:// から開くと 403（Access blocked）になるため使わない。

## v3 実験版（`v3/`）
- 公開URL: https://aoki47.github.io/morocco-2026/v3/ （通常版の URL とファイルはそのまま）
- 文体を切り替えると、章立て・写真の選び方・レイアウト・配色がまるごと入れ替わる「編集版」方式。
  - 面白おかしい: 事件簿ランキング（ポップな雑誌風）
  - シリアス: テーマ別ドキュメンタリー
  - 旅行記風: 日付順ガイド（地図・タイムライン・Tips・費用）
  - 沢木耕太郎風: 縦書きエッセイ（写真少なめ・色を落とす）
  - ハードボイルド: モノクロの事件ファイル
  - 関西弁: 漫才チャット
- 写真・動画・photos.js は v2 と共有（`../img` `../video` `../data/photos.js`）。
- データ形式は `v3/SCHEMA.md`、構成は `v3/README.md`。編集版は `v3/data/ed_<key>.js` に1ファイルずつ。
- 文体の保存キーは `moroccoV3Tone`（デフォルトは funny）。
