# text-shooting
WebサイトがシューティングゲームになるChrome 拡張機能です。  
ページ内のテキストが攻撃してくるので、避けながらテキストを破壊していきます。

## Demo
https://github.com/user-attachments/assets/ab02dfc1-7788-4800-9d4c-8a35e7a79cfc


## インストール方法

### Releases からインストールする
1. [Releases](https://github.com/pero-popi/text-shooting/releases) から最新の zip ファイル（`text-shooting-<バージョン>-chrome.zip`）をダウンロードし、展開します。
2. Chrome拡張機能ページを開きます。  
   ```chrome://extensions/```
3. 右上の「デベロッパーモード」をオンにします。
4. 「パッケージ化されていない拡張機能を読み込む」をクリックします。
5. 展開したフォルダを選択し、拡張機能を有効にします。

### 自分でビルドしてインストールする
1. 下の「開発」の手順で `npm install` と `npm run build` を実行します。
2. 上の手順 2〜5 で、`.output/chrome-mv3` フォルダを選択します。

## 開発

[WXT](https://wxt.dev/) でビルドしています。Node.js 22 以上が必要です。

```sh
npm install      # 依存パッケージのインストール
npm run dev      # 開発用の Chrome を起動し、変更を自動で反映
npm run build    # .output/chrome-mv3 にビルド
npm run zip      # 配布用の zip を .output に作成
npm run lint     # ESLint と stylelint
```

## 遊び方

### ゲームの始め方
- **スタート**  
[shift] + [S]キー
- **リセット**  
[shift] + [R]キー

### プレイヤーの操作方法
- **移動**  
マウス
- **ショット**  
[Z]キー
- **ボム**  
[X]キー  
(画面内のテキストと弾を全て破壊します)

### アイテム (テキストを200個破壊ごとに出現)
- 🏥  
ライフが1つ回復
- 💥  
ボムが1つ回復
- 🆙  
ショットが1段階UP  
(最大2段階までUP可能)

### ステータス
- **SCORE**  
破壊したテキストの数
- ▃  
ライフ ダメージを受ける度に1つ減ります  
(最大10個まで)
- 💥  
ボムを使える回数
  
### その他
- スクロール中は敵の当たり判定が無効になります。  
- iframeコンテンツのテキストは対象外になります。  
- iframe上ではプレイヤーの移動ができなくなります。
