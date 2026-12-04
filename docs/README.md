# G-Nome 制作資料

[プロジェクト概要](../README.md)／[実装計画](technical/implementation-plan.md)／[最初の再現対象：製品版1-1](missions/mission-1-1.md)

## 資料の分類

| ディレクトリ | 保存する内容 |
| --- | --- |
| [missions/](missions/) | ミッションごとの目標、配置、進行、実装範囲 |
| [story/](story/) | 登場人物、本編・会話への出演、ミッションとの対応 |
| [gameplay/](gameplay/) | 歩兵、武器、カメラ、難易度などのゲーム仕様 |
| [audio/](audio/) | BGM・SE・音声案内と、音に関係する操作の仕様 |
| [technical/](technical/) | 実装計画、Windows・macOSへの対応、入力設計 |
| [reference/](reference/) | 原作調査、出典、マニュアル、原作の動作環境 |

仕様の状態、原作での確認状況、ユーザー指定は各文書を参照する。

## ミッション

- [原作キャンペーンの全ミッション調査](missions/campaign-catalog.md)：本編22任務・訓練3種の名称、目的・進行の概要、攻略動画24本と未確認事項
- [製品版1-1](missions/mission-1-1.md)：最初の再現対象。Union Sentry対Merc軍、開始から終了までの流れ
- [1-2 Drawbridge／渡河](missions/mission-1-2.md)：出撃前とBの目標案内のセリフのみ。任務定義は未実装
- [2-1 輸送船との合流](missions/mission-2-1.md)：提供地図から起こした仮フィールド、キリーの別機搭乗、敵機・歩兵・武器庫・合流の進行とBGM切り替え
- [2-3 Canyon Maze／峡谷の迷宮](missions/mission-2-3.md)：北側開始、南西Waypoint 1、徒歩のThaneとの合流を含む雪原任務。地形・敵配置の仮値を記録
- [2-4 Merc編の雪原](missions/mission-2-4.md)：Merc Tactical Defense搭乗開始、雪原・雪山・右側の岩壁と機内表示、キリーへの個別指示。敵配置・クリア条件は未確認
- [2-6 Battle of Clouds](missions/mission-2-6.md)：2基のミーゾンタワーで四方のMerc AIPを迎撃し、要塞から出たターンを回収。敵数・必要撃破数・配置は仮設定
- [3-1 Scorp Crossing](missions/mission-3-1.md)：黒い地と淡い帯のフィールドを仮の5m/画素で配置。開始は第1ウェイポイントの真東。キリーとターンは仮の位置で徒歩同行。開始BGMはCredits。真西の偵察ASVと岩、中央の無人ロケットタワー、広場の両側のHAWC、南東の司令部と電力プラントとミーゾンタワーは仮の位置。偵察ASVを奪うとキリーとターンが同乗し、その時点で仮のIFF `0701` になりキリーが完了を告げる。広場は近づくと交戦する。南東の到達地点は仮
- [3-3 ウル・ウリット侵攻](missions/mission-3-3.md)：VISOM手動誘導・敵ASV誘引・基地と地雷原・仲間のScorp機搭乗を実装。仲間3人全員の搭乗でクリア。EGGERによる奪取は未実装
- [3-4 Ur-Alr](missions/mission-3-4.md)：原作画像から川、通行できない斜面・高台、橋とウェイポイントを写した地図試作。任務進行は未接続

