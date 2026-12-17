import { setupPopup } from '../../scripts/popup/start'

setupPopup(document, {
  activeTabId: async () => {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
    return tab?.id
  },
  runInPage: async (tabId, func) => {
    await browser.scripting.executeScript({ target: { tabId }, world: 'MAIN', func })
  },
  runFile: async (tabId, file) => {
    await browser.scripting.executeScript({ target: { tabId }, files: [file] })
  }
}, () => window.close())
