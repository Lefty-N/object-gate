# Object Gate

実物のプロダクトをブラウザのカメラで認識し、対応するゲームへつなぐ入口です。ゲーム本体とは別のリポジトリ・別URLで管理します。

- 公開ページ： https://lefty-n.github.io/object-gate/
- Lyrical Scape用の入口： https://lefty-n.github.io/object-gate/?gate=lyrical-scape
- 元のゲーム： https://lefty-n.github.io/lyrical-scape-pilot/

プレイヤー画面はカメラ・短い案内・認識後の入口だけです。元写真やカメラ映像をアップロードせず、端末内で背景を切り離して2種類の画像特徴を照合します。公開サイトに管理画面や書き込みAPIはありません。カメラはボタンを押したときだけ起動し、認識後や中断時に停止します。

## 次のプロダクトを登録する

Python 3があるMac/Windowsでこのリポジトリを開きます。追加パッケージは不要です。MacはSTART_MAC.command、WindowsはSTART_WINDOWS.batでも起動できます。

```sh
python3 scripts/build.py
python3 scripts/serve.py
```

ブラウザで http://127.0.0.1:8910/studio/ を開きます。

1. プロダクトID、名前、入口ID、タイトル、ゲームのHTTPS URLを入力。
2. 角度を変えた写真を選び、写真の本体の中央をクリック。
3. 切り出しが正しいときだけ「この切り出しを参照に追加」。正面・左右・背面など6枚程度を目安に、最低3枚。
4. 参照に使っていない写真を「未使用の写真で確認」から試す。ここで試した写真は参照には入りません。別背景・明るさ・距離に加え、似た別プロダクトでも誤認を確認してください。
5. 「登録をローカルに保存」。元写真は保存されません。判定用データと表示設定だけがsite/に保存されます。
6. 「入口をプレビューする」で実カメラも確認。

同じ入口に複数のプロダクトを追加でき、それぞれの遷移先を登録できます。似ていて区別できないときは入口を開きません。同じプロダクトを別のゲームへ使う場合も、入口ごとに遷移先を設定できます。新しい入口のURLは `https://lefty-n.github.io/object-gate/?gate=登録した入口ID` です。

## 公開を更新する

ローカル保存は公開には反映されません。変更を確認してコミット・pushし、GitHubのActions → **Publish Object Gate** → **Run workflow**を実行します。pushだけでは自動公開しません。既存ゲームのリポジトリは更新しません。

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/build.py
python3 scripts/check_release.py
git status
git add site/catalog.json site/products
git commit -m "Register a product and game gate"
git push
```

既存IDを更新する場合は管理画面の確認欄が必要です。変更前の設定・判定データは `.studio-backups/` に保存され、GitHubには入りません。ソースのGit履歴からも設定を戻せます。

## ファイルの役割

| 場所 | 内容 |
|---|---|
| site/ | 公開用の画面・認識処理・登録設定 |
| site/catalog.json | 入口、登録プロダクト、ゲームへのルート |
| site/products/*/references.json | 背景除去後の判定用特徴量 |
| studio/ | ローカル専用の登録画面。公開成果物には入れない |
| scripts/ | ローカル保存、公開ビルド、検査 |
| assets-lock.json | モデルの固定URL・サイズ・SHA256 |
| licenses/ | モデル・ソフトウェアの出典と利用条件 |
| .cache/ | モデルのローカルキャッシュ。Git対象外 |
| dist/ | 検査済みの公開成果物。Git対象外 |

## 制約

対象は標準カメラアプリではなく、このWebページのカメラです。URLを知らない人への認証やゲームのアクセス制限にはなりません。GitHub Pagesでは配布ファイルと遷移先設定が公開されます。

モデルは初回に約170MBを取得します。通信環境・端末により準備や判定に時間がかかります。MacのIABでは試作時に1判定約4〜5秒。3回以上の一致を待つため、その間は本体を中央に静止してください。新しいプロダクトは登録しただけで実用精度が保証されるものではありません。登録写真の数・角度・品質と別環境での評価が必要です。

Mac Chromiumでの検証と、iPhone/Android/Windows実機での検証は区別して記録します。現在の実機検証範囲はQA記録に従います。利用条件はTHIRD_PARTY_NOTICES.mdとlicenses/を参照してください。課金APIやクラウド推論は使用しません。

## iPhone / Safari向けの互換処理

iPhoneではSafariでHTTPSの入口を開き、カメラの使用を許可してください。手元の鍵の全体を中央に映し、入口が表示されるまで静止します。最初の準備にはモデルの取得時間がかかります。

Safari/iOSではOffscreenCanvasのWorker経路に依存せず、同じモデルを画面側の処理で実行します。TensorFlowはCPU、ONNXは単一スレッドWASMです。カメラは映像要素を表示してから再生し、実際の映像サイズが得られてから判定を開始します。Safariの処理中は操作反映に数秒かかる場合があります。

参照の登録とカメラで背景を切り離す範囲を統一し、小さな飾りが別部品として欠けるケースを改善しました。対象以外の背景は照合用の特徴に入れず、既存モデル・特徴量バンク・閾値は変更していません。公開ビルドは依存するJavaScript/Worker/CSSを同じバージョンで参照し、更新前のキャッシュ混在を防ぎます。

今回の確認：Node12件/Python7件、Mac Safariで準備・静止画像・動画フレームの照合、Mac Chromiumで動画照合と3一致後のゲームリンク表示。その後、対象のiPhone 12（ユーザー申告iOS27.2.1）で認識してゲームへ到達したとユーザーから報告がありました。開始動線の修正後のiPhone実機確認は別途必要です。

Lyrical Scapeの遷移先には `?teaser=1&v=entry51` を指定しています。保存済みのプレイヤーもティザーから入り、終了後は自動で楽曲ページへ進みます。「物語の扉を開く」で新規開始または保存済み本編へ戻ります。別のゲームを登録する際は、そのゲームの入口URLを指定してください。
