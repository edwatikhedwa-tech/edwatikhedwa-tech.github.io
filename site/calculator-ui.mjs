import {calculateTrademarkBudget,formatRub} from './calculator.mjs';
const $=s=>document.querySelector(s);
const MAX_CLASSES=45;
function clampClasses(v){const n=Math.floor(Number(v));return Number.isFinite(n)?Math.max(1,Math.min(MAX_CLASSES,n)):1;}
function clampExtra(v){const n=Math.floor(Number(v));return Number.isFinite(n)?Math.max(0,n):0;}
function state(){return {designationType:$('#rc-type').value,classesCount:clampClasses($('#rc-classes').value),extraItemsCount:clampExtra($('#rc-extra').value),speed:$('#rc-speed').value,certificateFormat:$('#rc-cert').value};}
function update(){const s=state(),r=calculateTrademarkBudget(s);
 $('#rc-first').textContent=formatRub(r.stage1Fee);
 $('#rc-second').textContent=formatRub(r.stage2Fee);
 $('#rc-total').textContent=formatRub(r.totalStateFee);
 $('#rc-accelerated').textContent=formatRub(r.fipsAccelerationFee);
 $('#rc-accelerated-row').hidden=!r.fipsAccelerationFee;
 const combined=$('#rc-combined');
 combined.hidden=!r.fipsAccelerationFee;
 combined.textContent=r.fipsAccelerationFee?'Пошлины и поиск без услуг бюро: '+formatRub(r.totalStateFee+r.fipsAccelerationFee).replace(' ₽','\u00a0₽'):'';
 return r;
}
function normalize(el){if(el.type!=='number')return;const min=el.min!==''?Number(el.min):0;const max=el.max!==''?Number(el.max):Infinity;const raw=el.value.trim();const n=Math.floor(Number(raw));if(raw===''||!Number.isFinite(n)){el.value=String(el.id==='rc-classes'?1:0);return;}const c=Math.max(min,Math.min(max,n));if(String(c)!==el.value)el.value=String(c);}
const controls=[...document.querySelectorAll('#budget input,#budget select')];
for(const el of controls){el.addEventListener('input',update);el.addEventListener('change',()=>{normalize(el);update();});}
update();
$('#rc-discuss').addEventListener('click',()=>{
 update();
 const m=$('#check-modal');if(!m.open)m.showModal();
 const radio=[...m.querySelectorAll('[name=direction]')].find(e=>e.value==='Товарный знак');if(radio)radio.checked=true;
 const task=m.querySelector('textarea');
 task.focus();
 task.setSelectionRange(task.value.length,task.value.length);
});
