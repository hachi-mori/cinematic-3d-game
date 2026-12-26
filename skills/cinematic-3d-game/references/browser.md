# ブラウザでの制作と確認

## 新しい作業先に展開する

`<skill>` をこのスキルのルートに、`<project>` を新規または空の専用フォルダに置き換える。Node.js 22以降を目安にする。以下は素材を選ぶ例。素材を使わないなら `--scans` 以降を外す。

```sh
node "<skill>/scripts/start.mjs" "<project>" --scans stone,brick
cd "<project>"
node tools/serve.mjs 4186
```

表示されたループバックURLを開く。ポート競合時は変更する。0ならOSが選ぶ。サーバーは dist のみを返す。通常動作に外部CDN、npmパッケージ、過去作のある作業フォルダは不要。既存プロジェクトなら空の一時ディレクトリに展開して必要な部分を移植する。異なる版のThree.jsを混在させない。

- `dist/index.html` と `dist/src/main.js` は動作確認用の光量テスト。これらを作品に合わせて書き換える。タイトル、開始時の描画、操作、当たり判定、ゲーム進行、必要な設定や音を作る。
- `dist/src/film.js` は Three.js r180 の薄い描画層。ローカルの `vendor/three.module.js` と `RoundedBoxGeometry.js` を使える。ライセンスは `dist/vendor/three-license.txt`、素材の出典は `dist/credits.txt` にある。追加素材の使用条件も記録する。
- `--scans` の選択肢は石質のコンクリート壁 `stone`、赤レンガ `brick`、舗装コンクリート `pavement`、アスファルト `road`。必要なものをカンマ区切りで選ぶ。新しい世界に合う別素材も積極的に作る。

## 描画をつなぐ

```js
import {Film,T} from './film.js';
const film = new Film(document.querySelector('canvas'), {tier:2, fov:62, gain:.81, bloom:.078});
const {scene,camera,r} = film;
// この間に作品固有の空、地形、光源、物体、操作を実装する。
addEventListener('resize', () => film.resize());
let last = performance.now();
r.setAnimationLoop(now => {
  const dt = Math.min(.05, Math.max(0,(now-last)/1000));
  last = now;
  // 入力を反映し、dt に合わせて移動とゲーム進行を更新する。
  film.draw();
});
```

- 1単位を1 mとする。標準深度、左右対称の透視カメラを使う。親子変換を含めてカメラ更新後に描画する。カメラの瞬間移動・リスポーン時は `film.cut()` を呼んで過去フレームを捨てる。画質設定を `film.quality(tier)` につなぐ。tierは0から3の整数。内部解像度の上限は16:9換算で HD、1600×900、フルHD、QHD。最高段階は端末サイズに応じて最大2倍まで描画する。
- `film.hdr` が真なら半精度浮動小数点の画面に線形色で描く。高画質以上では深度から接地の陰影と時間方向のアンチエイリアスを計算する。動く物に残像が出るなら `film.temporal.enabled=false` で比較する。非対応端末では8ビットに切り替わる。露出は `film.fx.uGain.value`、にじみは `film.fx.uFilm.value`。最後に一度だけ色調補正とsRGB化をする。独自シェーダー内の二重補正に注意する。
- `scan` はオプション。例は `import {scan} from './scans.js'`、`const stone=await scan('stone',{repeat:[3,2],normal:.8,roughness:.94})`。UV付き形状で使い、材質を共有する。法線画像の青には粗さがあるため、同梱関数で法線のZを復元する。複製すると描画用の変更が外れ得る。同じ設定なら同じ材質を使う。
- `film.capture(new T.Vector3(0,1.6,0),{exclude:[hero],size:128,intensity:.6})` は静止した周囲を一度撮り、粗さ別の環境反射を作る。視点を遮らない位置を選び、鏡面、水面、動的物体を除く。大きな空間では局所ごとに使い分ける。これだけで多重反射の間接光や視点に追従する鏡像は得られない。
- 主光源の影の範囲をプレイ領域に合わせる。固定の陰影は静的影マップ、頂点色、ライトマップ、空間に並べた光のサンプルなどを選ぶ。主役の色移り、平面反射、光芒、霧は作品の光源と地形に合わせて実装する。詳しい実例は [元作品の資料](afterfall.md) にある。
- 毎フレームの物体生成や全域の再計算を避け、繰り返す部品はインスタンス化する。見えない街区や遠くの小物を省き、鏡像の解像度と影の更新頻度を画質に連動させる。大規模な場面転換では素材とジオメトリを解放し、終了時に `film.dispose()` を呼ぶ。

