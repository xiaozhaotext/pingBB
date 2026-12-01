const slots = ['hero', 'pick', 'rebuy', 'consume']
const selectors = ['.travel-hero', '.brand-zone', '.rebuy-zone', '.consume-zone']
const groups = [
  ['.travel-hero-title', '.travel-hero-sub'],
  ['.zone-eyebrow', '.home-zone-title', '.home-zone-caption'],
  ['.home-zone-title', '.home-zone-caption'],
  ['.home-zone-title', '.home-zone-caption'],
]
const fonts = {
  song: '"Songti SC","Noto Serif SC",serif',
  hei: '"PingFang SC","Microsoft YaHei",sans-serif',
  kai: '"STKaiti","KaiTi",serif',
  classic: 'Georgia,"Songti SC",serif',
}
const effects = {
  shadow: '0 2px 8px #172d3b99',
  glow: '0 0 8px #fff, 0 2px 14px #fff9',
  outline: '1px 1px 0 #24372f,-1px -1px 0 #24372f,1px -1px 0 #24372f,-1px 1px 0 #24372f',
  none: 'none',
}
const processed = new WeakMap()
const captionData = {}
const imageVersions = {}
const pageTextDefaults = {
  pickHeading: '自选区旅游活动',
  pickItemSub: '查看活动规则与旅游正品',
  consumeRouteTitle: '旅游路线',
  consumeRouteDescription: '选一个主题，开启你的旅程',
}
let pageText = { ...pageTextDefaults }
let pageTextLoaded = false
let pageTextRequestedAt = 0
let pageTextLoading = false
function applyPageText() {
  const targets = [
    ['.consume-page .zone-title', pageText.consumeRouteTitle],
    ['.consume-page .zone-desc', pageText.consumeRouteDescription],
  ]
  for (const [selector, value] of targets) {
    for (const element of document.querySelectorAll(selector)) {
      if (element.textContent !== value) element.textContent = value
    }
  }
  const heading = document.querySelector('.zone-home .home-product-heading')
  const title = heading?.firstElementChild?.firstElementChild
  if (title && title.textContent !== pageText.pickHeading) title.textContent = pageText.pickHeading
  for (let section = heading?.nextElementSibling; section && !section.classList.contains('home-product-heading'); section = section.nextElementSibling) {
    for (const element of section.querySelectorAll('.home-product-sub')) {
      if (element.textContent !== pageText.pickItemSub) element.textContent = pageText.pickItemSub
    }
  }
}
function refreshPageText() {
  if (pageTextLoaded) applyPageText()
  if (pageTextLoading || Date.now() - pageTextRequestedAt < 15000) return
  pageTextRequestedAt = Date.now()
  pageTextLoading = true
  fetch('/static/festive-home/home-copy.json?t=' + pageTextRequestedAt, { cache: 'no-store' })
    .then(response => response.ok ? response.json() : null)
    .then(data => {
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        for (const key of Object.keys(pageTextDefaults)) {
          const value = data[key]
          if (typeof value === 'string' && value.trim() && value === value.trim() &&
              [...value].length <= 80 && !/[\x00-\x1f]/.test(value)) pageText[key] = value
        }
        pageTextLoaded = true
        applyPageText()
      }
    })
    .catch(() => {})
    .finally(() => { pageTextLoading = false })
}
function applyStyle(element, caption) {
  Object.assign(element.style, {
    position: 'absolute', left: caption.x + '%', top: caption.y + '%',
    maxWidth: (100 - caption.x) + '%', margin: '0', color: caption.color,
    fontSize: caption.size + 'px', fontWeight: caption.bold ? '700' : '400',
    fontFamily: fonts[caption.font] || fonts.song,
    letterSpacing: (caption.spacing ?? 0) + 'px',
    textShadow: effects[caption.effect] || effects.shadow,
    lineHeight: '1.2', overflowWrap: 'anywhere',
    display: caption.visible !== false ? 'block' : 'none',
  })
}

function applyCaptions() {
  refreshPageText()
  slots.forEach((slot,index) => {
    const card = document.querySelector('.zone-home ' + selectors[index]), rows = captionData[slot]
    if (!card || !Array.isArray(rows)) return
    const key = JSON.stringify(rows)
    if (processed.get(card) === key) return
    processed.set(card,key)
    groups[index].concat(['.zone-arrow']).forEach(selector => card.querySelectorAll(selector).forEach(el => el.style.setProperty('display','none','important')))
    card.querySelectorAll('.shared-column-caption').forEach(el => el.remove())
    rows.slice(0,8).forEach(row => {
      if (!row || row.visible === false || typeof row.text !== 'string') return
      const el = document.createElement('span');el.className='shared-column-caption';el.textContent=row.text
      applyStyle(el,row);el.style.zIndex='3';el.style.pointerEvents='none';card.appendChild(el)
    })
  })
  for (const slot of ['pick','rebuy','consume']) {
    const card = document.querySelector('.zone-home '+selectors[slots.indexOf(slot)]), image = card?.querySelector('img.column-photo')
    if (!image || !imageVersions[slot]) continue
    const next = '/static/festive-home/'+slot+'.jpg?v='+encodeURIComponent(imageVersions[slot])
    if (image.getAttribute('src') !== next) image.setAttribute('src',next)
  }
}
let loading = false
async function refresh() {
  if (loading || document.hidden) return
  loading=true
  try {
    await Promise.all([
      ...slots.map(async slot => {
        try { const r=await fetch('/static/festive-home/'+slot+'-captions.json?t='+Date.now(),{cache:'no-store'});if(r.ok){const rows=await r.json();if(Array.isArray(rows))captionData[slot]=rows} } catch {}
      }),
      ...['pick','rebuy','consume'].map(async slot => {
        try { const r=await fetch('/static/festive-home/'+slot+'.jpg?t='+Date.now(),{method:'HEAD',cache:'no-store'});if(r.ok){const v=r.headers.get('etag')||r.headers.get('last-modified');if(v)imageVersions[slot]=v} } catch {}
      })
    ])
    applyCaptions()
  } finally { loading=false }
}
new MutationObserver(applyCaptions).observe(document.body,{subtree:true,childList:true})
window.addEventListener('pageshow',refresh)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
setInterval(refresh,15000)
refresh()
