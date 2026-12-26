# Cinematic 3D Game

「雪山で灯台を探すゲームを作って」のような一言から、AIと一緒に遊べる3Dゲームを作るためのスキルです。最初に見える景色を決め、短い区間を実装し、実際に動かしながら光・質感・操作感を調整します。

![AFTERFALL 夜の落都の実プレイ画面。劇場前](skills/cinematic-3d-game/references/screens/01_劇場前.jpg)

*同梱の作例「AFTERFALL － 夜の落都」の開発中の実画面。 [ほかの6場面と実装を見る](skills/cinematic-3d-game/references/afterfall.md)*

## Codex にインストールする

PCのファイルを操作できる Codex に、次の2行を貼り付けてください。

```text
$skill-installer で次のスキルをこのPCのユーザー用にインストールして。既に同名のものがあれば上書きせずに教えてください。
https://github.com/hachi-mori/cinematic-3d-game/tree/main/skills/cinematic-3d-game
```

次のメッセージで、例えばこう頼みます。認識されない場合は Codex を再起動してください。

> $cinematic-3d-game 海底都市を泳いで、沈んだ駅の時計を動かすゲームを作って。水面から差す光で道がわかるようにして。

### 端末から導入する場合

Node.js と npm があれば [Skills CLI](https://github.com/vercel-labs/skills) も使えます。上の方法とどちらか一方を選んでください。

```sh
npx skills add hachi-mori/cinematic-3d-game --skill cinematic-3d-game -a codex -g
```

### 手動で導入する場合

[ZIPをダウンロード](https://github.com/hachi-mori/cinematic-3d-game/archive/refs/heads/main.zip)して展開し、内部の `skills/cinematic-3d-game` フォルダを丸ごとユーザーの `.agents/skills/` にコピーします。Windows では `%USERPROFILE%\.agents\skills\cinematic-3d-game\SKILL.md`、macOS・Linux では `~/.agents/skills/cinematic-3d-game/SKILL.md` があれば配置完了です。同名のフォルダがあれば先に内容を確認してください。

## 同梱物と動作環境

- [スキルの指示全文](skills/cinematic-3d-game/SKILL.md)と[画作りの手順](skills/cinematic-3d-game/references/art-direction.md)
- [Three.js の制作キットと確認手順](skills/cinematic-3d-game/references/browser.md)。Node.js 22 以降を推奨。ブラウザは WebGL 2 対応のものを使用します。初期画面の3球は照明テスト用です。
- [AFTERFALL のソース・素材](skills/cinematic-3d-game/assets/afterfall/)と[起動方法](skills/cinematic-3d-game/references/afterfall.md)。撮影や再ベイク用の補助ツールには別途依存関係があり、一部は Windows と Chrome を想定しています。

Three.js の [MIT ライセンス](skills/cinematic-3d-game/assets/afterfall/game/dist/vendor/three-license.txt) と Poly Haven の CC0 素材を含みます。[素材と技術のクレジット](skills/cinematic-3d-game/assets/afterfall/game/dist/credits.txt)をご覧ください。

## ライセンス

**素材もゲームも、改変・再配布・販売できます。** このリポジトリで hachi-mori が権利を持つコード、文章、画像、テクスチャ、デザイン、作例「AFTERFALL」一式を含むすべての制作物に [MIT License](LICENSE) を適用します。素材単体での利用や販売も可能です。個別の許可や利用料は不要です。

対象物の全部または重要な部分を配布・販売する場合は、著作権表示と許諾文を残してください。配布物に [LICENSE](LICENSE) を同梱すれば対応できます。制作キットと AFTERFALL の配布用フォルダには `LICENSE.txt` を収録しています。ゲーム画面での作者名の表示やソースコードの公開は不要です。

第三者の素材にはそれぞれの条件が適用されます。Three.js を含めて配布するときは [Three.js の MIT ライセンス](skills/cinematic-3d-game/assets/afterfall/game/dist/vendor/three-license.txt)も残してください。Poly Haven のスキャン素材は [CC0](https://polyhaven.com/license) です。
