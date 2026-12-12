# age-anything rules

Generated from the source (`src/audit/rules`) by `scripts/gen-rules-md.ts`. Each rule lists what it checks, why, the standards it maps to, and the research behind it.

## text-legibility-loss

**Text is too faint for older eyes** / 文字が薄く、高齢の方には読みにくい — domain: vision

Measures each text's stroke contrast after simulating the older eye (lens, straylight, focus at the real viewing distance, contrast-sensitivity loss) and compares it with black text at the smallest size this person reads at full speed, simulated the same way. Text that arrives fainter than that yardstick is hard to read even when it is large and passes WCAG.

高齢の方の目（水晶体、目の中で散る光、実際の画面との距離でのピント、コントラスト感度の低下）をシミュレーションした後の文字の線のコントラストを測り、その人がすらすら読める最小サイズの黒い文字（同じ方法でシミュレーション）と比べます。この基準より薄く届く文字は、大きくて WCAG を満たしていても読みにくくなります。

Standards: WCAG 2.2 1.4.6 Contrast (Enhanced)

Sources: peli1990, georgesonSullivan1975, mantiukRamponi, owsley1983, cie146, calabrese2016 (see SCIENCE.md)

## text-below-critical-print-size

**Text is too small to read at full speed** / 文字が小さく、すらすら読めない — domain: vision

Compares each text's x-height, as a visual angle at the device's real viewing distance, with the MNREAD critical print size for the simulated age (Calabrèse et al. 2016): below it, reading speed drops rapidly. Assumes the person wears their usual reading correction. Applies to Latin-script text.

各文字のxハイト（英小文字「x」の高さ。実際の画面との距離での視角）を、その年齢の MNREAD 臨界文字サイズ（Calabrèse ら 2016）と比較します。これより小さいと読書速度が急に落ちます。普段の老眼鏡を使っている前提です。ラテン文字が対象です。

Standards: WCAG 2.2 1.4.4 Resize Text; JIS X 8341-3:2016 1.4.4 テキストのサイズ変更

Sources: calabrese2016 (see SCIENCE.md)

## cjk-text-size

**Japanese/Chinese text is too small** / 日本語・中国語の文字が小さすぎる — domain: vision

Japanese and Chinese characters pack many strokes into one em, so they need more size than Latin letters. Japan's Digital Agency design system sets 16 CSS px as the baseline for body text and does not allow sizes under 14 px in principle; we apply the same line to Chinese.

日本語の文字は1文字に多くの画数が入るため、ラテン文字より大きなサイズが必要です。デジタル庁デザインシステムは本文16pxを基準とし、14px未満を原則として使わないとしています。中国語にも同じ基準を当てはめます。

Standards: WCAG 2.2 1.4.4 Resize Text; JIS X 8341-3:2016 1.4.4 テキストのサイズ変更

Sources: digitalAgencyDS (see SCIENCE.md)

## contrast-minimum

**Text contrast is below WCAG minimum** / 文字のコントラストが WCAG の最低基準未満 — domain: vision

WCAG 2.2 SC 1.4.3 (JIS X 8341-3 1.4.3) requires 4.5:1 for normal text and 3:1 for large text. Older eyes lose contrast first, so failing this is especially costly.

WCAG 2.2 達成基準 1.4.3（JIS X 8341-3 1.4.3）は、通常の文字で4.5:1、大きな文字で3:1を求めています。加齢でまずコントラスト感度が落ちるため、特に影響が大きくなります。

Standards: WCAG 2.2 1.4.3 Contrast (Minimum); JIS X 8341-3:2016 1.4.3 コントラスト（最低限レベル）

Sources: wcag22, jisx8341 (see SCIENCE.md)

## zoom-blocked

**Pinch-zoom is disabled** / 2本の指で拡大（ピンチアウト）できない — domain: vision

A viewport meta tag with user-scalable=no or maximum-scale below 2 stops people from enlarging text — the single most common coping strategy of older smartphone users.

viewport の meta タグで user-scalable=no や maximum-scale が2未満に設定されていると、文字を拡大できません。スマートフォンを使う高齢の方が最もよく使う工夫（文字を拡大して読むこと）ができなくなります。

Standards: WCAG 2.2 1.4.4 Resize Text; JIS X 8341-3:2016 1.4.4 テキストのサイズ変更

Sources: wcag22 (see SCIENCE.md)

## line-height-tight

**Lines are packed too tightly** / 行間が狭すぎる — domain: vision

Paragraphs with line height under 1.5× the font size are harder to track from line to line, especially with reduced acuity. WCAG 1.4.8 (AAA) and the Digital Agency design system recommend ≥ 1.5.

行間が文字サイズの1.5倍未満の段落は、次の行を追いにくくなります。視力が落ちると、特にその傾向が強くなります。WCAG 1.4.8（AAA）とデジタル庁デザインシステムは1.5以上を推奨しています。

Standards: WCAG 2.2 1.4.8 Visual Presentation

