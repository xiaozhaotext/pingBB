const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const vm = require('node:vm')
const QRCode = require('qrcode')
const output = path.join(__dirname, '../dist/build/mp-weixin')
const calls = []
let slides = ['/static/festive-home/hero.jpg', '/static/festive-home/hero-test.jpg']
let version = 'v1', failed = false
const rects = []; let color
const uni = {
  request(options) {
    const url = new URL(options.url)
    assert.equal(url.origin, 'https://zhiyoumei.com.cn')
    assert.match(url.pathname, /^\/static\/festive-home\/(?:(hero-carousel|hero-captions|pick-captions|rebuy-captions|consume-captions)\.json|(pick|rebuy|consume)\.jpg)$/)
    if (url.pathname.endsWith('.jpg')) assert.equal(options.method,'HEAD')
    calls.push(url)
    if (failed) return options.fail({})
    options.success({ statusCode: 200, header: { ETag: version }, data: url.pathname.endsWith('hero-carousel.json') ? slides : [{text:version,visible:true}] })
  },
  createCanvasContext() { return {setFillStyle(value) {color=value},fillRect(x,y,w,h) {rects.push({x,y,w,h,color})},draw(_reserve,done) {done()} } },
}
function load(file) {
 const module={exports:{}}
 const vendor=new Proxy({index:uni,wx$1:uni},{get:(target,key)=>key in target?target[key]:QRCode})
 vm.runInNewContext(fs.readFileSync(path.join(output,file),'utf8'),{module,exports:module.exports,require:()=>vendor,uni,Date,Uint8Array,encodeURIComponent,parseInt})
 return module.exports
}
;(async()=>{
 const api=load('utils/miniHomePresentation.js')
 const first=await api.load(true)
 assert.equal(first.images.length,2)
 first.images.forEach(url=>assert.equal(new URL(url).origin,'https://zhiyoumei.com.cn'))
 version='v2';slides=['/static/festive-home/hero-changed.jpg'];const second=await api.load(true)
 assert.equal(calls.length,16);assert.equal(second.images.length,1);assert.match(second.images[0],/hero-changed.jpg\?v=v2$/)
 assert.equal(second.captions.hero[0].text,'v2');assert.equal(second.captions.pick[0].text,'v2');assert.match(second.columns.pick,/pick.jpg\?v=v2$/)
 failed=true;const offline=await api.load(true);assert.deepEqual(offline.images,second.images);assert.deepEqual(offline.columns,second.columns);assert.deepEqual(offline.captions,second.captions)
 failed=false;slides=[];assert.equal((await api.load(true)).images.length,0)
 for(const slot of ['rebuy','consume']) {
  const initial=await api.loadColumnImage(slot);version='updated-'+slot;
  const updated=await api.loadColumnImage(slot);
  assert.equal(new URL(updated).origin,'https://zhiyoumei.com.cn');assert.equal(new URL(updated).pathname,'/static/festive-home/'+slot+'.jpg');assert.notEqual(initial,updated);
 }
 const zone=fs.readFileSync(path.join(output,'components/ZonePage.js'),'utf8');assert(!zone.includes('`/static/festive-home/'));assert(zone.includes('loadColumnImage'));
 const qr=load('utils/invitationQr.js'),link='https://zhiyoumei.com.cn/#/pages/public/register?inviteCode=LOCALQRT'
 const previousEncoder=global.TextEncoder
 try {global.TextEncoder=undefined;await qr.drawInvitationQr(link,'test')} finally {global.TextEncoder=previousEncoder}
 assert.equal(rects[0].color,'#ffffff');assert(rects.filter(r=>r.color==='#000000').length>100)
 assert(rects.every(r=>r.x>=0&&r.y>=0&&r.x+r.w<=240&&r.y+r.h<=240))
 console.log('Built-package checks passed: valid request origins, refreshed carousel, empty/failure handling, native QR without TextEncoder.')
})().catch(error=>{console.error(error);process.exit(1)})
