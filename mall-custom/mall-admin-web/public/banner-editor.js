let panel;
function auth(){try{return JSON.parse(localStorage.getItem('user')||'{}').userInfo?.token||''}catch{return ''}}
async function request(url,options={}){const r=await fetch(url,{...options,headers:{Authorization:auth(),...(options.headers||{})}});const body=await r.json();if(!r.ok||body.code!==200)throw Error(body.message||'请求失败');return body.data}
async function show(){
 if(panel){panel.remove();panel=null;return}
 panel=document.createElement('div');panel.className='free-crop-editor';panel.style.cssText='position:fixed;inset:4vh 5vw;z-index:9999;background:white;padding:24px;overflow:auto;box-shadow:0 0 0 100vmax #0008;border-radius:12px';document.body.append(panel);
 const bar=document.createElement('div');bar.style.cssText='display:flex;align-items:center;flex-wrap:wrap;gap:12px';panel.append(bar);
 const close=document.createElement('button');close.textContent='关闭';close.onclick=()=>{panel.remove();panel=null};bar.append(close);
 const select=document.createElement('select');select.setAttribute('aria-label','选择栏目图片');select.style.cssText='padding:8px;min-width:160px';bar.append(select);
 const ratios=document.createElement('select');ratios.setAttribute('aria-label','裁剪比例');for(const [label,value]of [['首页横幅 3.5:1',3.5],['小程序横幅 1.6:1',1.6],['自选区 2:1',2],['复购/消费区 1.84:1',1.84],['自由比例',0]])ratios.add(new Option(label,String(value)));bar.append(ratios);
 const fit=document.createElement('button');fit.textContent='完整图片 / 重置范围';bar.append(fit);
 const zoom=document.createElement('input');zoom.type='range';zoom.min='0.25';zoom.max='2';zoom.step='0.01';zoom.value='1';zoom.setAttribute('aria-label','预览图片大小');bar.append(zoom);
 const tabs=document.createElement('div');tabs.style.cssText='display:flex;gap:10px;flex-wrap:wrap;margin:12px 0';panel.append(tabs);
 const preview=document.createElement('div');preview.className='free-crop-stage';preview.style.cssText='position:relative;margin:16px auto;overflow:hidden;touch-action:none;max-width:1100px;width:100%;height:min(56vh,540px);min-height:280px;background:#fff;border:1px solid #b7b7b7;box-sizing:border-box';panel.append(preview);
 const image=document.createElement('img');image.style.cssText='position:absolute;display:block;max-width:none;max-height:none;user-select:none;pointer-events:none';image.draggable=false;preview.append(image);
 const box=document.createElement('div');box.className='free-crop-box';box.style.cssText='position:absolute;border:2px solid #e85b36;box-shadow:0 0 0 2000px #0007;box-sizing:border-box;cursor:move;touch-action:none';preview.append(box);
 const handle=document.createElement('span');handle.style.cssText='position:absolute;right:-6px;bottom:-6px;width:16px;height:16px;background:#e85b36;border:2px solid white;cursor:nwse-resize';box.append(handle);
 const note=document.createElement('p');note.textContent='拖动裁剪框或右下角调整范围，可超出原图；超出部分保存为白色。调整预览大小可留出更多画布空间。保存后 H5 和小程序共用同一张图片，重新打开可从原图继续调整。';panel.append(note);
 const status=document.createElement('p');status.setAttribute('role','status');panel.append(status);
 const save=document.createElement('button');save.textContent='保存裁剪图片';save.disabled=true;panel.append(save);
 let rect={x:0,y:0,w:100,h:50},picture={x:0,y:0,w:100,h:50},drag,ready=false,version='',sequence=0,busy=false;
 function paint(){Object.assign(box.style,{left:rect.x+'px',top:rect.y+'px',width:rect.w+'px',height:rect.h+'px'});}
 function configure(){if(!image.naturalWidth||!preview.clientWidth)return;const W=preview.clientWidth,H=preview.clientHeight,ratio=Number(ratios.value)||image.naturalWidth/image.naturalHeight;
  const base=Math.min(W*.65/image.naturalWidth,H*.65/image.naturalHeight,W*.88/(image.naturalHeight*ratio),H*.88*ratio/image.naturalWidth);
  const scale=base*Number(zoom.value);picture.w=image.naturalWidth*scale;picture.h=image.naturalHeight*scale;picture.x=(W-picture.w)/2;picture.y=(H-picture.h)/2;
  Object.assign(image.style,{left:picture.x+'px',top:picture.y+'px',width:picture.w+'px',height:picture.h+'px'});
  rect.w=Math.min(W*.9,Math.max(picture.w,picture.h*ratio));rect.h=rect.w/ratio;if(rect.h>H*.9){rect.h=H*.9;rect.w=rect.h*ratio}rect.x=(W-rect.w)/2;rect.y=(H-rect.h)/2;paint();box.style.display='block';
 }
 function setBusy(value){busy=value;select.disabled=value;ratios.disabled=value;fit.disabled=value;zoom.disabled=value;save.disabled=value||!ready}
 async function choose(){const current=++sequence;ready=false;setBusy(true);box.style.display='none';status.textContent='正在读取原图…';const url=select.value;try{
   const data=await request('/admin-api/p0/banner-viewports/source?url='+encodeURIComponent(url));if(current!==sequence||!panel)return;version=data.version;
   await new Promise((ok,bad)=>{image.onload=ok;image.onerror=()=>bad(Error('原图加载失败'));image.src=data.dataUrl});if(current!==sequence||!panel)return;
   zoom.value='1';configure();ready=true;status.textContent='白色区域可以包含在裁剪框内；保存后会保留原图备份。';
  }catch(e){status.textContent=e.message}finally{if(current===sequence)setBusy(false)}
 }
 ratios.onchange=()=>{zoom.value='1';configure()};fit.onclick=()=>{zoom.value='1';configure()};zoom.oninput=configure;select.onchange=()=>{ratios.value=select.value.endsWith('/pick.jpg')?'2':/\/(rebuy|consume)\.jpg$/.test(select.value)?'1.84':'3.5';choose()};
 box.onpointerdown=e=>{if(busy||!ready)return;e.preventDefault();box.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,rect:{...rect},resize:e.target===handle}};
 box.onpointermove=e=>{if(!drag)return;const W=preview.clientWidth,H=preview.clientHeight,dx=e.clientX-drag.x,dy=e.clientY-drag.y,ratio=Number(ratios.value);
  if(drag.resize){if(ratio){rect.w=Math.max(24,Math.min(W-rect.x,(H-rect.y)*ratio,drag.rect.w+dx));rect.h=rect.w/ratio}else{rect.w=Math.max(24,Math.min(W-rect.x,drag.rect.w+dx));rect.h=Math.max(24,Math.min(H-rect.y,drag.rect.h+dy))}}
  else{rect.x=Math.max(0,Math.min(W-rect.w,drag.rect.x+dx));rect.y=Math.max(0,Math.min(H-rect.h,drag.rect.y+dy))}paint();
 };box.onpointerup=()=>{drag=null};box.onpointercancel=()=>{drag=null};
 save.onclick=async()=>{if(!ready||busy)return;const payload={url:select.value,x:(rect.x-picture.x)/picture.w,y:(rect.y-picture.y)/picture.h,width:rect.w/picture.w,height:rect.h/picture.h,version};
  if(payload.x>=1||payload.y>=1||payload.x+payload.width<=0||payload.y+payload.height<=0){status.textContent='裁剪范围需要包含一部分原图，请把框移回图片附近。';return}
  setBusy(true);status.textContent='正在保存…';try{await request('/admin-api/p0/banner-viewports/crop',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
   const url=select.value;document.querySelectorAll('.column-images img').forEach(el=>{if(new URL(el.src,location.href).pathname===url)el.src=url+'?v='+Date.now()});status.textContent='裁剪已保存，原图外的区域已填充为白色。';
   const data=await request('/admin-api/p0/banner-viewports/source?url='+encodeURIComponent(url));version=data.version;
  }catch(e){status.textContent=e.message}finally{setBusy(false)}
 };
 try{const response=await fetch('/static/festive-home/hero-carousel.json?t='+Date.now(),{cache:'no-store'});if(!response.ok)throw Error('轮播清单读取失败');const rows=await response.json();const photos=[...(Array.isArray(rows)?rows:[]),'/static/festive-home/pick.jpg','/static/festive-home/rebuy.jpg','/static/festive-home/consume.jpg'];
  photos.forEach((url,i)=>select.add(new Option(url.endsWith('/pick.jpg')?'自选区':url.endsWith('/rebuy.jpg')?'复购区':url.endsWith('/consume.jpg')?'消费区':'首页第 '+(i+1)+' 张',url)));
  for(const[label,url]of [['首页 Banner',photos[0]],['自选区','/static/festive-home/pick.jpg'],['复购区','/static/festive-home/rebuy.jpg'],['消费区','/static/festive-home/consume.jpg']]){const button=document.createElement('button');button.textContent=label;button.onclick=()=>{if(busy)return;select.value=url;select.onchange()};tabs.append(button)}
  await choose();
 }catch(e){status.textContent=e.message}
}
function install(){document.querySelectorAll('.column-images').forEach(root=>{if(root.querySelector('.viewport-editor-button'))return;const b=document.createElement('button');b.className='viewport-editor-button';b.textContent='自由裁剪栏目图片（支持白色补边）';b.style.cssText='margin:12px;padding:10px';b.onclick=show;root.prepend(b)})}
new MutationObserver(install).observe(document.documentElement,{childList:true,subtree:true});install();
