const MYMEMORY_URL = 'https://api.mymemory.translated.net/get'
const MAX_CHUNK_BYTES = 400

const LANG_MAP = {
  'zh-CN': 'zh',
  'zh-TW': 'zh',
  en: 'en',
  ja: 'ja',
  ko: 'ko',
  fr: 'fr',
  de: 'de',
  es: 'es',
  it: 'it',
  pt: 'pt',
  ru: 'ru',
  ar: 'ar'
}

function toMyMemoryLang(lang) {
  return LANG_MAP[lang] || lang.split('-')[0] || 'en'
}

function splitByByteLimit(str, maxBytes) {
  const chunks = []
  let current = ''
  let currentBytes = 0
  for (let i = 0; i < str.length; i++) {
    const char = str[i]
    const charBytes = new TextEncoder().encode(char).length
    if (currentBytes + charBytes > maxBytes && current.length > 0) {
      chunks.push(current)
      current = ''
      currentBytes = 0
    }
    current += char
    currentBytes += charBytes
  }
  if (current.length > 0) chunks.push(current)
  return chunks.length > 0 ? chunks : [str]
}

async function translateText(text, sourceLang, targetLang) {
  if (!text || !text.trim()) {
    return { success: false, result: '', error: 'Empty text' }
  }

  const sl = sourceLang === 'auto' ? 'en' : toMyMemoryLang(sourceLang)
  const tl = toMyMemoryLang(targetLang || 'zh-CN')
  const langpair = `${sl}|${tl}`
  const textChunks = splitByByteLimit(text.trim(), MAX_CHUNK_BYTES)
  const results = []

  try {
    for (const chunk of textChunks) {
      const params = new URLSearchParams({
        q: chunk,
        langpair
      })
      const response = await fetch(`${MYMEMORY_URL}?${params.toString()}`)
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }
      const data = await response.json()
      if (data.responseStatus !== 200 || !data.responseData) {
        throw new Error(data.responseDetails || 'Invalid response')
      }
      results.push(data.responseData.translatedText || '')
    }
    return { success: true, result: results.join('') }
  } catch (err) {
    return {
      success: false,
      result: '',
      error: err.message || 'Translation failed'
    }
  }
}

chrome.commands.onCommand.addListener((command) => {
  if (command === 'translate-page') {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]?.id) {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'translatePage' })
      }
    })
  }
})

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.action === 'translate') {
    const { text, sourceLang, targetLang } = message
    translateText(text, sourceLang, targetLang).then(sendResponse)
    return true
  }
  if (message.action === 'translateBatch') {
    const { texts, sourceLang, targetLang } = message
    const CONCURRENCY = 5
    const results = []
    let index = 0

    const runBatch = async () => {
      const batch = []
      while (index < texts.length && batch.length < CONCURRENCY) {
        const i = index
        index += 1
        batch.push(
          translateText(texts[i], sourceLang, targetLang).then((res) => ({
            index: i,
            ...res
          }))
        )
      }
      return Promise.all(batch)
    }

    const processAll = async () => {
      while (index < texts.length) {
        const batchResults = await runBatch()
        results.push(...batchResults)
      }
      results.sort((a, b) => a.index - b.index)
      return results.map((r, i) => (r.success ? r.result : texts[i]))
    }

    processAll().then(sendResponse)
    return true
  }
})
