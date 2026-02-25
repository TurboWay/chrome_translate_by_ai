const BUBBLE_ID = 'ctai-translate-bubble'
const MIN_SELECTION_LENGTH = 1
const MAX_SELECTION_LENGTH = 5000

function getSelectionText() {
  const selection = window.getSelection()
  return selection ? selection.toString().trim() : ''
}

function removeBubble() {
  const bubble = document.getElementById(BUBBLE_ID)
  if (bubble) {
    bubble.remove()
  }
}

function showBubble(x, y, content, options = {}) {
  removeBubble()
  const bubble = document.createElement('div')
  bubble.id = BUBBLE_ID
  bubble.className = 'ctai-bubble'
  bubble.innerHTML = content

  document.body.appendChild(bubble)

  const rect = bubble.getBoundingClientRect()
  const padding = 8
  let left = x
  let top = y - rect.height - padding

  if (left + rect.width > window.innerWidth) {
    left = window.innerWidth - rect.width - padding
  }
  if (left < padding) {
    left = padding
  }
  if (top < padding) {
    top = y + padding
  }

  bubble.style.left = `${left}px`
  bubble.style.top = `${top}px`

  const closeBtn = bubble.querySelector('.ctai-bubble-close')
  if (closeBtn) {
    closeBtn.addEventListener('click', removeBubble)
  }

  const copyBtn = bubble.querySelector('.ctai-bubble-copy')
  if (copyBtn && options.result) {
    copyBtn.addEventListener('click', () => {
      navigator.clipboard.writeText(options.result)
      copyBtn.textContent = '已复制'
      setTimeout(() => {
        copyBtn.textContent = '复制'
      }, 1500)
    })
  }

  const handleClickOutside = (e) => {
    if (!bubble.contains(e.target)) {
      removeBubble()
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }
  setTimeout(() => {
    document.addEventListener('mousedown', handleClickOutside)
  }, 100)
}

function requestTranslate(text, sourceLang, targetLang) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        action: 'translate',
        text,
        sourceLang,
        targetLang
      },
      (response) => {
        if (chrome.runtime.lastError) {
          resolve({ success: false, error: chrome.runtime.lastError.message })
        } else {
          resolve(response || { success: false, error: 'No response' })
        }
      }
    )
  })
}

function handleSelection() {
  const text = getSelectionText()
  if (text.length < MIN_SELECTION_LENGTH) {
    removeBubble()
    return
  }
  if (text.length > MAX_SELECTION_LENGTH) {
    showBubble(0, 0, '<div class="ctai-bubble-error">选中文本过长，请缩短后重试</div>')
    return
  }

  const selection = window.getSelection()
  const range = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null
  const rect = range ? range.getBoundingClientRect() : null
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2
  const y = rect ? rect.bottom : window.innerHeight / 2

  const loadingHtml = `
    <div class="ctai-bubble-header">
      <span>翻译</span>
      <button type="button" class="ctai-bubble-close" aria-label="关闭">×</button>
    </div>
    <div class="ctai-bubble-content ctai-bubble-loading">翻译中...</div>
  `
  showBubble(x, y, loadingHtml)

  chrome.storage.sync.get(['sourceLang', 'targetLang'], (storage) => {
    const sourceLang = storage.sourceLang || 'auto'
    const targetLang = storage.targetLang || 'zh-CN'
    requestTranslate(text, sourceLang, targetLang).then((res) => {
      let content
      if (res.success) {
        content = `
          <div class="ctai-bubble-header">
            <span>翻译结果</span>
            <button type="button" class="ctai-bubble-close" aria-label="关闭">×</button>
          </div>
          <div class="ctai-bubble-content">${escapeHtml(res.result)}</div>
          <button type="button" class="ctai-bubble-copy">复制</button>
        `
        showBubble(x, y, content, { result: res.result })
      } else {
        content = `
          <div class="ctai-bubble-header">
            <span>翻译失败</span>
            <button type="button" class="ctai-bubble-close" aria-label="关闭">×</button>
          </div>
          <div class="ctai-bubble-content ctai-bubble-error">${escapeHtml(res.error || '未知错误')}</div>
        `
        showBubble(x, y, content)
      }
    })
  })
}

function escapeHtml(str) {
  const div = document.createElement('div')
  div.textContent = str
  return div.innerHTML
}

function initSelectionTranslate() {
  let lastText = ''
  const debounceMs = 300
  let debounceTimer = null

  const onSelectionChange = () => {
    const text = getSelectionText()
    if (text === lastText) return
    lastText = text
    if (debounceTimer) clearTimeout(debounceTimer)
    if (text.length >= MIN_SELECTION_LENGTH) {
      debounceTimer = setTimeout(() => {
        handleSelection()
        debounceTimer = null
      }, debounceMs)
    } else {
      removeBubble()
    }
  }

  document.addEventListener('mouseup', onSelectionChange)
  document.addEventListener('selectionchange', onSelectionChange)
}
