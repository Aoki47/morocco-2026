# v3「編集版」データ形式

v3 は `site/v3/index.html` 1ページの構成。文体を切り替えると、章立て・写真・レイアウト・テーマがすべて入れ替わる。
v2（`site/` 直下）のファイルは変更しない。写真・動画・メタデータは v2 と共有する:
- `../data/photos.js` → `window.PHOTOS`（559枚。`{id,date,time,ts,lat,lng,w,h,live,place}`）、`window.PLACES`
- `../img/thumb/ID.jpg`（640px）・`../img/large/ID.jpg`（1800px）・`../video/ID.mp4`（live のみ）
- 使える写真 ID は **photos.js に入っているものだけ**（重複除去済み。`build/sheets/` には除外済みの写真も写っているので注意）

## ファイル
- `v3/data/ed_<key>.js` … 1つの編集版を1ファイルに入れる。中身は
  `window.EDITIONS = window.EDITIONS || {}; window.EDITIONS["<key>"] = { ...JSON... };`
- 順番: `funny, serious, travelogue, sawaki, hardboiled, kansai`（デフォルトは funny）

## 編集版オブジェクト
```js
{
  key: "funny", label: "面白おかしい",
  layout: "ranking" | "documentary" | "guide" | "vertical" | "noir" | "chat",
  title: "…", subtitle: "…", hero: "IMG_xxxx",        // 表紙（横長の写真）
  intro: ["段落", …],                                   // 表紙直下のリード（省略可）
  chapters: [
    { id: "c1", kicker: "CASE 01" /*小見出し・英字ラベル*/, title: "…", lead: "…"/*省略可*/,
      hero: "IMG_xxxx" /*章扉の写真・省略可*/, blocks: [ Block, … ] }
  ],
  outro: ["段落", …]                                    // 締め（省略可）
}
```

## Block（`t` で種類を指定）
| t | フィールド | 用途 |
|---|---|---|
| `p` | `text` | 段落 |
| `photo` | `id`, `caption?`, `size?: "full"\|"wide"\|"inline"` | 写真1枚 |
| `photos` | `ids[]`, `caption?`, `layout?: "grid"\|"pair"\|"strip"\|"stack"` | 複数の写真 |
| `quote` | `text`, `by?` | 引用風に大きく出す一文（オリジナルの文） |
| `chat` | `lines: [{who, text?, photo?}]` | チャットの吹き出し。`who` は `me`（右側）／それ以外（左側）。`photo` は画像を貼ったメッセージ |
| `rank` | `n`, `title`, `text`, `ids?[]`, `score?: {label, value}` | ランキングの1項目 |
| `case` | `no`, `title`, `fields: {"日時":…, "場所":…, …}`, `text`, `ids?[]` | 事件ファイル |
| `tip` | `title`, `text` | Tips の囲み |
| `cost` | `items: [{label, value}]` | 費用や数字の小さな表 |
| `stat` | `items: [{label, value, unit}]` | 大きな数字 |
| `map` | `dates?: ["2026-11-03"]`, `places?: [placeKey]`, `caption?` | GPS ルートの地図（dates の写真から作る。省略すると全行程） |
| `timeline` | `items: [{time, text}]` | 時刻つきの流れ |
| `divider` | – | 区切り |

`chat` の `who` の名前と表示: `me`=ワシ、`aibou`=相方（松尾さん）、`police`=警察、`kid`=子ども、`narr`=ナレーション（中央のト書き）。

## 事実のルール
`モロッコ.txt` に書かれた事実（金額 200/150/20/50 DH、ビール30本、4本、5:30出発、ラクダ1.5時間、温泉50℃ など）を崩さない。
起きていない出来事は作らない。会話は、メモにある出来事を会話の形に起こしたものに限る。
