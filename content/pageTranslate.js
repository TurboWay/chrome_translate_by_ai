const EXCLUDED_TAGS = ['SCRIPT', 'STYLE', 'NOSCRIPT', 'IFRAME', 'OBJECT', 'CODE', 'PRE']
const MIN_TEXT_LENGTH = 2
const CONCURRENCY = 5
const DATA_ATTR_ORIGINAL = 'data-ctai-original'
const DATA_ATTR_TRANSLATED = 'data-ctai-translated'
const WRAPPER_CLASS = 'ctai-page-translation'

function isExcluded(node) {
  if (node.nodeType !== Node.TEXT_NODE) return true
  const parent = node.parentElement
  if (!parent) return true
  const tag = parent.tagName
  if (EXCLUDED_TAGS.includes(tag)) return true
  if (parent.closest('[contenteditable="true"]')) return true
  return false
}

function getTextNodes(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false)
  const nodes = []
  let node
  while ((node = walker.nextNode())) {
    const text = node.textContent.trim()
    if (text.length >= MIN_TEXT_LENGTH && !isExcluded(node)) {
      nodes.push(node)
    }
  }
  return nodes
}

function splitIntoChunks(nodes) {
  const chunks = []
  let current = []
  let currentLength = 0
  const maxChunkLength = 500

  for (const node of nodes) {
    const text = node.textContent.trim()
    if (currentLength + text.length > maxChunkLength && current.length > 0) {
      chunks.push(current)
      current = []
      currentLength = 0
    }
    current.push({ node, text })
    currentLength += text.length
  }
  if (current.length > 0) {
    chunks.push(current)
  }
  return chunks
}

function requestTranslateBatch(texts, sourceLang, targetLang) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      {
        action: 'translateBatch',
        texts,
        sourceLang,
        targetLang
      },
      (response) => {
        if (chrome.runtime.lastError) {
          resolve([])
        } else {
          resolve(response || [])
        }
      }
    )
  })
}

const translationState = {
  chunks: [],
  isTranslated: false
}

function onProgress(percent, text) {
  if (typeof showFloatBarProgress === 'function') {
    showFloatBarProgress(percent, text)
  }
}

async function translatePage() {
  if (translationState.isTranslated) {
    restorePage()
    return
  }

  const textNodes = getTextNodes(document.body)
  if (textNodes.length === 0) {
    onProgress(100, '无文本可翻译')
    setTimeout(hideFloatBarProgress, 1500)
    return
  }

  const chunks = splitIntoChunks(textNodes)
  const totalBatches = Math.ceil(chunks.length / CONCURRENCY)
  let completedBatches = 0

  const storage = await new Promise((resolve) => {
    chrome.storage.sync.get(['sourceLang', 'targetLang'], resolve)
  })
  const sourceLang = storage.sourceLang || 'auto'
  const targetLang = storage.targetLang || 'zh-CN'

  onProgress(0, '翻译中...')

  for (let i = 0; i < chunks.length; i += CONCURRENCY) {
    const batch = chunks.slice(i, i + CONCURRENCY)
    const texts = batch.map((chunk) => chunk.map((c) => c.text).join('\n'))
    const results = await requestTranslateBatch(texts, sourceLang, targetLang)

    for (let j = 0; j < batch.length; j++) {
      const chunk = batch[j]
      const resultText = results[j] || ''
      const lines = resultText.split('\n')
      for (let k = 0; k < chunk.length; k++) {
        const translated = lines[k] !== undefined ? lines[k] : chunk[k].text
        const { node } = chunk[k]
        const parent = node.parentElement
        if (!parent) continue
        const wrapper = document.createElement('span')
        wrapper.className = WRAPPER_CLASS
        wrapper.setAttribute(DATA_ATTR_ORIGINAL, chunk[k].text)
        wrapper.setAttribute(DATA_ATTR_TRANSLATED, translated)
        const spanOriginal = document.createElement('span')
        spanOriginal.className = 'ctai-translation-original'
        spanOriginal.textContent = chunk[k].text
        const spanTranslated = document.createElement('span')
        spanTranslated.className = 'ctai-translation-result'
        spanTranslated.textContent = translated
        wrapper.appendChild(spanOriginal)
        wrapper.appendChild(document.createElement('br'))
        wrapper.appendChild(spanTranslated)
        parent.replaceChild(wrapper, node)
      }
    }

    completedBatches += 1
    const percent = Math.round((completedBatches / totalBatches) * 100)
    onProgress(percent, `翻译中 ${completedBatches}/${totalBatches}`)
  }

  translationState.chunks = chunks
  translationState.isTranslated = true
  onProgress(100, '翻译完成')
  setTimeout(() => {
    if (typeof hideFloatBarProgress === 'function') hideFloatBarProgress()
    if (typeof updateFloatBarState === 'function') updateFloatBarState(true)
  }, 500)
}

function restorePage() {
  const wrappers = document.querySelectorAll(`.${WRAPPER_CLASS}`)
  wrappers.forEach((wrapper) => {
    const original = wrapper.getAttribute(DATA_ATTR_ORIGINAL)
    if (original !== null) {
      const textNode = document.createTextNode(original)
      wrapper.parentNode.replaceChild(textNode, wrapper)
    }
  })
  translationState.isTranslated = false
  translationState.chunks = []
  if (typeof updateFloatBarState === 'function') updateFloatBarState(false)
}
