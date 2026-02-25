const sourceLangSelect = document.getElementById('sourceLang')
const targetLangSelect = document.getElementById('targetLang')
const saveBtn = document.getElementById('saveBtn')
const saveStatus = document.getElementById('saveStatus')

chrome.storage.sync.get(['sourceLang', 'targetLang'], (result) => {
  if (result.sourceLang) {
    sourceLangSelect.value = result.sourceLang
  }
  if (result.targetLang) {
    targetLangSelect.value = result.targetLang
  }
})

saveBtn.addEventListener('click', () => {
  const sourceLang = sourceLangSelect.value
  const targetLang = targetLangSelect.value
  chrome.storage.sync.set({ sourceLang, targetLang }, () => {
    saveStatus.textContent = '已保存'
    setTimeout(() => {
      saveStatus.textContent = ''
    }, 2000)
  })
})
