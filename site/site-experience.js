// Local candidate: a single form system. Never submit preview data to a backend.
document.addEventListener('DOMContentLoaded',()=>{
 const modal=document.querySelector('#check-modal');
 const directionByRoute={'tovarnye-znaki':'Товарный знак','patentovanie':'Патентование','programmy-evm-i-reestr-po':'ПО / Реестр Минцифры','dogovory-i-franshiza':'Договор / Франшиза','zashchita-i-spory':'Спор / Маркетплейсы','tseny-i-poshliny':'Товарный знак'};
 const route=location.pathname.split('/').filter(Boolean)[0]||'';
 let lastOpener=null;
 document.querySelectorAll('a[href^="tel:"]').forEach(a=>{const digits=a.textContent.replace(/\D/g,'');if(digits.length===11)a.href='tel:+'+digits;});
 document.querySelectorAll('header [data-open-check-modal]').forEach(e=>{e.dataset.action='check';e.setAttribute('aria-haspopup','dialog');e.setAttribute('aria-controls','check-modal');});
 document.querySelectorAll('main a').forEach(a=>{
  const text=a.textContent.trim();
  if(/^Проверить (название|обозначение)/i.test(text)){a.dataset.openCheckModal='';a.dataset.action='check';}
  else if(/^Обсудить (ситуацию|разработку|дизайн|оформление ПО|договор|спор)/i.test(text)){
   const service=a.closest('[id^="desk-panel-"],[id^="mob-acc-panel-"]')?.id||'';
   const match=Object.entries({marketplaces:'Спор / Маркетплейсы',invention:'Патентование',design:'Патентование',software:'ПО / Реестр Минцифры',franchise:'Договор / Франшиза',disputes:'Спор / Маркетплейсы'}).find(([key])=>service.endsWith(key));
   a.dataset.openCheckModal='';a.dataset.direction=match?.[1]||directionByRoute[route]||'';a.dataset.task=text;
  }
 });
 // Drafts stay in the existing form DOM while the dialog is closed; do not persist personal data in browser storage.
 document.addEventListener('click',e=>{
  const trigger=e.target.closest('[data-open-check-modal],#rc-discuss');if(!trigger)return;
  lastOpener=trigger;
  if(trigger.closest('header')||/^Проверить (название|обозначение)/i.test(trigger.textContent.trim()))trigger.dataset.action='check';
  if(trigger.closest('main')&&!trigger.dataset.direction&&directionByRoute[route])trigger.dataset.direction=directionByRoute[route];
 },true);
 modal?.addEventListener('close',()=>lastOpener?.focus());
 modal?.querySelectorAll('input,textarea').forEach(e=>{
  if(e.name==='contact'&&!e.placeholder)e.placeholder='Телефон или @username';
  if(e.tagName==='TEXTAREA')e.rows=4;
 });
 // Show the real privacy page without unloading the partially completed form.
 modal?.addEventListener('click',e=>{
  const link=e.target.closest('a[href="/privacy/"]');
  if(!link||!modal.open||e.defaultPrevented)return;
  e.preventDefault();
  const policy=document.createElement('dialog');
  policy.setAttribute('aria-label','Политика обработки персональных данных');
  policy.style.cssText='display:flex;flex-direction:column;width:min(960px,96vw);height:min(820px,92dvh);max-width:96vw;max-height:92dvh;padding:0;border:1px solid #6f737b;border-radius:12px;background:#0e1117;color:#fff;overflow:hidden';
  const bar=document.createElement('div');
  bar.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#171b22';
  const title=document.createElement('strong');title.textContent='Политика обработки персональных данных';
  const close=document.createElement('button');close.type='button';close.textContent='Вернуться к форме';close.style.cssText='cursor:pointer;padding:10px 14px;border:1px solid #fff;border-radius:6px;color:#fff;background:#9e1b1e';
  const frame=document.createElement('iframe');frame.title='Политика обработки персональных данных';frame.src=link.href;frame.style.cssText='display:block;width:100%;flex:1;min-height:0;border:0;background:#0e1117';
  bar.append(title,close);policy.append(bar,frame);document.body.append(policy);
  close.addEventListener('click',()=>policy.close());
  policy.addEventListener('close',()=>{policy.remove();link.focus();},{once:true});
  policy.showModal();close.focus();
 });
 const notice=document.querySelector('.site-preview-note');
 if(notice){notice.style.position='static';notice.style.inset='auto';notice.style.maxWidth='none';notice.style.margin='0';notice.style.borderRadius='0';notice.setAttribute('role','note');}
});
