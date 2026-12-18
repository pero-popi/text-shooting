import neostandard from 'neostandard'
import globals from 'globals'

export default [
  ...neostandard({
    ts: true,
    ignores: ['.output/**', '.wxt/**']
  }),
  {
    files: ['src/**/*.{js,ts}'],
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.webextensions,
        // Auto-imported by WXT
        defineContentScript: 'readonly',
        defineUnlistedScript: 'readonly',
        injectScript: 'readonly'
      }
    }
  },
  {
    files: ['e2e/**/*.ts', 'playwright.config.ts'],
    languageOptions: {
      globals: globals.node
    }
  },
  {
    files: ['bench/**/*.mjs'],
    languageOptions: {
      globals: globals.node
    }
  }
]
