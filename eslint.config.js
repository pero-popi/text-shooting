import neostandard from 'neostandard'
import globals from 'globals'

export default [
  ...neostandard({
    ignores: ['.output/**', '.wxt/**']
  }),
  {
    files: ['src/**/*.js'],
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
  }
]
