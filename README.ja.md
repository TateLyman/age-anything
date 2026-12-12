<div align="center">

# age-anything

**どんなアプリも、80歳の目と手で体験する。そして直す。**

[English](README.md) · [日本語](README.ja.md) · [中文](README.zh.md)

<img src="docs/img/hero-clinic-age80.gif" width="560" alt="クリニックの予約ページを、あなたが見た場合と、スマホを使う80歳が見た場合で並べた比較。薄い文字は消え、小さなリンクはにじんで見分けにくくなる。">

<sub>`npx age-anything bench/agebench/cases/clinic/broken.html --device phone` の実際の出力です。問題をわざと仕込んだテスト用ページで、実在のクリニックではありません。</sub>

</div>

> [!NOTE]
> **公開前の版です。** まだ npm に公開していないため、下の `npx` コマンドは公開後に使えるようになります。それまでは `git clone` → `npm ci` → `node src/cli.ts <URL>` で動かせます。

```bash
npx age-anything https://your-site.example
```

コマンドは一つだけ。アカウントも API キーも要りません。処理はすべてあなたのパソコンの中で行います。得られるもの：

- **100点満点のスコア**。「見る」「押す」「わかる」「聞く」の4分野の内訳つき。
- **直すべき点の優先順位つき一覧**。それぞれに次の情報が付きます。
  - 根拠（実測コントラスト、予測されるタップの失敗率、視角の大きさ）
  - 該当する要素
  - 高齢者にどう見えるかの切り抜き画像
  - 直し方
  - WCAG と JIS X 8341-3 の該当項目
- **ビフォー／アフター画像、GIF、MP4**。そのままプルリクエストやスライドに貼れます。
- **日英2か国語の HTML レポート**。`report.json`、`report.sarif`（GitHub のコードスキャン用）、**Age-Ready バッジ**も出力します。

## なぜ作ったのか

