let state={},photos=[],panel;
async function show(initial){
if(panel){panel.remove();panel=null;return}
const r=await fetch('/static/festive-home/hero-carousel.json?t='+Date.now());photos=await r.json();photos.push('/static/festive-home/pick.jpg','/static/festive-home/rebuy.jpg','/static/festive-home/consume.jpg');
try{const q=await fetch('/static/festive-home/hero-viewports.json?t='+Date.now());state=q.ok?await q.json():{}}catch{state={}}
panel=document.createElement('div');panel.style.cssText='position:fixed;inset:5vh 8vw;z-index:9999;background:white;padding:24px;overflow:auto;box-shadow:0 0 0 100vmax #0008;border-radius:12px';
const close=document.createElement('button');close.textContent='关闭';close.onclick=()=>{panel.remove();panel=null};panel.append(close);
const select=document.createElement('select');photos.forEach((url,i)=>select.add(new Option((url.endsWith('/pick.jpg')?'自选区':url.endsWith('/rebuy.jpg')?'复购区':url.endsWith('/consume.jpg')?'消费区':'首页第 '+(i+1)+' 张'),url)));select.style.cssText='margin:12px;padding:8px;min-width:180px';panel.append(select);
const tabs=document.createElement('div');tabs.style.cssText='display:flex;gap:10px;flex-wrap:wrap;margin:12px 0';
for(const [label,url] of [['首页 Banner',photos[0]],['自选区','/static/festive-home/pick.jpg'],['复购区','/static/festive-home/rebuy.jpg'],['消费区','/static/festive-home/consume.jpg']]){
const button=document.createElement('button');button.textContent=label;button.style.cssText='padding:8px 18px;border:1px solid #bb8a35;border-radius:6px;background:#fff8eb;color:#805b28;cursor:pointer';button.onclick=()=>{if(select.disabled)return;select.value=url;choose();};tabs.append(button);}
panel.append(tabs);
if(typeof initial==='string'&&photos.includes(initial))select.value=initial;


const preview=document.createElement('div');preview.style.cssText='position:relative;margin:16px auto;overflow:hidden;touch-action:none;max-width:100%;';
const image=document.createElement('img');image.style.cssText='display:block;max-width:100%;max-height:60vh;width:auto;height:auto;user-select:none';image.draggable=false;preview.append(image);
const box=document.createElement('div');box.style.cssText='position:absolute;border:2px solid white;box-shadow:0 0 0 2000px #0009;box-sizing:border-box;cursor:move;touch-action:none';
const handle=document.createElement('span');handle.style.cssText='position:absolute;right:-7px;bottom:-7px;width:16px;height:16px;background:white;border:1px solid #777;cursor:nwse-resize';box.append(handle);preview.append(box);panel.append(preview);
const note=document.createElement('p');note.textContent='拖动白框选取范围，拖动右下角调整大小。文字沿用统一设置。';panel.append(note);
let rect={x:0,y:0,w:100,h:50},ratio=3.5,drag,ready=false;
function paint(){Object.assign(box.style,{left:rect.x+'px',top:rect.y+'px',width:rect.w+'px',height:rect.h+'px'});}
function configure(){if(!image.naturalWidth||!image.naturalHeight)return;const scale=Math.min(1,(panel.clientWidth-48)/image.naturalWidth,window.innerHeight*.55/image.naturalHeight);const W=image.naturalWidth*scale,H=image.naturalHeight*scale;image.style.width=W+"px";image.style.height=H+"px";image.style.maxWidth="none";image.style.maxHeight="none";ready=true;save.disabled=false;box.style.display="block";preview.style.width=W+'px';preview.style.height=H+'px';ratio=select.value.endsWith('/pick.jpg')?2:select.value.endsWith('/rebuy.jpg')||select.value.endsWith('/consume.jpg')?1.84:3.5;
const maxW=Math.min(W,H*ratio),p=state[select.value]||{x:50,y:50,zoom:1};rect.w=maxW/p.zoom;rect.h=rect.w/ratio;rect.x=(W-rect.w)*p.x/100;rect.y=(H-rect.h)*p.y/100;paint();}
image.onload=configure;image.onerror=()=>{ready=false;save.disabled=true;note.textContent="图片加载失败，请重新选择后重试";};
function choose(){ready=false;save.disabled=true;box.style.display='none';preview.style.width='100%';preview.style.height='auto';image.style.width='auto';image.style.height='auto';image.src=select.value+'?edit='+Date.now();}select.onchange=choose;
box.onpointerdown=e=>{e.preventDefault();box.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,rect:{...rect},resize:e.target===handle};};
box.onpointermove=e=>{if(!drag)return;const W=image.clientWidth,H=image.clientHeight,dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(drag.resize){rect.w=Math.max(Math.min(W,H*ratio)/3,Math.min(W-rect.x,(H-rect.y)*ratio,drag.rect.w+dx));rect.h=rect.w/ratio;}else{rect.x=Math.max(0,Math.min(W-rect.w,drag.rect.x+dx));rect.y=Math.max(0,Math.min(H-rect.h,drag.rect.y+dy));}paint();};
box.onpointerup=()=>{drag=null;};box.onpointercancel=()=>{drag=null;};
function selected(){const W=image.clientWidth,H=image.clientHeight;return {x:W===rect.w?50:rect.x/(W-rect.w)*100,y:H===rect.h?50:rect.y/(H-rect.h)*100,zoom:Math.min(W,H*ratio)/rect.w};}
const save=document.createElement('button');save.textContent='保存当前图片范围';save.onclick=async()=>{if(!ready)return;const url=select.value,viewport=selected();save.disabled=true;select.disabled=true;try{const user=JSON.parse(localStorage.getItem('user')||'{}');const r=await fetch('/admin-api/p0/banner-viewports',{method:'PUT',headers:{'Content-Type':'application/json',Authorization:user.userInfo?.token||''},body:JSON.stringify({url,...viewport})});const data=await r.json();if(!r.ok||data.code!==200)throw Error(data.message||'保存失败');state[url]=viewport;alert('已保存当前图片范围，文字继续使用统一设置')}catch(e){alert(e.message)}finally{save.disabled=!ready;select.disabled=false}};panel.append(save);document.body.append(panel);if(photos.length)choose();
}
function install(){document.querySelectorAll('.column-images').forEach(root=>{if(root.querySelector('.viewport-editor-button'))return;const b=document.createElement('button');b.className='viewport-editor-button';b.textContent='框选栏目图片展示范围';b.style.cssText='margin:12px;padding:10px';b.onclick=()=>show();root.prepend(b)})}
new MutationObserver(install).observe(document.documentElement,{childList:true,subtree:true});install();
