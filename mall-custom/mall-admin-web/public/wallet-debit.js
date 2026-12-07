function openDebit(){
const dialog=document.createElement('dialog');dialog.style.cssText='width:min(420px,90vw);padding:24px;border:0;border-radius:10px';const title=document.createElement('h3');title.textContent='平台手动减款';dialog.append(title);
const fields={};for(const [key,label] of [['memberId','会员ID'],['amount','减款金额（元）'],['reason','减款原因（2至150字）']]){const row=document.createElement('label');row.textContent=label;row.style.cssText='display:block;margin:16px 0';const input=document.createElement(key==='reason'?'textarea':'input');input.style.cssText='display:block;width:100%;box-sizing:border-box;padding:8px;margin-top:6px';fields[key]=input;row.append(input);dialog.append(row)}
const hint=document.createElement('p');hint.textContent='从消费余额扣减，余额不足时不执行。记录管理员、原因和余额变动流水。';dialog.append(hint);
const status=document.createElement('p');status.style.color='#b33';dialog.append(status);
const close=document.createElement('button');close.textContent='取消';close.onclick=()=>dialog.close();dialog.append(close);
const submit=document.createElement('button');submit.textContent='确认减款';submit.style.marginLeft='12px';dialog.append(submit);
const requestId=crypto.randomUUID();let busy=false,confirmedPayload;
submit.onclick=async()=>{if(busy)return;const member=fields.memberId.value.trim(),amount=fields.amount.value.trim(),reason=fields.reason.value.trim();
if(!/^[1-9]\d*$/.test(member)||!/^(?:0|[1-9]\d{0,4})(?:\.\d{1,2})?$/.test(amount)||+amount<=0||+amount>50000||reason.length<2||reason.length>150){status.textContent='请填写有效会员ID、0.01至50000元金额及2至150字原因';return}
const payload=JSON.stringify({memberId:Number(member),amount,reason,requestId});if(confirmedPayload&&confirmedPayload!==payload){status.textContent='重试请保持原会员、金额和原因；修改请关闭后重新打开';return}
if(!confirm('确认扣减会员 '+member+' 的消费余额 ¥'+Number(amount).toFixed(2)+'？'))return;
busy=true;submit.disabled=true;close.disabled=true;confirmedPayload=payload;Object.values(fields).forEach(el=>el.disabled=true);
try{const saved=JSON.parse(localStorage.getItem('user')||'{}');const r=await fetch('/admin-api/p0/wallet/manual-debit',{method:'POST',headers:{'Content-Type':'application/json',Authorization:saved.userInfo?.token||''},body:payload});const data=await r.json();if(!r.ok||data.code!==200)throw Error(data.message||'减款失败');alert('减款成功，当前余额 ¥'+data.data.balance);dialog.close();location.reload()}
catch(e){status.textContent=e.message+'；重试沿用同一请求编号'}
finally{busy=false;submit.disabled=false;close.disabled=false}};
dialog.onclose=()=>dialog.remove();document.body.append(dialog);dialog.showModal();
}
function install(){document.querySelectorAll('main.wallet').forEach(root=>{if(root.querySelector('.wallet-debit-action'))return;const existing=Array.from(root.querySelectorAll('button')).find(x=>x.textContent.includes('给会员手动加款'));if(!existing)return;const button=existing.cloneNode(false);button.classList.add('wallet-debit-action');button.textContent='给会员手动减款';button.style.marginLeft='10px';button.onclick=openDebit;existing.after(button)});}
new MutationObserver(install).observe(document.documentElement,{childList:true,subtree:true});install();