WHO によると、[2030年には世界の6人に1人が60歳以上](https://www.who.int/news-room/fact-sheets/detail/ageing-and-health)になります。日本ではすでに[総人口の29.3%が65歳以上](https://www.stat.go.jp/data/topics/topi1420.html)です（総務省統計局、2024年）。それなのに、ほとんどのアプリは20代の人が、大きく明るい画面で、思いどおりに動く指を使って作り、テストしています。アクセシビリティ検査ツールは代替テキストの抜けは見つけてくれます。しかし「灰色の13pxの文字が、スマホを手に持った80歳には見えない」ことまでは教えてくれません。

よくある対策は画面全体をぼかすことですが、実際の加齢による見え方はそうではありません。

- はっきりした文字は読めるのに、薄い文字だけが消えます。
- 画面が黄色くなるのではなく、青が暗くなります。
- タップは数ミリずれ、選ぶのにも時間がかかります。

age-anything は、こうした変化の一つひとつを、論文で発表された測定値からシミュレーションします。

## 何をシミュレーションするか

すべてのパラメータは、実際に入手して確認した論文から取っています。モデルごとに、発表された結果を検証テストで再現しています。詳しくは **[SCIENCE.md](SCIENCE.md)**（英語）をご覧ください。

| | 起きること | モデルと出典 |
|---|---|---|
| 👁 ピント | 老眼鏡は約40cmに合わせてあるので、60cm先のモニターは少しぼける | Hofstetter／Anderson 2014、ぼけの幾何は Strasburger 2018 |
| 👁 コントラスト | 薄く細かいものが消え、濃く太い文字は残る | Owsley 1983 のデータ、Mantiuk & Ramponi の神経系の低下、Peli の帯域コントラスト |
| 👁 まぶしさ | 目の中で光が散乱し、暗い部分にベールがかかる | CIE 146:2002（臨床の基準値で検証） |
| 👁 水晶体 | 青が暗くなり、青と黄の差が小さくなる。白は白のまま | Pokorny 1987、Werner & Schefrin 1993 |
| 👁 色 | 色の見分けが弱くなる（特に青と黄） | Shinomori 2016 |
| 👁 瞳孔 | 瞳孔が小さくなり、網膜に届く光が減る | Watson & Yellott 2012 |
| ☀️ 状況 | 画面に日光が当たる、画面までの距離 | Chen 2018（反射率）、Bababekova 2011（スマホの距離） |
| ✋ タッチ | 指が実際にどこに着地するか、隣のボタンを押してしまう | Kobayashi 2011 に当てはめ、Bi 2013、Jin 2007 |
| 🖱 マウス | 小さな的は時間がかかる、ダブルクリックやドラッグが難しい | Jastrzembski & Charness 2007、Hollinworth & Hwang |
| 🧠 理解 | 文字のないアイコン、専門用語、勝手に動くものや時間切れ、選択肢の多さ | Leung 2011、Hick–Hyman の法則、Sleimen-Malkoun 2013、WCAG |
| 👂 聞こえ | 字幕のない動画、勝手に鳴る音声 | WCAG 1.2.2、1.4.2 |

**これは医療機器ではありません。** 診断にも、高齢者との実際のテストの代わりにもなりません。シミュレーションするのは、その年齢の「標準的で健康な人」です。実際の人には大きな個人差があります。何を検証済みで何が未検証かは [PROOF.md](PROOF.md) にすべて書いています。

## 使い方

```bash
npx age-anything https://example.com                 # パソコン、80歳
npx age-anything localhost:5173 --device phone       # 開発中のサーバーを、スマホで
npx age-anything https://example.com --age bands     # 65・75・85歳
npx age-anything screenshot.png --device phone       # スクリーンショットだけ（見え方のみ）
npx age-anything https://example.com --light sunlight --glasses none
npx age-anything https://example.com --lang ja       # 日本語のレポート
npx age-anything compare before/report.json after/report.json   # 修正で何が変わったか
```

## エージェントモード：AI エージェントが「80歳」になる

MCP サーバーと Agent Skill を使うと、コーディングエージェントがあなたのアプリを高齢者と同じ条件で**使って**みます。

- 劣化した画面しか見えません。薄い文字は崩れて届き、小さすぎる文字は見えません。
- タップは、高齢者の指が着地するところに着地します。
- 操作ごとに現実的な時間がかかります。
- 覚えていられるのは3つほどです。

つまずいた点を記録し、コードを直し、もう一度同じ操作をして修正を証明します。

```bash
claude mcp add --transport stdio --scope user age-anything -- npx -y age-anything mcp
```

> age-anything スキルを使って。スマホを使う80歳として、localhost:5173 で予約を取ってみて。つまずいた点をすべて記録し、原因を直してから、もう一度試してビフォー／アフターを見せて。

Codex、Grok Build、Antigravity、VS Code の設定方法は **[docs/agents.md](docs/agents.md)** にあります。

## CI：プルリクエストごとに Age-Ready チェック

```yaml
- uses: TateLyman/age-anything@v0   # PLACEHOLDER: まだリリースしていないタグ
  with:
    url: http://localhost:3000
    device: phone
    fail-under: 70
```

スコアと主な指摘をプルリクエストにコメントし、レポートを保存します。SARIF をコードスキャンに送ることもできます。

## 日本を最初に

- `--lang ja` で日本語のレポートを出力します。ルールと直し方はすべて日英両方で書いています。ネイティブスピーカーによるレビューは進行中です（[REVIEWS.md](REVIEWS.md)）。
- 日本語の文字向けのルールがあります。漢字の最小サイズ、かなを挟まず漢字が続く文などです。
- 該当する項目がある場合、指摘は WCAG 2.2 に加えて **JIS X 8341-3:2016** にも対応づけています。JIS X 8341-3:2016 は WCAG 2.0 と同じ内容のため、2.5.8「ターゲットのサイズ」のような新しい達成基準には対応する JIS の項目がありません。

## 正直であるために

- **[SCIENCE.md](SCIENCE.md)**：すべての数値の出典と、どの程度確かか
- **[PROOF.md](PROOF.md)**：すべての主張と、それを再現できるテスト。まだ証明できていないこと
- **[DECISIONS.md](DECISIONS.md)**：判断の記録（既定の年齢、老眼鏡、スコアの重み）とその理由
- すべてのモデルに検証テストがあり、CI は Windows・macOS・Linux で動きます。

## プライバシー

テレメトリーもアカウントもありません。指定したページを読み込み、レポートをローカルのフォルダに書き出します。それ以外の通信は、Chrome も Edge も入っていない場合に限り、ヘッドレス Chromium（約100MB、Playwright の配布元から）を一度だけダウンロードすることだけです。

データが外に出るのは、あなたが設定した次の2つの場合だけです。

- **GitHub Action**：レポートをワークフローの成果物としてアップロードします。有効にすれば、SARIF をコードスキャンに送ります。
- **エージェントモード**：スクリーンショットとページのテキストを AI エージェントに返すため、エージェントが使っているモデルの提供元に送られます。

悪意のあるページからパソコンをどう守っているかは [docs/agents.md](docs/agents.md#safety-what-the-mcp-server-will-and-wont-do)（英語）にあります。

## ライセンス

[Apache-2.0](LICENSE)。このライセンスを選んだ理由は [DECISIONS.md D-11](DECISIONS.md) にあります。

作者：[Tate Lyman](https://github.com/TateLyman)