- [4-2 Scorp防衛戦](missions/mission-4-2.md)：徒歩開始、キリー・ターンとScorp守備隊による防衛、Union AIP2機の対プラント攻撃、草原と夕焼け、原作クレジット曲を試作実装
- [4-5 Sheridan's Lair](missions/mission-4-5.md)：東側の通路から西へ進み、徒歩の武器4 LaserSiteで第2ウェイポイントの研究所を破壊すると、キリーが生きていればキリーを殺さずに完了する。搭乗レーザーを10秒当てるとキリーが機体ごと破壊されて完了する。それより前にキリーが死ぬと失敗。キリー・ターン・ウィルキンスは通信で従う

## ゲーム仕様

- [歩兵状態](gameplay/infantry.md)：徒歩、姿勢、携行武器、搭乗・降機、施設、死亡
- [設定画面・難易度](gameplay/settings.md)：Easy・Medium・Hard、初期値Easy、パラメータと設定保存
- [カメラとコックピット](gameplay/cameras-and-cockpits.md)：機体別の機内表示、外部斜め・真後ろビュー
- [コックピット内の表示](gameplay/cockpit-hud.md)：武器・照準・Holo・レーダー・指令速度と実速度、機体別画面の確認範囲
- [任務地図とウェイポイント](gameplay/mission-map-and-waypoints.md)：Bの任務表示、Sの選択、現在位置、目標と到達、原作地図との対応
- [IFF・通信・仲間への命令](gameplay/iff-and-communications.md)：識別と敵行動・レーダー、Fキーの宛先・命令選択、任務進行
- [敵の行動と追加調査](gameplay/enemy-behavior.md)：1-1の敵AI、攻略資料の観察、未確定の索敵・移動・射撃・難易度差
- [機体・上半身・砲塔の旋回](gameplay/vehicle-articulation.md)：360度回転・角度制限・固定、車体・武器・視点の分離
- [HAWCの機種別仕様](gameplay/hawc-spec.md)：Scorp Tactical Defense、Scorp Sentry、Union Sentryの上半身固定指定と設定値
- [武器の分類とミサイルカメラ](gameplay/weapons-and-missile-camera.md)：武器の表示・誘導、VISOM専用ビュー

## 登場人物

- [人物と登場時期](story/characters.md)：ガンツ、キリー、ターン博士、シェリダン、ウィルキンス。本編登場と音声出演を区別

## 音・音声

- [中断確認と音の制作](audio/mission-controls-and-audio.md)：女性声2種類、機体・施設名の案内、損傷警告、中断、自作SE、BGM、後日の英語対応
- [原作動画からのSE採集手順](audio/original-se-extraction.md)：音の特定、切り出し、試聴、ゲームへの再利用と記録
- [BGMと場面の対応表](audio/bgm-mapping.md)：Merc・Scorp領域・3-3・1-1開始曲と戦闘開始曲、Merc最終戦用Fighting on the Tundra（再生未接続）の参照URL・検査値、MP3抽出手順、複数曲と切り替え条件

## 技術設計

- [ミッションの追加と共通仕様](technical/mission-definitions.md)：任務定義、機体・武器の再利用、任務限定の例外、再挑戦
- [密集した障害物と更新コスト](technical/simulation-cost.md)：経路探索を1ティックに収める制約。動かない砲塔は探索せず照準と射撃を続ける
- [Mission・Vehicle・Facilityの拡張手順](technical/content-extension.md)：追加時の変更箇所、共通／固有データ、型・挙動検証
- [小さな作業のエージェント引き継ぎ](technical/agent-handoff.md)：別エージェントへ渡す条件、JSON依頼例、受け取り時の確認
- [原作画像からの機体外観再現](technical/model-reconstruction.md)：画像の方向と姿勢、部位の接続、輪郭から細部への照合手順
- [原作画像からの施設モデル再現](technical/facility-model-reconstruction.md)：施設の輪郭、現行モデルとの比較、描画と当たり判定の照合手順。今回の5施設の制作順も記録
- [Codex向け追記ルール](technical/codex-rules.md)：機体・ミッション追加と既存マップ拡張の手順・プロンプトテンプレート
- [1-1試作版の起動と実装範囲](technical/playable-1-1.md)：起動・操作、仮設定、実装箇所、検証結果

- [実装計画](technical/implementation-plan.md)：採用技術、ゲーム基盤、段階と完了条件
- [判断モデルの利用検討](technical/decision-models-for-ai.md)：Clef・Jevによる敵味方AIの比較実験、実行方式、採用基準
- [Windows・macOSの操作](technical/keybindings.md)：原作キーと共通プリセット案、キー変更、全速出力の女性音声
- [ビルド・配布・プレイ環境](technical/build-and-distribution.md)：開発サーバー、配布用ビルド、静的配信、PCブラウザ
- [assets ディレクトリ整理計画](technical/assets-directory-plan.md)：原作画像は機体・施設ごとの `assets/reference/` にある。ゲームが読む画像は `assets/cockpits/` と `assets/ui/`

## 参考資料

- [機体画像の保存先](reference/vehicles/README.md)：機種別の画像、共通マニュアル、任務画面の分類

- [Union Sentryのデザイン資料](reference/vehicles/union-sentry/README.md)：原作マニュアル、提供画像によるUnion・Merc Sentryの識別、試作モデルへの反映
- [Merc Tactical Defense HAWCのデザイン資料](reference/vehicles/merc-tactical/README.md)：正面・左下の機体識別、白・水色・グレー・黒の配色、モデルとホログラムへの反映
- [Union ASV・Scorp ASV](reference/vehicles/scope-asv/README.md)：マニュアルの諸元、Scorp ASVの傾斜装甲・履帯・配色、Union・Scorpの操縦席とScorpの4枠残弾

- [製品版1-1の映像観察](reference/observations/mission-1-1/observations.md)：YouTubeの時刻、提供画像、敵の反応、未確認事項
- [3-3の調査・観察記録](reference/observations/mission-3-3/observations.md)：出典の確認範囲と、原作映像で確認する項目
- [3-4の地図と通行範囲](reference/observations/mission-3-4/observations.md)：黒地の平地、黄緑の斜面、深緑の高台についてのユーザー説明
- [機体性能・武器仕様の調査](reference/vehicles-and-weapons.md)：原作資料に掲載された値と未確認事項
- [参考資料とmacOSでの原作プレイ](reference/sources-and-macos.md)：参考ブログ、PDFの取得元、原作の動作環境
- [英語マニュアルPDF](reference/manuals/G-Nome_Manual_Win_EN.pdf)

新しい資料は内容に合うディレクトリへ置き、この目次へ追加する。原作の出典情報は`reference/`、実装する挙動は`gameplay/`などの仕様へ分け、調査結果を確認済みの実装と混同しない。