Sources: wcag22, digitalAgencyDS (see SCIENCE.md)

## target-miss-rate

**Buttons and links are easy to miss** / ボタンやリンクを押し損ねやすい — domain: motor

Predicts the chance that a tap or click aimed at the centre of each control misses it, using an endpoint-scatter model fitted to older adults' touch data (Kobayashi et al. 2011; Bi et al. 2013) and mouse error rates (Findlater et al. 2013), converted to the device's real millimetres.

各ボタンの中央を狙ったタップやクリックが外れる確率を予測します。高齢者のタッチデータ（小林ら 2011、Bi ら 2013）とマウスの誤り率（Findlater ら 2013）に合わせた着地点のばらつきモデルを、端末の実寸（mm）に換算して使います。

Standards: WCAG 2.2 2.5.8 Target Size (Minimum); WCAG 2.2 2.5.5 Target Size (Enhanced)

Sources: kobayashi2011, bi2013, findlater2013 (see SCIENCE.md)

## target-crowding

**Buttons and links are packed so close that the wrong one gets pressed** / ボタンやリンクが近すぎて、隣を押してしまう — domain: motor

For each pair of adjacent controls, computes the probability that a tap aimed at one lands on the other. Pressing the wrong control is worse than a miss: it does something unintended.

隣り合うボタンやリンクの組ごとに、一方を狙ったタップがもう一方に当たる確率を計算します。違うものを押すのは、外れるよりも悪い結果になります（意図しない操作が起きるため）。

Standards: WCAG 2.2 2.5.8 Target Size (Minimum)

Sources: kobayashi2011, jin2007 (see SCIENCE.md)

## demanding-gestures

**Actions need dragging, double-clicking or long-pressing** / ドラッグ・ダブルクリック・長押しが必要 — domain: motor

Older adults make many more errors on drags, double-clicks (the pointer moves between clicks; the interval is too long) and long presses than on single taps. WCAG 2.2 success criterion 2.5.7 requires a single-pointer alternative to dragging.

高齢の方は、1回のタップに比べて、ドラッグ、ダブルクリック（クリックの間にポインタが動いたり、間隔が長すぎたりする）、長押しでは、ミスがずっと多くなります。WCAG 2.2 の達成基準 2.5.7 は、ドラッグせずにシングルポインタ（1本の指やマウスのクリック）だけで操作できる方法を求めています。

Standards: WCAG 2.2 2.5.7 Dragging Movements; WCAG 2.2 2.5.1 Pointer Gestures

Sources: hollinworth, findlater2013, kobayashi2011 (see SCIENCE.md)

## hover-only-content

**Content appears only on hover** / マウスを乗せたときだけ表示される — domain: motor

Menus or details revealed only by hovering need steady pointer control (and do not exist on touch screens). Older adults' pointer paths are slower and less direct, so hover menus collapse while they move.

マウスを乗せたときだけ現れるメニューや情報は、安定したポインタ操作が必要で、タッチ画面では存在しません。高齢の方のポインタの動きは遅く、回り道になりやすいため、移動中にメニューが閉じてしまいます。

Standards: WCAG 2.2 1.4.13 Content on Hover or Focus

Sources: leitao2012, findlater2013 (see SCIENCE.md)

## icon-only-controls

**Icons without words** / 文字のないアイコン — domain: cognition

Older adults correctly interpreted unlabelled icons only 38% of the time (vs 52% for younger adults); with a text label this rose to 71% (Leung, McGrenere & Graf 2011).

文字ラベルのないアイコンを高齢の方が正しく理解できたのは38%（若い人は52%）でした。文字を添えると71%に上がりました（Leung, McGrenere & Graf 2011）。

Standards: WCAG 2.2 3.3.2 Labels or Instructions; JIS X 8341-3:2016 3.3.2 ラベル又は説明

Sources: leung2011 (see SCIENCE.md)

## interface-jargon

**Tech jargon** / 専門用語・カタカナ語 — domain: cognition

Words that name interface concepts ("toggle", "2FA", "キャッシュ") assume familiarity that many older adults lack. This is a transparent word list with plain alternatives, not a validated reading-level measure.

画面操作の概念を表す言葉（「トグル」「2FA」「キャッシュ」など）は、多くの高齢の方にはなじみがありません。これは言い換え候補つきの単語リストで、検証済みの読みやすさ指標ではありません。

Standards: WCAG 2.2 3.1.3 Unusual Words

Sources: nngSeniors2013 (see SCIENCE.md)

## auto-moving-content

**Content moves by itself** / 内容が勝手に動く — domain: cognition

Auto-advancing carousels and animations pull attention and move content away before slower readers finish. WCAG success criterion 2.2.2 requires a way to pause anything that moves for more than 5 seconds.

自動で切り替わるカルーセルやアニメーションは注意をそらし、ゆっくり読む人が読み終える前に内容を動かしてしまいます。WCAG 達成基準 2.2.2 は、5秒より長く動くものを一時停止できることを求めています。

