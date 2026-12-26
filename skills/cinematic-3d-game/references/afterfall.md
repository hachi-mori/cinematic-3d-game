# AFTERFALL － 夜の落都の参照先

内蔵のコードと画像は独立している。ローカル参照にZIPや公開URLは不要。作品の大規模な変更はユーザーの最新の資料と現行ソースを優先する。

## 場面から実装を探す

[制作時の目標画像](target/concept.png) は生成したコンセプト画。下表の画像はブラウザで撮影した開発中の実画面。作品全体を読み込まず、必要なカットと `assets/afterfall/game/dist/src/` 内の対応するファイルを選ぶ。

| 実画面 | 注目する点 | モジュール |
|---|---|---|
| [劇場前](screens/01_劇場前.jpg) | 手前の目盛り、奥への抜け、暖色と寒色 | avenue.js、blockplan.js、finish.js |
| [横断歩道](screens/02_濡れた横断歩道.jpg) | 反射の歪み、濡れた粒と水たまり | rain.js、renderer.js |
| [見上げ](screens/03_見上げ.jpg) | 大きさ、発光、周囲の壁と窓への照り返し | crystal.js、surfaces.js、illumination.js |
| [タクシー](screens/04_タクシー.jpg) | ボディの曲面、縁、ガラス、細部の密度 | cars.js、signs.js、street.js |
| [背後の怪物](screens/05_背後の怪物.jpg) | 透け感、揺れる立体、距離と追跡 | gel.js、walk.js |
| [時計橋](screens/06_時計橋.jpg) | アーチの反復、渡り廊下の奥行き | passage.js、air.js |
| [着地](screens/07_着地.jpg) | 予兆、衝撃、音、波紋と余韻 | director.js、impact.js、sound.js |

[目標画の依頼例](prompts/look.txt) や [店舗の素材例](prompts/shops.txt) も利用できる。`prompts/` には空、広告、ポスター、窓、装飾、結晶の例もある。素材を作るなら用途、向き、余白、タイリング、照明を焼き込む範囲を指定する。世界観に合う新しい意匠にする。

## 新しい世界に応用する箇所

- **反射** は `renderer.js` の mirrorCamera と `rain.js` の reflection を合わせて読む。水面を基準にカメラを反転し、反射用の画面から水面自身を除外する。投影座標を求め、凹凸・視線角・粗さで歪みとぼけを変える。別の地形では反射面の高さや平面下のクリップを合わせる。
- **間接光** は `game/tools/export.mjs` で同じ静的ジオメトリと発光源を抽出し、`bake.cpp` で遮蔽、直射、方向、間接光、地面の陰影を計算する。`dist/src/illumination.js` の probe は高さの違う層を補間する。元の格子は176×240×12で高さ方向は不等間隔。新作では範囲、空の色、遮蔽、材質と固定光を新作に合わせて再設計する。
- **局所反射** は `tools/probes.mjs` で動く物を除いて複数地点から環境を収録し、`surfaces.js` で位置補正しながら周囲の反射を合成する。固定配置を変えたら `ground.jpg`、`direct.jpg`、`dir.jpg`、`indirect.jpg`、`probes.webp` も見直す。
- **動く発光体** は `director.js` から光る面の情報を送り、`illumination.js` で近くの物に距離や向きに応じて加算する。霧は `air.js`、輪郭の安定化は `temporal.js`、最終的な光のにじみと色は `finish.js`。既定の新作キットに含むのはこのうち後処理部分。地形と光源に依存する処理は別途組み立てる。
- **負荷と操作** は `renderer.js` の resize、初期化終盤の事前描画、cull、`occluders.js`、`main.js`、`walk.js` を見る。背後にいる主役を最初の振り返りまで描かないと初回だけ止まることがある。

## 元のゲームを続ける場合

最新プロジェクトが無い場合の作業用コピーを作る。

```sh
node "<skill>/scripts/start.mjs" "<空の作業先>" --afterfall
cd "<空の作業先>/game"
node tools/serve.mjs 4186
```

`http://127.0.0.1:4186/` を開く。WASD、Shift、マウス、Spaceで後方確認、Escで一時停止、Pで撮影。通常プレイは再ベイク不要。配信対象は `game/dist` のみ。管理設定・履歴は含まない。

- 同じカメラで比較する場合は `qa-tools` から `node look.mjs intro wet up taxi monster` を実行する。Chrome、playwright-core、sharpを使う。保存先は作業用コピー内の `qa`。計測は `gameperf.mjs`、長めの移動は `loop.mjs` も参照できる。
- 元作品の街や固定光を変更した場合だけ、作業用コピーの `game` で `node tools/export.mjs` を実行する。C++17・OpenMP対応で `tools/bake.cpp` をビルドし、隣の `bake` にある tri.bin を確認して、そこをカレントに実行する。引数 `2 7` は高品質・7スレッド。試作には `0 7` を使える。`game` に戻って `node tools/packLights.mjs`、次に上記サーバーを起動して `node tools/probes.mjs` を実行する。後者の補助ツールはWindowsとChromeを想定している。変更前のデータを残し、更新後に同じ地点で光や反射のずれを確認する。
