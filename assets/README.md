# ゲームで使用する素材

ゲームから読み込む画像・音声を置く。原作のスクリーンショットは `reference/` に置き、実行時コードから読まない。観察の文章は `docs/reference/` に置く。

## 実行用

| 使用素材 | 元の資料 |
| --- | --- |
| `cockpits/union-sentry-reference.png` | [Union Sentryの提供画像](../docs/reference/vehicles/union-sentry/user-sentry-identification-2026-10-23.png) |
| `cockpits/union-tactical-reference.png` | [Union Tacticalの機内参照](../docs/reference/vehicles/union-tactical/1-3-darken軍-sentry-hawk.png)。適用先はユーザー指定 |
| [cockpits/union-aip.png](cockpits/union-aip.png) | [確認済みのUnion AIP機内写真](reference/union-aip/union-aip.png)。3-2の機内画像と同じ画素で、窓と計器はSVGマスクで抜く |
| [cockpits/union-rocket-tower.png](cockpits/union-rocket-tower.png) | [Unionロケットタワーの機内画像](reference/union-rocket-tower/internal.png)。窓と固定計器をSVGマスクで抜く |
| [cockpits/scorp-rocket-tower.png](cockpits/scorp-rocket-tower.png) | [Scorpロケットタワーの機内画像](reference/scorp-rocket-tower/internal.png)。窓と固定計器をSVGマスクで抜く |
| [cockpits/scorp-meson-tower.png](cockpits/scorp-meson-tower.png) | [Scorpミーゾン・ガードタワーの機内画像](reference/scope-mison-guard-tower/internal.png)。窓と固定計器をSVGマスクで抜く |
| [cockpits/merc-td-hawk.png](cockpits/merc-td-hawk.png) | Merc Tacticalの機内フレーム。窓とHUDを除いて使用。[機内資料](../docs/reference/vehicles/merc-tactical/2-4-merc軍-タクティカルディフェンスhawk内view.png) |
| [cockpits/darken-sentry-hawk.png](cockpits/darken-sentry-hawk.png) | Darken Sentryの機内フレーム。窓と固定表示を除いて使用。[観察記録](../docs/reference/vehicles/darken/README.md) |
| [cockpits/scope-sentry-hawk.png](cockpits/scope-sentry-hawk.png) | Scorp Sentryの機内フレーム。窓と固定表示を除いて使用。[観察記録](../docs/reference/vehicles/scope-sentry/README.md) |
| [cockpits/scope-assault-hawk.png](cockpits/scope-assault-hawk.png) | Scorp Assaultの機内フレーム。窓と固定計器を除いて使用。[提供画像](reference/scope-assault/scope-assault-hawk.png) |
| [cockpits/scorp-td-hawk.png](cockpits/scorp-td-hawk.png) | Scorp Tactical Defense HAWCの機内フレーム。窓と固定計器を除いて使用。[原画像](<map/3-4/sc- 2026-11-11 23.54.41.png>) |
| [cockpits/merc-assault.png](cockpits/merc-assault.png) | ユーザー指定のMerc Assault HAWCの機内。窓と固定計器を除いて使用。[専用コックピット](../docs/gameplay/cockpit-hud.md#merc-assault-hawcの操縦席2026-10-29) |
| [cockpits/union-assault-hawk.png](cockpits/union-assault-hawk.png) | Union Assault HAWCの機内フレーム。窓と固定計器を除いて使用。[原画像](reference/union-assault/union-assault-hawk.png)。[専用コックピット](../docs/gameplay/cockpit-hud.md#union-assault-hawcの操縦席2026-11-25) |
| [cockpits/merc-mison-guard-tower.png](cockpits/merc-mison-guard-tower.png) | ユーザー提供のミーゾン・ガードタワーの機内とMerc AIP。窓・固定計器を除いたフレームに使用。[専用機内表示](../docs/gameplay/cockpit-hud.md#mercミーゾンガードタワーの機内2026-10-29) |
| `cockpits/union-asv-reference.png` | [Union ASVの機内](../docs/reference/vehicles/union-asv/3-3-union-ASV内.png) |
| `cockpits/scorp-reference.png` | [Scorp ASVの機内と基地](../docs/reference/vehicles/scope-asv/3-3-司令部左側-ul-urit基地突入.png) |
| `cockpits/visom-reference.png` | [VISOMの画面枠](../docs/reference/vehicles/scope-asv/3-3-VISOM-view-and-scope-ASV.png) |
| `cockpits/bridge-control-building.png` | 橋制御棟の内側view。提供画像を参照し、窓と計器表示を動的に合成する。 |
| [audio/bgm/mission-1-1-start.mp3](audio/bgm/mission-1-1-start.mp3) | ユーザー指定の1-1開始曲。LAUNCH後に自動再生。[出典と検査値](../docs/audio/bgm-mapping.md#配置済みの1-1開始曲2026-10-24) |
| [audio/bgm/mission-1-1-sentry-combat.mp3](audio/bgm/mission-1-1-sentry-combat.mp3) | Merc Sentry HAWKがプレイヤーを視認すると再生。1-5は出撃時、3-2はシェリダンの遭遇無線のあとにも同じファイルを使う。[出典と検査値](../docs/audio/bgm-mapping.md#配置済みの1-1戦闘曲2026-10-24) |
| [audio/bgm/mission-3-3.mp3](audio/bgm/mission-3-3.mp3) | ユーザーが抽出・再生確認した3-3のBGM。[音源・参照URLの記録](../docs/audio/bgm-mapping.md#配置済みの3-3音源2026-10-24) |
| [audio/bgm/union-march.mp3](audio/bgm/union-march.mp3) | ユーザーが抽出したTrack 02: Union March。3-3で敵Scorp ASV搭乗後に再生。3-1では奪ったScorp ASVの操縦席で広場の両軍が進軍を始めたあとにも同じファイルを使う。[音源の記録](../docs/audio/bgm-mapping.md#配置済みのunion-marchと3-3の再生処理2026-10-24) |
| [audio/bgm/fighting-on-the-tundra.mp3](audio/bgm/fighting-on-the-tundra.mp3) | 投稿動画表記はTrack 12: Fighting on the Tundra。2-6のミーゾンタワー防衛で、出撃直後からファイル全体をループ再生する。[出典と検査値](../docs/audio/bgm-mapping.md#配置済みのmerc最終戦用音源2026-10-29) |
| [audio/bgm/credits.mp3](audio/bgm/credits.mp3) | ユーザー指定の原作クレジット曲。4-2と3-1で再生。[出典・検査値](../docs/audio/bgm-mapping.md#原作クレジット曲と4-2への接続2026-10-30) |
| [audio/bgm/snow-maze-D0jKDtJPqLM.mp3](audio/bgm/snow-maze-D0jKDtJPqLM.mp3) | 指定YouTube動画D0jKDtJPqLMの15 Snow Maze。4-2のUnion部隊全滅後に再生。[出典・検査値](../docs/audio/bgm-mapping.md#4-2のunion部隊全滅後の切り替え2026-10-30) |
| [audio/bgm/merc-region.mp3](audio/bgm/merc-region.mp3) | 2-1の開始時と、4-3で北の橋を渡り切ったあとに再生する。[出典と検査値](../docs/audio/bgm-mapping.md#配置済みのmerc領域曲2026-11-18) |
| [audio/bgm/scorp-region.mp3](audio/bgm/scorp-region.mp3) | ユーザー指定のScorp領域のテーマ。配置済み。任務へは未接続。投稿動画の題は Track 06: Credits で、既存の Credits とは別ファイル。[出典と検査値](../docs/audio/bgm-mapping.md#配置済みのscorp領域曲2026-11-18) |
| [audio/bgm/barren-landscape-ZJb2W-SxDAo.mp3](audio/bgm/barren-landscape-ZJb2W-SxDAo.mp3) | 投稿動画の Track 03: Barren Landscape。4-3の出撃時から再生し、北の橋を渡ると Merc 領域の曲へ切り替える。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の前半2026-11-18) |
| [audio/bgm/infiltrating-darken-territory-j_oylgkm3Fo.mp3](audio/bgm/infiltrating-darken-territory-j_oylgkm3Fo.mp3) | 投稿動画の Track 04: Infiltrating Darken Territory。4-4の出撃時と、4-5でウェイポイント1へ入ったあとに再生する。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の前半2026-11-18) |
| [audio/bgm/sneaking-in-mziZW_QQPJI.mp3](audio/bgm/sneaking-in-mziZW_QQPJI.mp3) | 投稿動画の Track 07: Sneaking In。3-4の出撃時から再生する。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の前半2026-11-18) |
| [audio/bgm/rescuing-kylie-FB664mAqM28.mp3](audio/bgm/rescuing-kylie-FB664mAqM28.mp3) | 投稿動画の Track 09: Rescuing Kylie。4-5の出撃時から再生し、ウェイポイント1で Infiltrating Darken Territory へ切り替える。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の前半2026-11-18) |
| [audio/bgm/sheridan-ckEY6gEo_2A.mp3](audio/bgm/sheridan-ckEY6gEo_2A.mp3) | 投稿動画の Track 11: Sheridan。3-5の出撃時から再生し、イオン砲アナウンスの2秒前に Defeated へ切り替える。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の前半2026-11-18) |
| [audio/bgm/merc-ambush-1JM8Vrm8TX8.mp3](audio/bgm/merc-ambush-1JM8Vrm8TX8.mp3) | 投稿動画の Track 13: Merc Ambush。2-1で最初の敵TD HAWCを検知すると再生する。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の前半2026-11-18) |
| [audio/bgm/undercover-operations-TxUlQ-EEK1o.mp3](audio/bgm/undercover-operations-TxUlQ-EEK1o.mp3) | 投稿動画の Track 14: Undercover Operations。任務へは未接続。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の残り2026-11-18) |
| [audio/bgm/betrayal-uWpTUXuLG_g.mp3](audio/bgm/betrayal-uWpTUXuLG_g.mp3) | 投稿動画の Track 16: Betrayal。1-4の出撃時から再生する。途中の切り替えは未接続。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の残り2026-11-18) |
| [audio/bgm/defeated-4XJIibD6gr8.mp3](audio/bgm/defeated-4XJIibD6gr8.mp3) | 投稿動画の Track 18: Defeated。3-5でイオン砲アナウンスの2秒前から再生する。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の残り2026-11-18) |
| [audio/bgm/crossing-the-war-zone-BROWgPMUPDg.mp3](audio/bgm/crossing-the-war-zone-BROWgPMUPDg.mp3) | 投稿動画の Track 19: Crossing the War Zone。3-2の出撃時から再生し、シェリダンの遭遇無線のあと戦闘曲へ切り替える。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の残り2026-11-18) |
| [audio/bgm/passenger-icXcc3u4Po4.mp3](audio/bgm/passenger-icXcc3u4Po4.mp3) | 投稿動画の Track 20: Passenger。他者が操縦するHAWCまたはScorp ASVへプレイヤーが同乗したときに再生する。[出典と検査値](../docs/audio/bgm-mapping.md#未配置曲の残り2026-11-18) |
| `ui/mission-console.png` | [3-3の開始画面](../docs/reference/observations/mission-3-3/3-3-launch前.png)。開始画面の枠と3-3のプレビューに使用 |
| `ui/mission-4-3-map.png` | [4-3の出撃前画面](https://www.youtube.com/watch?v=dlIy0zh8vVk&t=92s)から切り出した原作Map。4-3の開始画面に使用。青い4点は橋、赤い流路はマグマ |
| `ui/ui-system-end.png` | 任務成功・失敗時に閉じる扉の画面素材。成功時は完了表示後、失敗時は既存の表示時間後にフェードインする |

現在の機内画像は元画像と同じ内容のコピーであり、描画側で窓・計器部分のマスクや切り出しを行う。元資料を更新しただけでは使用素材は変わらない。反映時は対応する素材を更新し、実画面も確認する。

`audio/`は効果音・通信音声などの使用素材。音声の生成元と再生成方法は[音声仕様](../docs/audio/mission-controls-and-audio.md)を参照する。

## 参照用

`reference/` は機体または施設ごとに1ディレクトリ。視点別・勢力別のフォルダは作らない。任務の地図コンソールと、一つの機体に定められない風景は `reference/missions/`。難易度と通信のメニューは `reference/ui/`。このディレクトリは Git の管理外で、ビルドには入らない。

| 参照画像 | 内容 |
| --- | --- |
| [reference/missions/4-2-scope.png](reference/missions/4-2-scope.png) | 4-2 Scorp Defenseの開始画面。地図・防衛とタワー搭乗の項目・Scorpミーゾンタワーの外観。[実装準備](../docs/missions/mission-4-2.md) |
| [reference/scorp-rocket-tower/4-2-開始時-右手にscopeロケットタワー.png](reference/scorp-rocket-tower/4-2-開始時-右手にscopeロケットタワー.png) | 4-2出撃直後の徒歩一人称。右手はScorpロケットタワー。迎撃時に搭乗するScorpミーゾンタワーとは区別。[開始状態の仕様](../docs/missions/mission-4-2.md#出撃直後の視点と迎撃任務ユーザー指定2026-10-30) |
| [reference/scorp-rocket-tower/](reference/scorp-rocket-tower/) | Scorpロケットタワーの正面カードと機内画像。[観察記録](../docs/reference/vehicles/scorp-rocket-tower/README.md) |
| [reference/merc-rocket-tower/](reference/merc-rocket-tower/) | Mercロケットタワーの正面カード。[観察記録](../docs/reference/vehicles/merc-rocket-tower/README.md) |
| [reference/scope-mison-guard-tower/](reference/scope-mison-guard-tower/) | Scorpミーゾン・ガードタワーの正面・側面カードと機内画像。[観察記録](../docs/reference/vehicles/scorp-meson-tower/README.md) |
| [reference/union-rocket-tower/](reference/union-rocket-tower/) | Unionロケットタワーの正面カードと機内画像。[観察記録](../docs/reference/vehicles/union-rocket-tower/README.md) |
| [reference/union-mison-guard-tower/](reference/union-mison-guard-tower/) | Unionミーゾン・ガードタワーの正面カード。[観察記録](../docs/reference/vehicles/union-meson-tower/README.md) |
| [reference/merc-meson-tower/merc-mison.png](reference/merc-meson-tower/merc-mison.png) | Mercミーゾン・ガードタワーの外観基準。濃紺の先広がりの頭部、灰色の台座、赤い塗装片。[専用外観](../docs/reference/vehicles/merc-meson-tower/README.md#merc-misonpngに基づく専用外観2026-10-30) |
| [reference/merc-assault/merc-assult-hawk-yoko.png](reference/merc-assault/merc-assult-hawk-yoko.png) | ユーザー提供のMerc Assault横向き画像。[4本脚と配色の参照](../docs/reference/vehicles/merc-assault/README.md)。ゲーム画面の背景には使用しない |
| [reference/darken-tactical/darken-td-front-hawk.png](reference/darken-tactical/darken-td-front-hawk.png) | Darken Tactical Defense HAWCの前面形状と性能・武装。[観察記録](../docs/reference/vehicles/darken/README.md#tactical-defense-hawcstalker) |
| [reference/darken-rocket-tower/](reference/darken-rocket-tower/) | Darkenロケットタワーの正面カード。[観察記録](../docs/reference/vehicles/darken-rocket-tower/README.md) |
| [reference/merc-meson-tower/2-6-merc-mison-guard-tower3.png](reference/merc-meson-tower/2-6-merc-mison-guard-tower3.png) | 徒歩視点から見たMercミーゾンタワーの外観と周辺配置の追加資料。塔の機内画像とは区別。[外観の観察記録](../docs/reference/vehicles/merc-meson-tower/README.md#徒歩視点からの外観追加資料2026-10-30) |
| [reference/merc-meson-tower/merc-mison-guard-tower4.png](reference/merc-meson-tower/merc-mison-guard-tower4.png) | Mercミーゾンタワーの機内。緑の斜め四方向照準・中央十字・目盛り・充填表示の参照。[HUD](../docs/gameplay/cockpit-hud.md#ミーゾンタワーの緑色照準追加画像42026-10-30) |
