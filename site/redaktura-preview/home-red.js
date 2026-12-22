// Approval preview: all form submissions are intercepted before baseline handlers.
document.addEventListener('submit',e=>{
 if(!(e.target instanceof HTMLFormElement))return;e.preventDefault();e.stopImmediatePropagation();
 const form=e.target;let first=null;form.querySelectorAll('.demo-error').forEach(n=>n.remove());form.querySelector('.demo-status')?.remove();
 for(const field of form.querySelectorAll('input,textarea,select')){
 if(field.disabled||field.type==='hidden'||field.name==='website_hp'||(field.type==='radio'&&!field.required))continue;
 let invalid=field.required&&(field.type==='checkbox'?!field.checked:!field.value.trim());
 let message=field.type==='checkbox'?'Подтвердите согласие на обработку данных.':({name:'Укажите имя.',contact:'Укажите телефон или имя в Telegram.',brand_name:'Укажите название бренда.',activity:'Укажите товары или услуги.'}[field.name]||'Заполните это поле.');
 if(field.name==='contact'&&field.value.trim()&&!/^(?:@[A-Za-z0-9_]{5,32}|[+\d][\d\s()\-]{9,})$/.test(field.value.trim())){invalid=true;message='Укажите телефон с кодом страны или имя в Telegram в формате @username.';}
 if(field.type==='tel'&&!/^\+?[0-9]{10,15}$/.test(field.value.replace(/[\s()-]/g,''))){invalid=true;message='Укажите номер телефона с кодом страны.';}
 field.setAttribute('aria-invalid',String(!!invalid));if(invalid){first??=field;const err=document.createElement('p');err.className='demo-error';err.textContent=message;(field.type==='checkbox'?(field.closest('label')||field.parentElement):field).after(err);}
 }
 if(first){first.focus();return;}
 const status=document.createElement('p');status.className='demo-status';status.setAttribute('role','status');status.textContent='Поля заполнены верно. В демоверсии заявка не отправляется.';form.append(status);
},true);

