import { defineConfig } from 'wxt'

// See https://wxt.dev/api/config.html
export default defineConfig({
  srcDir: 'src',
  publicDir: 'src/public',
  manifest: ({ mode }) => ({
    // Text for each language is in src/public/_locales
    default_locale: 'en',
    name: '__MSG_extName__',
    description: '__MSG_extDescription__',
    action: {
      default_icon: {
        16: 'icon/16.png',
        48: 'icon/48.png',
        128: 'icon/128.png'
      }
    },
    // The game is loaded only into the tab where the popup's "Play on this
    // page" button is pressed, so no host permissions are needed. storage
    // keeps the sound on/off setting and the chosen fighter.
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
        resources: ['style.css', 'sounds/*.wav'],
        matches: ['<all_urls>']
      }
    ],
    // Only in the build for the browser tests (npm run build:e2e, written to
    // .output/chrome-mv3-e2e): Playwright cannot press the toolbar icon, so
    // the game loads by itself on localhost pages instead
    ...(mode === 'e2e'
      ? {
          content_scripts: [
            {
              matches: ['http://localhost/*'],
              js: ['game.js'],
              run_at: 'document_idle' as const
            }
          ]
        }
      : {})
  })
})
