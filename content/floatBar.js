const FLOAT_BAR_ID = 'ctai-float-bar'
const FLOAT_BAR_COLLAPSED = 'ctai-float-bar--collapsed'

function createFloatBar() {
  if (document.getElementById(FLOAT_BAR_ID)) return

  const bar = document.createElement('div')
  bar.id = FLOAT_BAR_ID
  bar.className = 'ctai-float-bar'
  bar.innerHTML = `
    <button type="button" class="ctai-float-bar__btn ctai-float-bar__btn--translate" title="整页翻译">
      <span class="ctai-float-bar__icon">🌐</span>
      <span class="ctai-float-bar__label">整页翻译</span>
    </button>
    <button type="button" class="ctai-float-bar__btn ctai-float-bar__btn--restore" title="恢复原文" style="display:none">
      <span class="ctai-float-bar__icon">↩</span>
      <span class="ctai-float-bar__label">恢复原文</span>
    </button>
    <button type="button" class="ctai-float-bar__toggle" title="收起/展开" aria-label="收起">◀</button>
  `

  const translateBtn = bar.querySelector('.ctai-float-bar__btn--translate')
  const restoreBtn = bar.querySelector('.ctai-float-bar__btn--restore')
  const toggleBtn = bar.querySelector('.ctai-float-bar__toggle')

  translateBtn.addEventListener('click', () => {
    translatePage()
  })

  restoreBtn.addEventListener('click', () => {
    restorePage()
  })

  toggleBtn.addEventListener('click', () => {
    bar.classList.toggle(FLOAT_BAR_COLLAPSED)
    toggleBtn.setAttribute('aria-label', bar.classList.contains(FLOAT_BAR_COLLAPSED) ? '展开' : '收起')
    toggleBtn.textContent = bar.classList.contains(FLOAT_BAR_COLLAPSED) ? '▶' : '◀'
  })

  document.body.appendChild(bar)
  return bar
}

function updateFloatBarState(isTranslated) {
  const bar = document.getElementById(FLOAT_BAR_ID)
  if (!bar) return
  const translateBtn = bar.querySelector('.ctai-float-bar__btn--translate')
  const restoreBtn = bar.querySelector('.ctai-float-bar__btn--restore')
  if (isTranslated) {
    translateBtn.style.display = 'none'
    restoreBtn.style.display = ''
  } else {
    translateBtn.style.display = ''
    restoreBtn.style.display = 'none'
  }
}

function showFloatBarProgress(percent, text) {
  let progress = document.getElementById('ctai-float-progress')
  if (!progress) {
    progress = document.createElement('div')
    progress.id = 'ctai-float-progress'
    progress.className = 'ctai-float-progress'
    progress.innerHTML = `
      <div class="ctai-float-progress__bar">
        <div class="ctai-float-progress__fill"></div>
      </div>
      <span class="ctai-float-progress__text"></span>
    `
    document.body.appendChild(progress)
  }
  const fill = progress.querySelector('.ctai-float-progress__fill')
  const textEl = progress.querySelector('.ctai-float-progress__text')
  fill.style.width = `${percent}%`
  textEl.textContent = text || `${Math.round(percent)}%`
  progress.classList.add('ctai-float-progress--visible')
}

function hideFloatBarProgress() {
  const progress = document.getElementById('ctai-float-progress')
  if (progress) {
    progress.classList.remove('ctai-float-progress--visible')
  }
}
