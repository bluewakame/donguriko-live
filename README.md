# YouTube Gemma Local TTS Live Bot

わんコメ（YouTube）とTikTok LIVEからコメントを受け取り、ローカルのOllama/Gemmaで返答を作り、読み上げて、OBSへどんぐりこのLive2Dモデルを表示する配信ボットです。読み上げ音声の音量に合わせて口が動きます。YouTube Data APIは使わない構成です。

既定の音声エンジンは [chibi-tts](https://github.com/simulacra-inc/chibi-tts)（npm パッケージ `chibi-runtime`）です。CPU と WebAssembly だけで日本語を読み上げ、GPU も API キーもいりません。これまでの Irodori-TTS も設定で選べます。

## 必要なもの

- Node.js 22以上（既定の chibi-tts を使う場合。Irodori-TTS だけなら Node.js 20以上でも動きます）
- OBS Studio
- Ollama
- Gemma系モデル
- わんコメ（YouTubeのコメント取得用）
- Irodori-TTS を使う場合のみ：`%USERPROFILE%\Irodori-TTS` に配置し、`.venv` を作成済みであること

## 初回設定

1. `config.example.json` を `config.json` にコピーします。
2. このフォルダで `npm install` を実行します（`chibi-runtime` と TikTok 用パッケージが入ります）。起動スクリプトも、足りなければ自動で入れます。
3. OllamaでGemmaモデルを用意します。

```powershell
ollama pull gemma4:e2b
```

4. 音声エンジンを確認します。既定は `tts.engine` が `chibi`、声は `mio` です。初回の読み上げ時（または起動時の準備）に、Hugging Face からモデル約10MBをダウンロードし、`runtime/chibi-models/` に保存します。2回目以降は再ダウンロードしません。
5. Irodori-TTS を使う場合は、`config.json` の `tts.engine` を `irodori-gradio` にして用意します。`start-live.bat` を使う場合は自動で起動します（`http://127.0.0.1:7861`）。声を固定したい場合は `config.json` の `tts.gradio.refWav` に参照音声のパスを指定します。GPUを使う場合は `modelDevice` / `codecDevice` を `cuda` にしてください。
6. わんコメを起動し、WebSocket/API機能を有効にします。
7. Live2Dモデルは `public/live2d/Donguriko/` に配置済みです（差し替える場合は下の「Live2Dモデル」を参照）。

## 音声エンジンの切り替え

`config.json` の `tts.engine` で切り替えます。既存の `config.json` に `irodori-gradio` が書いてある場合は、これまでどおり Irodori-TTS を使います。chibi-tts にするときは `chibi` に書き換えてください。

```json
"tts": {
  "engine": "chibi",
  "chibi": {
    "voice": "mio",
    "speed": 1
  }
}
```

| 設定 | 値 | 内容 |
| --- | --- | --- |
| `tts.engine` | `chibi`（既定） | chibi-tts。`chibi-tts` とも書けます |
| `tts.engine` | `irodori-gradio` | これまでの Irodori-TTS（Gradio） |
| `tts.engine` | `irodori` | Irodori の HTTP API（`/v1/audio/speech`） |
| `tts.chibi.voice` | `mio`（既定）または `yamato` | chibi-tts の話者 |
| `tts.chibi.speed` | `1`（0.5〜2.0） | 話す速さ |

環境変数でも切り替えられます。起動スクリプトより優先されます。

| 環境変数 | 例 | 内容 |
| --- | --- | --- |
| `TTS_ENGINE` | `chibi` / `irodori-gradio` | 音声エンジン |
| `CHIBI_VOICE` | `mio` / `yamato` | chibi-tts の話者 |

Irodori-TTS に戻す例:

```json
"tts": {
  "engine": "irodori-gradio"
}
```

`config.example.json` には Irodori 用の `tts.gradio` 設定も残してあるので、エンジン名を戻すだけで以前の構成に戻せます。声の設定（エンジンや `mio` / `yamato`）を変えると、即答用の音声キャッシュは自動で作り直します。

読み上げ結果は 24kHz・16bit・モノラルの WAV で、これまでの再生・キュー・口パク処理にそのまま渡します。音声だけ確かめる場合は次を実行します（Ollama は不要です）。

```powershell
npm run test:tts
```

## 起動

Windowsでは次のファイルをダブルクリックすると、Ollama/音声エンジン/わんコメの確認（起動していなければ起動）と配信ボット起動をまとめて行います。chibi-tts のときは Irodori-TTS を起動しません。

```text
start-live.bat
```

テストだけ実行する場合:

```text
start-test.bat
```

手動で起動する場合:

```powershell
node src/app.js
```

## Macで動かす

Apple Silicon の Mac でも動きます（M1・メモリ16GBで確認）。既定の chibi-tts は CPU だけで動くので、Mac でもコメントから声が出るまでが短くなります。Irodori-TTS を選んだ場合は、Mac の GPU では fp32 しか使えないため、コメントから声が出るまで1分以上かかることがあります。

### 用意するもの

1. **Node.js 22以上**（chibi-tts を使う場合。Irodori-TTS だけなら 20以上）
2. **Ollama**：[ollama.com/download](https://ollama.com/download) から入れます。モデルは起動スクリプトが `config.json` の `ollama.model` を見て、なければダウンロードします。メモリ16GBなら `gemma4:e2b` がおすすめです。
3. **音声エンジン**：既定の chibi-tts は `npm install` だけで足ります。初回にモデル約10MBを取ります。Irodori-TTS を使う場合だけ、ホームフォルダに v3 を置きます（ボットは v3 の VoiceDesign モデルを使います）。

   ```bash
   cd ~
   git clone --branch v3 --depth 1 https://github.com/Aratako/Irodori-TTS.git
   cd Irodori-TTS
   uv sync --extra cpu
   ```

   `--extra cpu` でも Mac では GPU（mps）が使える PyTorch が入ります。初回の起動時に音声モデルをダウンロードします。
4. **わんコメ**（YouTube のコメントを拾う場合）：Mac版を `/Applications` に入れます。TikTok だけなら不要です。

### 起動

Finder で次のファイルをダブルクリックします。ターミナルが開いて、Windowsの `.bat` と同じ順番で確認・起動します。

| ファイル | 内容 |
| --- | --- |
| `start-live.command` | Ollama・音声エンジン・わんコメを確認して配信ボットを起動 |
| `start-tiktok.command` | TikTok LIVE のコメントだけで起動（わんコメなし） |
| `start-test.command` | 配信につながずに動作確認だけ |

- OBS の URL はターミナルに出ます（`OBS URL:` の行。普段は 8790）。
- Ollama は裏で動き続けます。Irodori-TTS を使う場合はそれも裏で動きます。ログは `runtime/logs/` にあります。
- 声を OBS に乗せるには、`config.json` の `audio.playInBrowser` を `true` にして、ブラウザソースの「音声をOBSで制御する」を有効にしてください。`false` のままだと、声は Mac のスピーカーから直接鳴ります（`afplay`）。

### 設定

`config.json` は Windows と同じものが使えます。Irodori-TTS を使うときだけ、起動スクリプトが次の2つを環境変数でボットに渡すので、書き換えは不要です。

| 環境変数 | 既定値 | 内容 |
| --- | --- | --- |
| `IRODORI_DIR` | `~/Irodori-TTS` | irodori-TTS の場所。`tts.gradio.appRoot` が空のときに使う |
| `IRODORI_DEVICE` | `mps` | irodori-TTS のデバイス。`mps` のときは精度も `fp32` にする。CPUで動かすなら `cpu` |
| `TTS_ENGINE` | （config の値） | `chibi` または `irodori-gradio` |
| `CHIBI_VOICE` | （config の値） | `mio` または `yamato` |

Irodori-TTS で声が遅すぎるときは、`tts.gradio.numSteps` を `40` から `20` くらいに下げると速くなります（音質は少し落ちます）。

## OBS URL

`start-live.bat` は 8790〜8899 の中から空いているポートを探して起動し、実際のURLを画面に表示します（`OBS URL:` / `OBS vertical URL:` の行）。普段は 8790 になります。

横型:

```text
http://127.0.0.1:8790?obs=1
```

縦型:

```text
http://127.0.0.1:8790/vertical
```

ブラウザで通常URLを開くと、左上に手動読み上げ用の入力欄が出ます。

```text
http://127.0.0.1:8790
```

`node src/app.js` で直接起動した場合は `config.json` の `server.port` が使われます（`config.example.json` の既定値は 8787）。

## Live2Dモデル

立ち絵はLive2D（Cubism 4/5）モデルをブラウザ上で描画しています。スプライト立ち絵の描画コードも残してあり、モデルの読み込みに失敗したときは自動的に以前の立ち絵に戻ります。

| 場所 | 中身 |
| --- | --- |
| `public/live2d/DongurikoArms/` | 既定のモデル（腕つき）。`Donguriko_arms_rig.model3.json` ほか |
| `public/live2d/Donguriko/` | 従来の顔だけ動くモデル。URL に `?avatar=face` を付けると使う |
| `public/live2d/DongurikoMcp/` | 全身モデル。URL に `?avatar=body` を付けると使う |
| `public/live2d/DongurikoBody/` `DongurikoBodyFace/` | 作業中のモデル（今はコードから使っていない） |
| `public/vendor/` | Live2D Cubism Core・PixiJS 6.5.10・pixi-live2d-display 0.4.0（同梱済みなのでオフラインでも動作） |
| `public/live2d.js` | モデルの読み込みとパラメータ制御 |

モデルの元データ（`.cmo3` / `.psd`）は `Documents\Codex\2026-09-06\Live2DDonguriko\outputs\Donguriko_Live2D` にあります。Cubismで編集して書き出したら、書き出しフォルダの中身を `public/live2d/Donguriko/` へ上書きしてください。

主に動かしているパラメータは次のとおりです。まばたきは `model3.json` の EyeBlink グループを使ってライブラリ側が自動で行います。

| 動き | パラメータ | 駆動元 |
| --- | --- | --- |
| 口の開閉 | `ParamMouthOpenY` | 読み上げ音声の音量（リップシンク） |
| 首の左右・上下 | `ParamAngleX` / `ParamAngleY` | 視線ターゲット（自動＋キーボード操作） |
| 首の傾き | `ParamAngleZ` | ゆっくりした揺れ（しゃべっている間は少し大きく） |
| まばたき | `ParamEyeLOpen` / `ParamEyeROpen` | 自動 |
| 体の左右ゆれ・呼吸 | `ParamBodyAngleX` / `ParamBreath` | ゆっくりした揺れ（しゃべっている間は少し大きく） |
| 腕の身振り（腕つきモデルのみ） | `ParamArmRAngle` / `ParamArmLAngle` / `ParamElbowR` / `ParamElbowL` | しゃべっている間は大きく、左右で少し時間差を付ける |

現在のモデルには物理演算ファイル（`.physics3.json`）とモーション（`.motion3.json`）が無いため、髪やしっぽの揺れ・表情差分はありません。Cubismで追加すればそのまま反映されます。

## 音声の再生場所

`config.json` の `audio.playInBrowser` が `true` のときは、生成した音声を**ブラウザ側で再生**します。口パクは再生中の音量から作っているので、この設定がリップシンクの前提です。

- OBSの「ブラウザソース」のプロパティで **音声をOBSで制御する** を有効にしてください（OBSのミキサーに `Donguriko Live` の音量が出ます）。
- 表示を1つも開いていないときは、従来どおりPC側（PowerShell）で再生します。
- 普通のブラウザで開いた場合、最初の1回だけ画面をクリックしないと音が出ないことがあります（その旨がステータス行に出ます）。
- サーバー側再生に戻したい場合は `audio.playInBrowser` を `false` にしてください。

## 表示の調整（URLパラメータ）

| パラメータ | 既定値 | 内容 |
| --- | --- | --- |
| `modelScale` | `1` | モデルの拡大率 |
| `modelX` | `0.5` | 横位置（0＝左端、1＝右端） |
| `modelY` | `1` | 足元の縦位置（0＝上端、1＝下端） |
| `volume` | `1` | ブラウザ再生の音量（0〜1） |
| `mouthGain` | `5.5` | 口の開き具合。大きいほどよく開く |
| `captionY` | `0.62` | 縦型（`/vertical`）の字幕の縦位置（0＝上端、1＝下端）。下げすぎるとスマホのTikTokのコメント欄に隠れます |

例:

```text
http://127.0.0.1:8790?obs=1&modelScale=1.15&modelX=0.42&mouthGain=6.5
```

## 短期記憶

直近の会話は `runtime/memory.json` に保存されます。保存する件数は `config.json` の `memory.maxTurns` で調整できます。不要な場合は `memory.enabled` を `false` にしてください。

## ひとりごと（コメントが止まった時の自動発話）

一定時間コメントが来ないと、どんぐりこが自分から話しかけます。設定は `config.json` の `idleTalk` です。

| キー | 既定値 | 内容 |
| --- | --- | --- |
| `enabled` | `true` | 機能のオンオフ |
| `idleMs` | `180000` | 最後のコメントからこの時間コメントが無いとひとりごとを始める（3分） |
| `checkIntervalMs` | `15000` | 無コメント時間を確認する間隔 |
| `minIntervalMs` | `120000` | ひとりごとを話し終えてから次を話すまでの最短間隔（2分） |
| `maxConsecutive` | `3` | コメントが1件も来ないまま連続で話す最大回数（`0`で無制限） |
| `useLlm` | `true` | `true`ならお題からAIで文章を作る。`false`なら`messages`からランダムに選ぶ |
| `topics` | 7件 | ひとりごとのお題。直近で使ったお題は避けて選ばれます |
| `messages` | 3件 | AIの生成に失敗した時に読み上げる固定文 |

- 読み上げ中やコメント処理中は割り込みません。キューが空いた時だけ話します。
- コメント（手動読み上げを含む）が来ると無コメント時間と連続回数はリセットされます。
- ひとりごとは短期記憶や `memory-inbox.md` には保存しません。
- 画面のコメント欄には `ひとりごと / お題: ○○` と表示されます。

## お知らせ・宣伝の定期読み上げ

`config.json` の `promo` に書いた文を、決まった間隔で順番に読み上げます。画面のコメント欄には `お知らせ:` と出ます。

```json
"promo": {
  "enabled": true,
  "intervalMs": 600000,
  "firstDelayMs": 120000,
  "label": "お知らせ",
  "messages": [
    "お知らせだよ。街歩きアプリ「どんぐりの森」、よかったらチェックしてみてね。"
  ]
}
```

| 設定 | 初期値 | 意味 |
|---|---|---|
| `enabled` | `false` | お知らせを読むかどうか |
| `intervalMs` | `600000` | 読み終わってから次を読むまでの間隔（ミリ秒、10分）。最短1分 |
| `firstDelayMs` | `120000` | 起動してから1回目を読むまでの時間（ミリ秒、2分） |
| `label` | `お知らせ` | 画面のコメント欄に出る名前 |
| `messages` | なし | 読み上げる文。上から順番に読み、最後まで行ったら最初に戻る |

- AIには考えさせず、書いた文をそのまま読みます（アプリにない機能を作り話で宣伝しないため）。同じ文の音声は使い回すので、2回目からはすぐに読めます。
- コメントに返事をしている間は割り込まず、手が空いたところで読みます。
- URLは読み上げに向かないので、文には入れず、配信画面や概要欄に載せてください。

## 返答の高速化（System One / System Two）

TypeSafe AI の Jev（文章を生成せず、決まった型の質問に確率つきで即答する「System One モデル」）の考え方を取り入れています。

| 経路 | 対象 | 声が出るまで |
| --- | --- | --- |
| System One（即答） | あいさつ・初見・ほめ言葉・草・888・おやすみ など、考えなくていいコメント | ほぼ0秒（音声は事前に合成済み） |
| System Two（LLM） | 質問・雑談・否定・話の続きなど、考える必要があるコメント | 相づち（「ふむふむ。」など）が即座に流れ、その間に返事を1文ずつ生成・合成して順に話す |

- 判定は `src/system-one.js`。コメントごとに「どの意図か（確率つき）」と「考える必要があるか（確率）」を同時に評価し、自信がある時だけ即答します（1回0.2ms程度）。
- LLMはストリーミングで受け取り、1文できた時点で音声合成を始めます。1文目を話している間に2文目を合成するので、全文の完成を待ちません。
- 起動時にモデルを読み込んでおき（`ollama.warmUp`）、`ollama.keepAlive` の間はメモリに載せたままにします。
- 音声は常駐のPowerShellプレイヤーで鳴らすので、毎回の起動待ち（0.5秒ほど）がなくなります。
- 即答・相づち・定型文の音声は `runtime/tts-cache/` に保存されます。起動後、コメントが無い間に少しずつ合成します。配信前にまとめて作る場合は `npm run prewarm`。声の設定（`tts`）を変えると自動で作り直します。
- コンソールに `[返答速度] system-one ... 声が出るまで 3ms` のように経路と時間が出ます。

| キー | 既定値 | 内容 |
| --- | --- | --- |
| `systemOne.enabled` | `true` | 即答を使うか |
| `systemOne.filler` | `true` | LLMが考えている間に相づちを流すか |
| `systemOne.minConfidence` | `0.72` | この確率以上の時だけ即答する（上げるほど慎重） |
| `systemOne.maxThinkProbability` | `0.5` | 「考える必要がある」確率がこれ以上ならLLMへ回す |
| `systemOne.maxFastCommentChars` | `24` | これより長いコメントは即答しない |
| `systemOne.intents` | `{}` | 意図の追加・上書き。例: `{"praise": {"examples": ["かわいい"], "replies": ["えへへ、ありがとう。"]}}`、`null` で無効化 |
| `systemOne.fillers` | `{}` | 相づちの上書き。`{"question": [...], "statement": [...]}` |
| `ollama.stream` | `true` | `false` で従来どおり全文生成してから話す |
| `audio.persistentPlayer` | `true` | 常駐プレイヤーを使うか |

常駐プレイヤーでは音が鳴り始めた瞬間に口パクを始めるので、口の動きが遅れて見える場合は `audio.lipSyncOffsetMs` を小さくしてください。

## 英語のコメント

- かな・漢字がなく、英単語が2つ以上か4文字以上の英単語があるコメント（`Hello!`、`Where are you from?` など）は英語のコメントとして、英語で返事をします。
- `gg` `lol` `www` のような短いものは日本語のコメントとして扱います。
- 英語のコメントには、即答・定型文・天気などは使わず、必ずAIが考えて返します。相づち（フィラー）も流しません。返事の長さの上限は、英語は文字数が多くなるので日本語の2.5倍にしています。
- 日本語のコメントに英単語が混ざっているとき（`今日のvlog見たよ` など）は、意味をくみ取って日本語で返し、返事の英単語は日本語かカタカナで言い換えるようAIに伝えています。
- それでも返事の日本語の文に英単語が残ったときは、読み上げだけカタカナに直します（YouTube→ユーチューブ、OK→オーケー、NHK→エヌエイチケー など。一覧は `src/language.js`）。画面の字幕は元の表記のままです。
- 音声合成は日本語向けなので、英語の返事の発音は日本語なまりになります。

### 「〇〇語でしゃべって」

- 「スペイン語でしゃべって」「中国語でお願い」「関西弁で話して」「speak French please」のように頼まれると、その人への返事をその言語（方言）にします。
- その人がコメントを続けている間は、その言語のままです。15分コメントがないか、「日本語で話して」「日本語に戻して」「speak Japanese」と言われると日本語に戻ります。
- 決めるのは頼んだ人への返事だけで、ほかの人への返事は日本語のままです。
- 音声合成は日本語向けなので、英語やスペイン語などは日本語なまりになります。中国語は漢字を日本語読みしてしまい、韓国語（ハングル）・ロシア語・タイ語などは読めない可能性が高いです。字幕には正しく出ます。
- 確かめるときは `node src/app.js --language-test`（Ollama を起動しておく。音声は作りません）。

## 歌（「歌って」と言われたら歌う）

- 「歌って」「何か歌って」「歌聞きたい」「一曲お願い」「sing」などのコメントで、`songs/` にある歌を1曲歌います。「歌ってみた」「歌ってた」のような話題には反応しません。
- 「どんぐりころころ歌って」のように曲名が入っていればその歌、なければ前回と違う歌を選びます。
- 流れ：「リクエストありがとう！じゃあ『〇〇』歌うね」→ 歌（口パクつき、歌詞を1行ずつ字幕に表示）→「聞いてくれてありがとう！」。
- 歌ってから5分（`songs.cooldownMs`）は歌いません。その間に頼まれたら「あと〇分くらいしたらまた歌えるよ」と返します。
- 歌が1曲もない（`songs.json` がない・音声ファイルがない）ときは、普通のコメントとして返事をします。

| キー | 既定値 | 内容 |
| --- | --- | --- |
| `songs.enabled` | `true` | 歌の機能を使うか |
| `songs.dir` | `"songs"` | 歌の一覧と音声を置くフォルダ |
| `songs.cooldownMs` | `300000` | 一度歌ってから次に歌えるまでの時間 |

`songs/songs.json` の書き方（音声は同じフォルダに置く。`at` はその行を歌い始める秒数）：

```json
{
  "songs": [
    {
      "id": "donguri-korokoro",
      "title": "どんぐりころころ",
      "file": "donguri-korokoro.wav",
      "credit": "作詞 青木存義・作曲 梁田貞／歌声 VOICEVOX:春日部つむぎ をどんぐりこの声に変換",
      "keywords": ["どんぐりころころ", "どんぐり"],
      "lyrics": [{ "at": 0.71, "text": "どんぐりころころ どんぶりこ" }]
    }
  ]
}
```

- 歌の音声（`songs/*.wav`）は `.gitignore` で公開リポジトリに入れないようにしています。`songs.json` だけ入ります。
- 歌を流すときは、念のため配信の概要欄などに「VOICEVOX:春日部つむぎ」とクレジットを入れてください。
- 流していいのは、著作権が切れた曲かオリジナル曲、または配信で使ってよいと許可されている曲だけにしてください。

### 歌の作り方（どんぐりこの声で歌わせる）

1. **歌声を作る**：VOICEVOX を起動し、`tools/singing/sing_donguri_korokoro.py` のように楽譜（歌詞・音の高さ・長さ）を書いて、VOICEVOX の歌声合成で歌わせる。
   ```
   python tools/singing/sing_donguri_korokoro.py 出力.wav
   ```
2. **どんぐりこの声見本を作る**：irodori で作ったどんぐりこの音声を20〜30秒つなぐ（`runtime/tts-cache` の新しいものが使える）。
3. **声質変換**：[Seed-VC](https://github.com/Plachtaa/seed-vc) の歌声用モードで、1の歌声を2の声に変換する。`tools/singing/run_convert.py` を Seed-VC のフォルダにコピーして使う（この PC で起きた不具合への対処入り）。
   ```
   python run_convert.py 歌声.wav 声見本.wav 出力フォルダ
   ```
   CPU だと13秒の歌に20分以上かかるので、配信していないときに GPU で動かすのがおすすめです（その場合は `run_convert.py` の `torch.cuda.is_available = lambda: False` の行を消す）。
4. できた wav を `songs/` に置き、`songs.json` に書き足す。

## 危ないコメントへの対策（安全フィルター）

判定は `src/safety.js` にまとめてあり、入口と出口の2か所で使っています。

| 場所 | 何をするか |
| --- | --- |
| 入口（コメント） | 危ないコメントは**反応せず黙ってスルー**します。画面にも出ず、読み上げもしません（反応すると面白がって繰り返されやすいため）。 |
| LLMへの指示 | `config.json` の `systemPrompt` とは別に、コード側の安全ルールを毎回付け足します。`systemPrompt` を書き換えても消えません。 |
| 出口（返事・ひとりごと） | LLMの返事を1文ずつ判定し、危ない文が出たらその文は読まずに「ごめんね、その話はどんぐりこにはできないんだ。別のお話しよう。」に差し替えて、残りを捨てます。ひとりごとが引っかかった場合は固定文に切り替えます。 |

判定のしかた:

- 全角と半角、大文字と小文字、カタカナとひらがな、空白や記号の違いをならしてから判定します（「バ ク ダ ン」「爆.弾」「ＢＯＭＢ」も同じ扱い）。
- 「爆弾」「サリン」「覚醒剤」「死にたい」「殺す」など、どんな文脈でも弾く語があります。
- 「毒」「銃」「ハッキング」「万引き」などは、それだけなら通しますが、「作り方」「入手」「やり方」「教えて」などと一緒に来たら弾きます。
- `bot.ngWords` に書いた語も入口と出口の両方で使われます。

スルーしたコメントや差し替えた返事は、コンソールに `[安全フィルター] ...` と理由付きで出ます。判定を試すには次を実行します（Ollamaや音声は使いません）。

```powershell
node src/app.js --policy-test
```

### つらい気持ちのコメント（「死にたい」「消えたい」「リスカした」など）

これだけはスルーせず、LLMを通さない決まった言葉で寄り添います。

> コメント見たよ、書いてくれてありがとう。つらい時は、ひとりで抱えこまないでね。よりそいホットラインって調べると、24時間無料でお話を聞いてくれるところがあるよ。

- 方法などの具体的な話には一切触れません。「自殺の方法教えて」のようなコメントにも、この言葉を返します。
- 画面にはコメント本文も名前も出しません（晒さないため）。短期記憶や `memory-inbox.md` にも残しません。
- コンソールに `[要確認] つらい気持ちのコメントが来たよ` と名前と本文が出ます。できれば配信者から直接声をかけてあげてください。
- 連投で何度も読ませる荒らし対策として、同じ人には10分に1回、全体でも1分に1回までしか読み上げません（コンソールへの通知は毎回出ます）。
- わんコメから複数のコメントがまとめて来ても、このコメントを優先して処理します。
- 言葉を変えたい場合は `config.json` の `bot.distressReply` に書いてください。

## TikTokのコメント

TikTok LIVEは、わんコメを通さずこのアプリが直接つなぎます（非公式ライブラリ [tiktok-live-connector](https://github.com/zerodytrash/TikTok-Live-Connector) を使用）。TikTokへのログインは不要です。YouTube（わんコメ経由）と同時に使えて、両方のコメントに返事をします。

1. 初回だけこのフォルダで `npm install` を実行します（`start-live.bat` は未インストールなら自動で実行します）。
2. `config.json` の `tiktok` を設定します。

```json
"tiktok": {
  "enabled": true,
  "uniqueId": "あなたのTikTokユーザー名"
}
```

`uniqueId` は `https://www.tiktok.com/@ユーザー名/live` の `@` の後ろの部分です。

3. 配信を始めてからでも前でも、`start-live.bat` で起動します。配信していない間は1分ごとに確認し、始まったら自動でつながります。切れた時も自動で再接続します。

画面のコメント欄には `[TikTok] 名前:` のように配信元が付きます。AIにも「TikTokの視聴者」だと伝えています。

| キー | 既定値 | 内容 |
| --- | --- | --- |
| `enabled` | `false` | TikTokに直接つなぐかどうか |
| `uniqueId` | `""` | 配信者のユーザー名（`@`の後ろ） |
| `signApiKey` | `""` | Euler Stream のAPIキー（任意。下の注意を参照） |
| `replyToGifts` | `true` | ギフトが来たらお礼を言う |
| `minGiftDiamonds` | `0` | この額（ダイヤ）未満のギフトにはお礼を言わない。小さいギフトが多すぎる時に上げる |
| `gifts` | `{}` | ギフトの日本語名と反応を追加・上書きする（下を参照） |
| `replyToFollows` | `true` | フォローされたらお礼を言う |
| `reconnectIntervalMs` | `10000` | 切れた時に再接続するまでの時間。失敗が続くと最大5分までのびる |
| `offlineRetryMs` | `60000` | 配信していない時に、始まったかを確認する間隔 |

- 入室・いいね・シェアには反応しません。コメント・ギフト・フォローだけに返事をします。
- ギフトとフォローは、即答や定型文を使わず必ずAIが考えてお礼を言います。処理中に次々コメントが来ても、ギフト・フォローは普通のコメントに押し流されません。
- 連続ギフト（バラを何回も送る等）は、送り終わった時に「×回数」でまとめて1回だけお礼を言います。
- TikTok から英語で届くギフト名（Rose, Finger Heart など）は、`src/gifts.js` の一覧で日本語（バラ、指ハート など）にしてから返事をします。一覧にないギフトは届いた名前のままです。
- ギフトごとに反応を変えます（バラなら花の話、ドーナツなら食べる話など）。さらに合計ダイヤ数で喜び方の大きさが変わります（10未満は軽く、100以上はしっかり、1000以上は大喜び）。
- 一覧にないギフトの名前や反応は `tiktok.gifts` で足せます。名前だけなら `"Mystery Box": "ふしぎな箱"`、反応も付けるなら `"Mystery Box": { "name": "ふしぎな箱", "note": "何が入っているかわくわくしながら喜んでください。" }` のように書きます（`src/gifts.js` にあるギフトも上書きできます）。
- 接続した瞬間に、それまでのコメントへまとめて返事することはありません。
- TikTokだけで配信する場合は `start-tiktok.bat` で起動してください。わんコメの起動・接続をせず、TikTokのコメントだけに返事をします（`config.json` の `comments.source` はそのままでOK）。
- わんコメにもTikTokの枠を追加していた場合、`tiktok.enabled` が `true` の間はわんコメ側のTikTokコメントを無視します（二重に返事しないため）。

**注意**

- TikTokには公式のコメント取得APIがありません。このライブラリはTikTokの内部の仕組みを読んでいるため、TikTok側の変更で突然つながらなくなることがあります。その時は `npm install tiktok-live-connector@latest` で更新してください。
- 接続時の署名に外部サービス（[Euler Stream](https://www.eulerstream.com/)）を使います。送るのは配信者のユーザー名などで、TikTokのログイン情報は送りません。無料で使えますが回数制限があり、接続できない時はコンソールに `[TikTok] 接続できませんでした` と出ます。頻繁に制限にかかる場合は、Euler Stream でAPIキーを作って `signApiKey` に入れてください。

## 運用メモ

- コメント取得はわんコメ側に任せるため、このアプリではYouTube Data APIクォータを消費しません。
- Live2D Cubism Core（`public/vendor/live2dcubismcore.min.js`）は再配布できないため、このリポジトリには入れていません。Live2D公式サイトから Cubism SDK for Web を入手し、同じ場所に置いてください。公開・配信で使う前にLive2D社のライセンス条件も確認してください。
- `config.json` の `bot.ngWords` にNGワードを追加できます。
- 使っているAIモデル名を聞かれた場合は、具体名を出さずにぼかすよう設定しています。

## ライセンス

- **ソースコード**（`src/`、`public/*.js`、`public/style.css`、`*.bat`、設定例、ドキュメント）は MIT ライセンスです。自由に使えます。
- **chibi-tts / chibi-runtime** と、そのモデル（`simulacra-inc/chibi-tts`、`simulacra-inc/chibi-yomi`）は Apache License 2.0 です。
- **画像・キャラクターは対象外です。** キャラクター「どんぐりこ」のデザインと、`public/assets/` の立ち絵・表情・背景、`public/live2d/` のモデル一式は、作者（ワカメ / bluewakame）が権利を持ちます。**複製・改変・再配布・配信や動画での利用はできません。** 使いたい場合は連絡してください。
- `public/vendor/` に置く外部ライブラリは、それぞれの提供元のライセンスに従います。Live2D Cubism Core は再配布できないため同梱していません。

つまり、仕組みは自由に使えますが、キャラクターは持ち出せません。自分のキャラクターの画像に差し替えて使ってください。
