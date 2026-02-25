const translatePageBtn = document.getElementById('translatePageBtn')
const optionsLink = document.getElementById('optionsLink')

optionsLink.addEventListener('click', (e) => {
  e.preventDefault()
  chrome.runtime.openOptionsPage()
})

translatePageBtn.addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (tab?.id) {
    try {
      await chrome.tabs.sendMessage(tab.id, { action: 'translatePage' })
    } catch (err) {
      console.error('整页翻译失败，请刷新页面后重试', err)
    }
    window.close()
  }
})