document.addEventListener('DOMContentLoaded',()=>{
 const modal=document.querySelector('#check-modal');
 if(!modal)return;
 const mobileToggle=document.querySelector('#mobile-menu-toggle');
 const mobilePanel=document.querySelector('#mobile-nav-panel');
 mobilePanel?.addEventListener('click',e=>{
  const link=e.target.closest('a');
  if(!link||!mobilePanel.contains(link))return;
  mobilePanel.hidden=true;
  mobileToggle?.setAttribute('aria-expanded','false');
  mobileToggle?.setAttribute('aria-label','Открыть меню навигации');
 });
 const cbTargets=[document.querySelector('header nav[aria-label="Основная навигация"]'),mobileToggle?.parentElement];
 if(!document.querySelector('button[data-callback]')){
  const cbStyle=document.createElement('style');cbStyle.textContent='#site-header button[data-callback]{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px;padding:0 6px!important;border:0;cursor:pointer;background:transparent;color:#ffc46b!important;font-size:14px;font-weight:500;line-height:1;white-space:nowrap;text-decoration:none;transition:color .2s}#site-header button[data-callback]:hover{color:#ffe0a6!important}#site-header button[data-callback]:focus-visible{outline:2px solid #ffc46b;outline-offset:3px}[data-callback-mobile]{display:none!important}@media(max-width:1023px){[data-callback-mobile]{display:inline-flex!important}}';document.head.append(cbStyle);
  cbTargets.forEach((target,i)=>{if(!target)return;const a=document.createElement('button');a.type='button';a.dataset.openCheckModal='';a.textContent='Заказать звонок';a.dataset.callback='';if(i)a.dataset.callbackMobile='';if(i&&mobileToggle)target.insertBefore(a,mobileToggle);else target.append(a);});
 }
 const check=modal.querySelector('#proto-brand-check');
 const consult=modal.querySelector('#modal-lead-form');
 const mTitle=modal.querySelector('#check-modal-title');
 const mDesc=modal.querySelector('#check-modal-description');
 const autoGrow=el=>{if(!el)return;el.style.height='auto';const h=Math.min(Math.max(el.scrollHeight+2,104),420);el.style.height=h+'px';el.style.overflowY=el.scrollHeight>420?'auto':'hidden';};
 const clearState=form=>{if(!form)return;form.querySelectorAll('.demo-error').forEach(n=>n.remove());form.querySelector('.demo-status')?.remove();form.querySelectorAll('[aria-invalid]').forEach(f=>f.setAttribute('aria-invalid','false'));};
 const consultTitle=mTitle?.textContent||'Обсудить задачу со специалистом';
 const consultDesc=mDesc?.textContent||'';
 const checkTitle=check?.querySelector('h2')?.textContent||'Проверить название до подачи заявки';
 const checkDesc=check?.querySelector('h2 + p')?.textContent||'';
 if(consult){const n=consult.querySelector('#modal-lead-form-name');if(n&&!n.placeholder)n.placeholder='Как к вам обращаться';const c=consult.querySelector('#modal-lead-form-contact');if(c&&!c.placeholder)c.placeholder='Телефон или @username';}
 if(check)check.hidden=true;
 if(consult)consult.hidden=false;

 const openCheck=()=>{
  if(!modal.open)modal.showModal();
  clearState(check);clearState(consult);
  if(check)check.hidden=false;
  if(consult)consult.hidden=true;
  if(mTitle)mTitle.textContent=checkTitle;
  if(mDesc)mDesc.textContent=checkDesc;
  setTimeout(()=>{modal.scrollTop=0;check?.querySelector('#proto-brand-input')?.focus({preventScroll:true});},20);
 };
 const topics={
  'Товарный знак':['Регистрация товарного знака','Какое название хотите зарегистрировать? Для каких товаров или услуг?'],
  'Патентование':['Обсудить разработку','Что вы разработали? Не раскрывайте технические подробности.'],
  'ПО / Реестр Минцифры':['Регистрация программы','Нужно свидетельство Роспатента или запись в реестре российского ПО?'],
  'Договор / Франшиза':['Обсудить договор','Какие права вы хотите передать и на каких условиях?'],
  'Спор / Маркетплейсы':['Расскажите о споре','Что произошло? До какого числа нужно ответить?']
 };
 const area=consult.querySelector('#modal-lead-form-task');
 const refreshTopic=(direction,price=false)=>{
  const [title,hint]=topics[direction]||[consultTitle,'Что хотите защитить и к какому сроку?'];
  if(mTitle)mTitle.textContent=price?'Расчёт стоимости услуг бюро':title;
  area.placeholder=price?'Укажите название, товары или услуги и номер заявки, если он есть.':hint;
 };
 consult.addEventListener('change',e=>{if(e.target.name==='direction')refreshTopic(e.target.value);});
 let lastDirection=null;
 const openConsult=(direction,callback=false,price=false)=>{
  const contact=consult.querySelector('#modal-lead-form-contact');
  contact.type=callback?'tel':'text';
  contact.labels[0].firstChild.textContent=callback?'Телефон ':'Телефон или Telegram ';
  contact.placeholder=callback?'+7 (___) ___-__-__':'Телефон или @username';
  consult.querySelector('fieldset fieldset').hidden=callback;
  consult.querySelector('#modal-lead-form-task').parentElement.hidden=callback;
  if(!modal.open)modal.showModal();
  clearState(check);clearState(consult);
  if(check)check.hidden=true;
  if(consult)consult.hidden=false;
  // Keep the draft and manual topic on re-entry; a different service or calculator changes only the topic.
  if(direction){
   const radio=[...consult.querySelectorAll('[name=direction]')].find(x=>x.value===direction);
   if(radio&&(price||direction!==lastDirection))radio.checked=true;
   lastDirection=direction;
  }
  refreshTopic(consult.querySelector('input[name="direction"]:checked')?.value,price);
  if(callback&&mTitle)mTitle.textContent='Заказать звонок';
  if(mDesc)mDesc.textContent=consultDesc;
  if(area&&!callback)autoGrow(area);
  setTimeout(()=>{modal.scrollTop=0;(callback?contact:area)?.focus({preventScroll:true});},20);
 };
 const openAction=(el)=>{
  if(el.hasAttribute('data-callback'))return openConsult(null,true);
  if(el.dataset.action==='check'||el.closest('header')||el.classList.contains('hero-actions')||el.closest('.hero-actions')||el.hasAttribute('data-focus-brand'))openCheck();
  else openConsult(el.dataset.direction);
 };

 document.addEventListener('click',e=>{
  const checkLink=e.target.closest('[data-focus-brand]');
  if(checkLink){e.preventDefault();e.stopImmediatePropagation();openCheck();return;}
  const opener=e.target.closest('[data-open-check-modal]');
  if(opener){e.preventDefault();e.stopImmediatePropagation();openAction(opener);return;}
  const cardButton=e.target.closest('.red-card button');
   if(cardButton){e.preventDefault();e.stopImmediatePropagation();openAction(cardButton);return;}
   const calcOpener=e.target.closest('#rc-discuss');
   if(calcOpener){
    // Calculator keeps its own math/summary handler; switch to the consultation form first
    // so a previously opened brand-check form can never capture the calculation.
    openConsult('Товарный знак',false,true);
    setTimeout(()=>{const a=consult?.querySelector('#modal-lead-form-task');if(a)autoGrow(a);},90);
   }
   const close=e.target.closest('[data-close-modal]');
  if(close){e.preventDefault();modal.close();return;}
 },true);

 modal.addEventListener('input',e=>{
  if(e.target instanceof HTMLTextAreaElement)autoGrow(e.target);
 });
 modal.addEventListener('click',e=>{
  if(e.target===modal){
   const r=modal.getBoundingClientRect();
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  }
 });

 // Restore the existing entry-card material and restrained pointer tilt; never on touch.
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const fine=matchMedia('(hover: hover) and (pointer: fine)');
 document.querySelectorAll('.premium-entry').forEach(surface=>{
  const reset=()=>{surface.style.removeProperty('--entry-rx');surface.style.removeProperty('--entry-ry');};
  surface.addEventListener('pointermove',e=>{
   if(motion.matches||!fine.matches||e.pointerType==='touch')return reset();
   const r=surface.getBoundingClientRect();const max=surface.classList.contains('premium-entry')?1.6:.45;
   surface.style.setProperty('--entry-rx',((.5-(e.clientY-r.top)/r.height)*max*2).toFixed(2)+'deg');
   surface.style.setProperty('--entry-ry',(((e.clientX-r.left)/r.width-.5)*max*2).toFixed(2)+'deg');
  });
  surface.addEventListener('pointerleave',reset);motion.addEventListener('change',reset);modal.addEventListener('close',reset);
 });
 // The preview now has multiple routes; the logo must always return to its own root.
 document.querySelectorAll('header a[data-brand-variant="header"],header a[href="http://127.0.0.1:4324/"]').forEach(a=>a.href='/redaktura-preview/');
});
