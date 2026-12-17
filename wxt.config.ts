import { defineConfig } from 'wxt'

// See https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'src',
  publicDir: 'src/public',
  manifest: {
    name: 'テキストシューティング',
    description: '登場キャラクターは全てテキスト！Webページのテキストが攻撃してくるので、避けながら破壊していくChrome拡張機能のシューティングゲームです。',
    action: {
      default_icon: 'icon/128.png'
    },
    web_accessible_resources: [
      {
        resources: ['style.css', 'main.js', 'sounds/*.mp3'],
        matches: ['<all_urls>']
      }
    ]
  }
})
