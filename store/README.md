# Chrome ウェブストアへの申請

テキストシューティングを Chrome ウェブストアに出すための材料と手順です。ここにあるファイルは拡張機能の zip には入りません。

ストアの決まりは変わることがあります。この手順書は 2026-12-18 に確かめた内容です。申請の前に、下の公式ページで変わっていないかを見てください。

- [ストアへの公開](https://developer.chrome.com/docs/webstore/publish)
- [掲載情報の書き方](https://developer.chrome.com/docs/webstore/cws-dashboard-listing)
- [プライバシーの欄](https://developer.chrome.com/docs/webstore/cws-dashboard-privacy)
- [画像の決まり](https://developer.chrome.com/docs/webstore/images)
- [プログラム ポリシー](https://developer.chrome.com/docs/webstore/program-policies/policies)

## ファイル

| ファイル | 中身 |
|---|---|
| `listing.ja.md` | 日本語の掲載文（短い説明・詳しい説明・カテゴリ） |
| `listing.en.md` | 英語の掲載文 |
| `privacy-fields.md` | 「プライバシー」タブの答え |
| `promo-tile.svg` / `promo-tile.png` | 小さなプロモーション画像（440×280）。`npm run icons` で SVG から書き出す |
| `screenshots/` | スクリーンショット（1280×800） |
| `../PRIVACY.md` | プライバシーポリシー。GitHub 上の URL をストアに入れる |

## 素材の権利

| 素材 | 出どころ |
|---|---|
| アイコン（`assets/icon/*.svg`） | このプロジェクトで描いたもの |
| プロモーション画像（`promo-tile.svg`） | このプロジェクトで描いたもの |
| 効果音（`src/public/sounds/*.wav`） | `scripts/build-sounds.mjs` で合成したもの（`npm run sounds`）。v1.5.0 までのフリー素材の mp3 は、出どころがわからなくなったため、v1.5.1 で置き換えた |
| 自機・アイテムの絵文字 | 利用者の端末の絵文字フォントで表示する（画像として同梱していない） |

## 申請の手順

### 1. zip を用意する

1. GitHub の Releases から、出すバージョンの `text-shooting-X.Y.Z-chrome.zip` をダウンロードする。この zip は、タグを push したときに GitHub Actions（`.github/workflows/release.yml`）が検査してから作ったもの。手元の `npm run zip` で作った zip は、コミットしていない変更が入るおそれがあるので出さない。
2. 下の「zip の点検表」で中身を確かめる。

### 2. 新しいアイテムを作る

1. [デベロッパー ダッシュボード](https://chrome.google.com/webstore/devconsole) を開く。
2. ［新しいアイテム］を押し、zip をアップロードする。

### 3. 「ストアの掲載情報」タブ

| 欄 | 入れるもの |
|---|---|
| 説明（英語） | `listing.en.md` の「Description」の枠 |
| カテゴリ | ゲームに当たるもの（「ライフスタイル」→「ゲーム」の見込み。ダッシュボードの選択肢で確かめる） |
| 言語 | English（既定）。下の手順で日本語も足す |
| ストアアイコン | zip の 128px アイコンが使われる。求められたら `src/public/icon/128.png` |
| スクリーンショット | `screenshots/` の PNG を番号の順に |
| 小さなプロモーション タイル | `promo-tile.png` |
| 公式 URL | なし（空のまま） |
| ホームページ URL | `https://github.com/pero-popi/text-shooting` |
| サポート URL | `https://github.com/pero-popi/text-shooting/issues` |

日本語の掲載情報: 言語の選択で「日本語」を足し、`listing.ja.md` の「詳しい説明」の枠を入れる。スクリーンショットは同じものを使う。

名前と短い説明は、zip の manifest（`_locales` の `extName`・`extDescription`）から入るので、ここでは入れない。

### 4. 「プライバシー」タブ

`privacy-fields.md` のとおりに入れる。プライバシーポリシーの URL は、main に `PRIVACY.md` があり、ブラウザで開けることを確かめてから入れる。

審査で聞かれたときのために: `web_accessible_resources` の `matches` が `<all_urls>` なのは、ゲームを読み込んだページ（どのサイトかは決まっていない）から `style.css` と効果音を読み込むためです。公開しているのはスタイルと音だけで、コードや利用者の情報は含みません。

### 5. 「配布」タブ

| 欄 | 入れるもの |
|---|---|
| 支払い | 無料 |
| 公開範囲 | 公開（Public） |
| 地域 | すべての地域 |

### 6. 審査に出す

1. ［審査のために送信］を押す。「審査が通ったら自動で公開する」は、どちらでもよい（外した場合は、通ってから 30 日以内に自分で公開する）。
2. 審査には数日かかることがある。結果はメールで届く。
3. 差し戻されたら、理由を読み、直して出し直す。

### 7. 公開のあと

- ストアの URL（`https://chromewebstore.google.com/detail/<ID>`）を README の「インストール方法」に加える。
- 次の更新では、同じアイテムの［パッケージ］タブから新しい zip をアップロードし、変わった欄だけを直して出す。

## zip の点検表

zip を展開して確かめる。

- [ ] `manifest.json` の `manifest_version` が 3
- [ ] `manifest.json` の `version` が、出すバージョンと同じ
- [ ] `permissions` が `activeTab`・`scripting`・`storage` の 3 つだけで、`host_permissions` がない
- [ ] `action.default_icon` に 16・48・128 の 3 つがある
- [ ] 入っているのが `manifest.json`・`popup.html`・`game.js`・`chunks/`・`assets/`（あれば）・`style.css`・`icon/`・`sounds/`・`_locales/` だけ
- [ ] `.map` ファイル、テスト、`store/`、`PRIVACY.md` が入っていない
- [ ] `game.js` などが、読める形のまま（WXT の標準のビルド）で、外部の URL からコードを読み込んでいない
- [ ] 名前が 75 文字以内、説明が 132 文字以内（日本語・英語とも）

## スクリーンショットの撮り方

- 大きさは 1280×800（ストアの決まり）。5 枚まで。
- 撮るページは、他人のサイトが写らないよう、このリポジトリの README を GitHub で開いたページなどにする。
- ブックマークバーやほかのタブ、通知など、個人の情報が写らないようにする。

| ファイル | 場面 |
|---|---|
| `01-start.png` | 開始画面（自機を選ぶ一覧が出ているところ） |
| `02-play.png` | プレイ中（文字が敵になり、弾が飛び、右下にスコアが出ている） |
| `03-items.png` | ボムを撃った瞬間、またはアイテム（❤️ 💥 ⚡）が出ているところ |
| `04-gameover.png` | ゲームオーバーのパネル |
| `05-popup.png` | ポップアップ（ページの上に開いたところ） |

v1.5.1 の画像は、英語にした Chrome で、作業用ブランチの英語の README のページを画面収録した動画から切り出した。ffmpeg で場面のコマを取り出し、右端のコントロールバーが切れないよう左側を少し切って 1280×800 にそろえた（`crop=3286:2054:126:0,scale=1280:800`。元の動画は 3412×2054）。日本語の掲載ページにも同じ画像を使う。`02-play.png` だけは、弾の列がまっすぐ見えるよう、マウスを止めて撃ち続けた別の動画から切り出した。
