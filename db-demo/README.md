# Kebbi Care 4.0 管理アプリ

公開URL: https://c7313y-rgb.github.io/kebbi-care/db-demo/

新しい画面、管理統計、8場面のKebbi音声、PDFプレビュー・印刷を公開しています。公開ページは架空データをメモリ上に表示するデモです。実マスタ・管理キー・施設記録は含めず、公開デモで実データの取込や保存は行いません。

施設の共有記録を扱う本番アプリは、generousadmin@gmail.com のGoogle Apps Scriptへ設置します。公開ページの「本番へ」から発行済みURLを登録できます。Gmail・Driveの実接続には、所有者のGoogle認証が必要です。

- [環境設定ガイド](setup.html)
- [図解操作マニュアル](docs/manual.html)
- [PDFマニュアル](docs/Kebbi_Generous_操作マニュアル.pdf)
- [本番設置仕様](production/README.md)
- [本番設置用ZIP](production/Kebbi_Care_4_設置用.zip)
- [開発者向けソースZIP](production/Kebbi_Care_4_開発者ソース.zip)

## 機能

CSVアップロード・マスタID照合・8区分の日本語表示・期間/利用者/施設での絞込・再生履歴・健康チェック（利用者別の状況・回答一覧・設問マスタ・職員の確認登録）・受取時間中央値・未受取経過日数・健康チェック実施記録率・PDF/CSV出力。本番ではKebbi API、Gmail添付、Drive直接取込を同じ非公開DBに反映します。更新前と毎日のバックアップを保持します。

Kebbi音声はMP3で配信します。Windows Edge/Chrome、iPhone/iPad Safari、Android Chromeを対象とし、クリック・タップで開始します。Mac専用ソフトは不要です。元音声見本から生成した再現音声で、端末読み上げ音声は使いません。

2026-11-12の更新内容は [本番設置仕様](production/README.md) の末尾を参照してください。本番への反映には、Apps Scriptのファイル差し替えと再デプロイが必要です。

## 健康チェック（2026-12-11 追加）

サイドメニュー「健康チェック」で、Kebbi CareSupport DB から書き出したCSVの回答を利用者ごとに確認・管理します。

- 取込：`health_check_answer_list`（1行＝1回の健康チェック、4問の質問番号・回答原文・AI要約）と `health_check_question_list`（設問文）。`handoff`・`notice_list` の書き出しCSVもそのまま取り込めます。職員IDの列がない健康チェック回答は「本人回答」として登録します。
- PIN・パスワードを含む `health_check_user_list`・`id_list`、`site_master`・`japanese_mode` は読み飛ばし、保存しません。
- 拠点コードが施設マスタにない場合は、拠点名で照合し、それでも一致しなければ取込先の施設として登録し、照合結果に注意を表示します。利用者IDは推測しません。
- 利用者ごとの状況：期間内の実施有無、最終実施からの経過日数（7日以上で「要フォロー」）、直近の回答要約、同じ期間の直近の申し送り（8区分）を1行に統合。利用者を開くと、健康チェックと申し送りを時系列でまとめて表示します。
- 回答一覧：設問ごとに回答原文とAI要約を並べ、設問・未確認で絞込、CSV保存。
- 確認登録：健康チェックを開き、確認した職員とメモを登録（管理キーのみ）。再取込しても確認は保持されます。
- 後から出力されたCSVで空欄だったAI要約が埋まった場合は追記します。既存の回答と内容が異なる場合は自動上書きせず、照合エラーにします。
- 状態の判定・診断・AIによる補完は行いません。表示するのはCSVの内容と、件数・日付の集計だけです。

## 開発

`db-demo/source/` が共有画面の原本です。`node tools/build-care-pages.mjs` で公開デモを作り、`node tools/build-production.mjs` でGoogle設置用8ファイルを生成します。旧API用 `gas-code.js` / `mail-import.js` は互換性のため維持し、新しい共有処理を本番ビルドで組み込みます。

管理キーはGitHubに含めません。本番設置時にGoogle側で発行し、管理者が非公開で保管します。デモページに管理キーは不要です。

検証: 健康チェック13テスト（`tests/care-health.test.mjs`・`tests/care-server-health.test.mjs`、2026-12-11）、共通処理46テスト（2026-11-12にCSV取込・重複判定・8区分の回帰テスト10件を追加。`node --test tests/care-field-csv.test.mjs`）、Chromium/WebKitの外部MP3・埋込MP3計64回の音声再生。Google本番認証とWindows/iOS/Android実機の受入確認は設置後に実施します。テスト用Firefoxは起動不具合により未検証です。

職員向けアプリ（リポジトリ直下）は今回の更新対象に含めません。
