# 「プライバシー」欄の答え

デベロッパー ダッシュボードの「プライバシー」タブに入れる内容です。欄は英語で書きます（審査は英語でも読まれるため）。各欄の下に、日本語の意味を添えています。

ここに書く内容は、`PRIVACY.md` と実際の動きと食い違ってはいけません。動きを変えたときは、3 つをそろえて直します。

## 単一用途の説明（Single purpose description）

```
Text Shooting turns the text of the web page you are viewing into enemies for a shooting game. You play it with the mouse and the Z and X keys, and the page goes back to normal when you reset or end the game.
```

閲覧中の Web ページの文字を敵にして遊ぶシューティングゲーム。マウスと Z・X キーで遊び、リセットや終了でページは元に戻る。

## 権限が必要な理由（Permission justification）

### activeTab

```
The game is loaded only into the tab where the user presses "Play on this page" in the popup. activeTab gives temporary access to that one tab, so the extension needs no host permissions and never touches other tabs or sites.
```

ポップアップの［このページで遊ぶ］を押したタブにだけ、ゲームを読み込むため。そのタブへの一時的な許可だけで済み、ほかのタブやサイトには触れない。

### scripting

```
Used with activeTab to inject the game's own script (game.js, included in the package) into the tab where the user pressed "Play on this page". No code is fetched from outside the package.
```

そのタブに、拡張機能に含まれるゲームのスクリプト（game.js）を入れるため。外からコードを取ってくることはない。

### storage

```
Saves two settings on the user's device with chrome.storage.local: whether sound effects are on, and which emoji the user chose for their ship. Nothing else is stored, and nothing is sent anywhere.
```

効果音の ON/OFF と、選んだ自機の絵文字の 2 つを、端末の中に保存するため。ほかには何も保存せず、どこにも送らない。

### ホスト権限（Host permission justification）

ホスト権限は使っていないので、この欄は出ません（出た場合は「Not used」）。

## リモートコード（Are you using remote code?）

「No, I am not using remote code」を選びます。

```
All JavaScript is included in the package. The extension does not load scripts, WebAssembly or eval'd code from any server.
```

すべての JavaScript は zip の中にあり、外部からスクリプトなどを読み込まない。

## データの使用（Data usage）

集めるデータの種類（個人を特定できる情報、健康情報、金融・支払い情報、認証情報、個人的な通信、位置情報、ウェブ履歴、ユーザーのアクティビティ、ウェブサイトのコンテンツ）は、**すべてチェックしません**。

ページの文字はゲームの間だけ画面の中で並べ替えて表示するだけで、保存も送信もしないため、「ウェブサイトのコンテンツ」にも当たりません。

次の 3 つの宣言には、**すべてチェックを入れます**。

- I do not sell or transfer user data to third parties, outside of the approved use cases
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- I do not use or transfer user data to determine creditworthiness or for lending purposes

## プライバシーポリシーの URL（Privacy policy URL）

```
https://github.com/pero-popi/text-shooting/blob/main/PRIVACY.md
```

main にマージしたあとで開けることを確かめてから入れます。
