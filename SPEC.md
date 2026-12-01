# モロッコ旅行記サイト SPEC

2026/10/31〜11/9 のモロッコ旅行の記録。`index.html` をダブルクリックすれば `file://` のまま動く静的サイト。

## ページ
| ファイル | 内容 |
|---|---|
| `index.html` | ヒーロー（`STORY.heroImage`）、プロローグ、全行程地図（GPS から引いたルート＋日別ピン）、10日分のカード、旅の数字、ベストショット（`STORY.bestShots`）、エピローグ |
| `day.html?d=1..10` | その日のヒーロー、ミニ地図、文体別の本文（`inline` 写真を段落の間に挟む）、その日の全写真、前日／翌日へのナビ |
| `gallery.html` | 全680枚。Day・場所・LIVE で絞り込める |

共通機能:
- 文体セレクトは 面白おかしい／シリアス／旅行記風／沢木耕太郎風／ハードボイルド／関西弁 の6種類。選んだものは `localStorage` の `moroccoTone` に保存される。`?tone=kansai` のように URL でも指定できる。
- ライトボックスは ←→ キー、スワイプ、Esc に対応。
- Live Photo は、PC ではホバー、スマホでは長押しか LIVE バッジのタップで `../photos/IMG_xxxx.MP4` を再生する。

## 構成
```
モロッコ/
  photos/                 原本（触らない。MP4 はサイトから直接参照）
  site/
    index.html day.html gallery.html
    assets/css/style.css
    assets/js/common.js lightbox.js map.js index.js day.js gallery.js
    data/photos.js        window.PHOTOS / window.PLACES（自動生成）
    data/story.js         window.STORY（本文・写真の選定）
    img/thumb/ img/large/ 縮小画像（自動生成。長辺 640 / 2000px）
    build/build_photos.py 画像の縮小＋photos.js の生成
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
