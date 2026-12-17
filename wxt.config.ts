import { defineConfig } from 'wxt'

// See https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'src',
  publicDir: 'src/public',
  manifest: {
    // Text for each language is in src/public/_locales
    default_locale: 'en',
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    action: {
      default_icon: 'icon/128.png'
    },
    // The game is loaded only into the tab where the popup's Start button
    // is pressed, so no host permissions are needed. storage keeps the
    // sound on/off setting.
    permissions: ['activeTab', 'scripting', 'storage'],
    commands: {
      _execute_action: {
        suggested_key: {
          default: 'Alt+Shift+S'
        }
      }
    },
    // Loaded by the page as <link> and audio, so they must be web accessible
    web_accessible_resources: [
      {
        resources: ['style.css', 'sounds/*.mp3'],
        matches: ['<all_urls>']
      }
    ]
  }
})
