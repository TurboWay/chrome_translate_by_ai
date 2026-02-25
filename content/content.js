createFloatBar()
initSelectionTranslate()

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === 'translatePage') {
    translatePage()
      .then(() => sendResponse({ done: true }))
      .catch(() => sendResponse({ done: false }))
    return true
  }
})
