# 文書の目次

必要なものだけ開く。ファイルを足したらここにも1行足す。

| ファイル | 中身 |
|---|---|
| `plan/roadmap.md` | 作る順番（フェーズ） |
| `plan/game.md` | 遊びの中身：ステータス・おせわ・成長・図鑑 |
| `plan/garden.md` | 原っぱと庭づくり（家・かざり・はたけ） |
| `plan/two_players.md` | 2人で育てるしくみ |
| `plan/tech.md` | 技術・フォルダ構成・セーブ |
| `plan/questions.md` | まだ決まっていないこと |
| `plan/polish.md` | P2 前の仕上げ：分析と改善の記録 |
| `plan/render_gl.md` | 描画の WebGL 化：分け方・決まりごと・前後の重さ |
| `content/adding.md` | Claude が中身（食べ物など）を足す手順とネタバレ防止 |

## コード
| 場所 | 中身 |
|---|---|
| `index.html` `style.css` `manifest.webmanifest` | 画面のわく・見た目・iPhone アプリ設定 |
| `src/main.js` | 起動・ループ・タッチとボタンをおせわにつなぐ |
| `src/core/rules.js` | 調整用の数字（減る速さなど）ぜんぶ |
| `src/core/state.js` | 状態の作成・時間経過・おせわ（見た目なし） |
| `src/core/time.js` | 昼夜・空・何日目 |
| `src/core/store.js` | セーブ／読みこみ（localStorage） |
| `src/render/obake_body.js` | おばけちゃんの素体（止め絵・表情は目だけ：normal/happy/sleep/squeeze） |
| `src/render/style.js` | 色・塗り方の道具（solid など） |
| `src/render/scene.js` | 場面の動き・カメラ・タッチ判定・おばけちゃんの見た目の値（描き方は持たない） |
| `src/render/draw2d.js` `pick.js` | 2D の描き手（かるい・予備）／描き手えらび（WebGL か 2D か） |
| `src/gl/*.js` | WebGL の描き手（くわしくは `plan/render_gl.md`） |
| `src/render/view.js` | 遠近法の座標（ワールド ↔ 画面）・カメラ |
| `src/render/sky.js` | 空・雲・星と月・夕方/夜の色 |
| `src/render/behavior.js` | おばけちゃんの気ままな動き・まばたき |
| `src/render/ambient.js` | ちょうちょ・ほたる・流れ星 |
| `src/render/markers.js` | 画面外の目印・位置バー・タップの波紋 |
| `src/render/reactions.js` | おせわの結果 → 反応（動き・表情・ふきだし）の表 |
| `src/render/world.js` | 原っぱ（丘・草・木・花） |
| `src/render/icons.js` | アイコン（絵文字のかわり。ボタン・ふきだし・演出で共通） |
| `src/render/props.js` `effects.js` `bubble.js` | 小物（おにぎり・ボール・おちば）／演出／ふきだし |
| `src/ui/hud.js` `actions.js` | 上のバー／下のボタン |
| `src/ui/icon_el.js` `pointer.js` | 画面部品のアイコン／タッチ（ドラッグとタップ） |
| `src/version.js` | 版番号とタイトルに出るひとこと（main に入れるたび上げる） |
| `src/core/update.js` `sw.js` | アップデート確認・オフライン保存 |
| `src/ui/title.js` `title_bg.js` | タイトル画面／その背景（原っぱ・題字） |
| `src/ui/menu.js` `tips.js` `sound.js` | せってい／はじめてのヒント／効果音（WebAudio で合成） |
| `src/ui/options.js` `perf.js` | 設定の保存（音・えがきかた）／`?perf` の重さ表示 |
| `tests/core.test.js` | しくみのテスト（`npm test`） |
| `tools/make_icons.cjs` | アイコン画像を作る（`node tools/make_icons.cjs`） |