## 水面・濡れた床・鏡が見せ場のとき

初期展開に `--planar` を加える。既存の同梱キットには `assets/planar.js` を `dist/src/planar.js` として追加できる。平らなメッシュに専用の MeshStandardMaterial を割り当て、次の接続を行う。写真素材の scan とも併用できる。

```js
import {planar} from './planar.js';
const pool = planar(film, floorMesh, {strength:.22, distort:.028, blur:1});
// 毎フレーム、視点移動や物体の更新後に実行する。
pool.render();
film.draw();
```

基準面はメッシュの原点を通る水平面。壁の鏡なら `normal:new T.Vector3(0,0,1)` のように表向きのワールド法線を渡す。高さの補正には平面上のワールド座標 `point` を渡す。カメラが裏側にある場合と画角外は描画を省く。粗さに応じたぼけ、法線に応じた歪み、斜めから見たときの反射増加、画質ごとの解像度調整を含む。

水たまりを部分的に出すなら `mask` に赤チャンネルの濃淡を持つテクスチャを渡す。元のUVに沿って白い部分が反射する。水面を一枚増やすごとに別視点の描画が増えるため、同じ高さの部分は可能なら一つのメッシュにまとめる。不要な物体や他の鏡は `exclude:[別のメッシュ]` に指定する。使用後は `pool.dispose()` でマテリアルを元に戻す。

## 実際に操作して確認する

作品に合う方法で手動操作かブラウザ自動操作を行う。デスクトップの目安はRTX 3050 Laptop 6GB級、最高段階はQHD。実機・対象端末・ユーザーの指定を優先する。開始前に初登場する主役、背後、特殊効果も一度実際に描画し、初回だけ止まる現象を調べる。ボタン操作、移動、視点の大きな変化、ゲームの主要な結果を試す。必要ならタッチ操作、狭い画面、入力フォーカスの復帰も確認する。

同じ軌跡を比較する場合は `scripts/review.mjs` が使える。Playwrightまたはplaywright-coreとChrome等を利用できるツール用フォルダをカレントにし、ローカルの開発サーバーを起動したまま実行する。ツールを配信物に入れない。

```sh
node "<skill>/scripts/review.mjs" http://127.0.0.1:4186/ "<新規の撮影先>" "<plan.json>"
```

plan.jsonを省略すると初期画面を1枚撮る。例のセレクタとキーを作品の仕様に合わせ、変化が起きるまでの時間をミリ秒で指定する。

```json
{
  "width": 1440, "height": 810, "ready": "#start", "canvas": "canvas",
  "steps": [
    {"click":"#start", "wait":500, "shot":"front"},
    {"keys":["w"], "wait":150, "sample":1300, "shot":"near"},
    {"keys":["Space"], "wait":350, "shot":"reverse"},
    {"tap":"e", "wait":280, "shot":"action"}
  ]
}
```

各段階は click、tap、drag（開始x,yと終了x,yの4数値）、keys押下、wait、sample、shot、keys解放の順。必要なものだけ指定する。撮影先は実行ごとに新しくする。実際にPNGを開き、構図、主役と背景、接地、映り込み、欠け、文字の判読性を確認する。向きや時刻を厳密に揃える場合は開発用の固定カメラも併用する。

`review.json` にキャンバス寸法、取得できたGPU名、読込・実行エラー、計測値が入る。rafHz・rafP95Msはブラウザの更新通知、filmDrawsPerSecは同梱レンダラーの描画呼び出し頻度。実際に表示されたフレーム数やGPU処理時間とは異なる。ヘッドレス、ソフトウェア描画、短時間計測の結果を全端末の性能として扱わない。ツールが使えなければ手元のブラウザで操作・撮影し、測れなかった点だけ明示する。
