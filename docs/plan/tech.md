# 技術とフォルダ構成

## 方針
- 素の HTML + JS（ES modules）。描画は WebGL2（きれい）、使えないときと「かるい」設定は canvas 2D。ビルドなし・ライブラリなし。
- 絵そのものはどちらも canvas 2D の道具で描く（WebGL は描いた絵を使い回して動かす）。
- iPhone の Safari で「ホーム画面に追加」して全画面アプリとして遊ぶ。縦向き。PC でも動く。
- 1ファイル 200 行まで。役目ごとに分ける。

## フォルダ（予定）
```
index.html            画面のわく
style.css
src/
  main.js             起動・ループ
  core/               しくみ（見た目を持たない）
    state.js          状態の計算（まとめ＋ログ → 今の状態）
    rules.js          調整用の数字をまとめた所
    time.js           時間経過・昼夜
    store.js          セーブ／読みこみ（localStorage。あとで同期版を差しかえ）
    registry.js       content の登録・取り出し
  render/             描くもの
    obake_body.js     素体（いまは止め絵。P4 で部位ごとに分ける）
    style.js          塗り方の道具（solid など。素体から取り出して共有）
    world.js          原っぱ
    icons.js          アイコン（絵文字は使わない）
  ui/                 ボタン・メニュー・図鑑・おみせ画面
content/              中身（ネタバレ注意。ユーザーは見ない）
  manifest.js         読みこむファイルの一覧
  food/f001.js ...    1つ1ファイル。ファイル名は通し番号
docs/                 計画と手順
```

## セーブ
- localStorage に「まとめ（スナップショット）」と「ログ」を保存。
- ログが長くなったら古い分をまとめに畳む。
- セーブデータにバージョン番号を入れ、形が変わったら変換する。

## iPhone ホーム画面アプリ
- `apple-mobile-web-app-capable` などの meta、`apple-touch-icon.png`（180px）、`manifest.webmanifest`
- 画面のふち（ノッチ・下のバー）は `env(safe-area-inset-*)` でよける
- 拡大・選択・長押しメニューを止める。閉じる直前（`visibilitychange`）にセーブ
- ホーム画面から開いたアプリは、Safari の「7日使わないと消える」保存の対象外

## 公開とアップデート
- main ブランチを GitHub Pages で公開：https://saikinobot72.github.io/obakechan2/
- `sw.js` が一度読んだ版を保存して使いつづける（オフラインでも遊べる）。
- タイトル画面で `src/version.js` を取りにいき、版がちがえば「アップデート」ボタン → 保存を消して読みなおす。
- 30分以上閉じていたら、もどったときにタイトルから始まる（アップデート確認のため）。

## content の形（P2 でくわしく決める）
```js
// content/food/f001.js
export default {
  id: 'f001', type: 'food', name: '…', desc: '…',
  rarity: 1,              // 1 ふつう 〜 5 とてもめずらしい
  price: 10,
  effect: { おなか: 20 }, // ステータスへの効果
  draw(g) { /* 大きさ 1 で 16×16 くらいに描く。style.js の道具を使う */ },
};
```