Standards: WCAG 2.2 2.2.2 Pause, Stop, Hide; JIS X 8341-3:2016 2.2.2 一時停止、停止及び非表示

Sources: wcag22, nngSeniors2013 (see SCIENCE.md)

## time-limit

**The page reloads or moves on by itself** / ページが自動で再読み込み・移動する — domain: cognition

A meta refresh reloads or redirects the page after a fixed delay. Older adults take longer to read and act, so timed changes cut tasks off (WCAG success criterion 2.2.1).

meta refresh は一定時間後にページを再読み込み・移動させます。高齢の方は読んで操作するのに時間がかかるため、時間制限で作業が中断されます（WCAG 達成基準 2.2.1）。

Standards: WCAG 2.2 2.2.1 Timing Adjustable; JIS X 8341-3:2016 2.2.1 タイミング調整可能

Sources: wcag22 (see SCIENCE.md)

## overlay-on-load

**A pop-up covers the page on arrival** / 開いたとたんにポップアップが画面を覆う — domain: cognition

Cookie walls, newsletter pop-ups and app banners interrupt before the person has oriented themselves, and their close buttons are often tiny. Older adults are more likely to abandon or to click the wrong option.

クッキー同意やメールマガジン登録のポップアップ、アプリ案内のバナーは、内容を把握する前に割り込み、閉じるボタンも小さいことが多いです。高齢の方は、途中でやめたり、違う選択肢を押したりしやすくなります。

Sources: nngSeniors2013 (see SCIENCE.md)

## placeholder-as-label

**Form fields labelled only by placeholder text** / 入力欄の説明がプレースホルダーだけ — domain: cognition

Placeholder text disappears as soon as you type, so people must remember what the field was for — a working-memory load — and it is usually light grey and hard to see.

プレースホルダーは入力を始めると消えるため、何の欄だったかを覚えておく必要があり（作業記憶の負担）、たいてい薄い灰色で見えにくいです。

Standards: WCAG 2.2 3.3.2 Labels or Instructions; JIS X 8341-3:2016 3.3.2 ラベル又は説明

Sources: wcag22, cowan2001 (see SCIENCE.md)

## choice-overload

**Too many choices at once** / 一度に選択肢が多すぎる — domain: cognition

Choice time grows with the number of options (Hick–Hyman law), and the growth is steeper for older adults (Sleimen-Malkoun et al. 2013). Counts distinct controls in the first screen. Heuristic: the cut-off of 40 is a starting point for the validation study, not an established limit.

選ぶのにかかる時間は選択肢の数とともに増え（ヒック・ハイマンの法則）、高齢の方ではその増え方が急です（Sleimen-Malkoun ら 2013）。最初の画面のボタンやリンクの数を数えます。目安の40は検証研究の出発点で、確立した基準ではありません。

Sources: sleimenMalkoun2013a, hale2011 (see SCIENCE.md)

## ja-kanji-density

**Dense kanji (Japanese)** / 漢字が多く詰まっている — domain: cognition

Long runs of kanji (e.g. 8+ characters) are hard to parse and, at small sizes, to see. Plain-Japanese (やさしい日本語) guidance recommends fewer kanji and furigana for hard readings. Heuristic thresholds; to be validated.

長く続く漢字（8文字以上など）は区切りが分かりにくく、小さい文字では見えにくくなります。「やさしい日本語」の考え方では、漢字を減らし、難しい読みにはふりがなを付けることが勧められます。目安の値は今後検証します。

Standards: WCAG 2.2 3.1.5 Reading Level

Sources: digitalAgencyDS (see SCIENCE.md)

## media-captions

**Video without captions** / 字幕のない動画 — domain: hearing

Age-related hearing loss removes high-frequency sounds first, making speech harder to follow. Captions let people read what they can't hear (WCAG success criterion 1.2.2).

加齢による難聴では高い音から聞こえにくくなり、話し言葉が聞き取りにくくなります。字幕があれば、聞こえない部分を読んで補えます（WCAG 達成基準 1.2.2）。

Standards: WCAG 2.2 1.2.2 Captions (Prerecorded); JIS X 8341-3:2016 1.2.2 キャプション（収録済み）

Sources: wcag22, jisx8341 (see SCIENCE.md)

## autoplay-audio

**Sound starts playing by itself** / 音が勝手に鳴り出す — domain: hearing

Unexpected sound is startling, competes with screen readers and hearing aids, and is hard to stop if the control is small (WCAG success criterion 1.4.2).

予期しない音は驚かせ、スクリーンリーダーや補聴器の音と競合し、停止ボタンが小さいと止めにくくなります（WCAG 達成基準 1.4.2）。

Standards: WCAG 2.2 1.4.2 Audio Control; JIS X 8341-3:2016 1.4.2 音声の制御

Sources: wcag22, jisx8341 (see SCIENCE.md)
