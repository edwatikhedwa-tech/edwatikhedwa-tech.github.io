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
 return r;
}
function normalize(el){if(el.type!=='number')return;const min=el.min!==''?Number(el.min):0;const max=el.max!==''?Number(el.max):Infinity;const raw=el.value.trim();const n=Math.floor(Number(raw));if(raw===''||!Number.isFinite(n)){el.value=String(el.id==='rc-classes'?1:0);return;}const c=Math.max(min,Math.min(max,n));if(String(c)!==el.value)el.value=String(c);}
const controls=[...document.querySelectorAll('#budget input,#budget select')];
for(const el of controls){el.addEventListener('input',update);el.addEventListener('change',()=>{normalize(el);update();});}
update();
$('#rc-discuss').addEventListener('click',()=>{
 const s=state(),r=update();
 const m=$('#check-modal');if(!m.open)m.showModal();
 const radio=[...m.querySelectorAll('[name=direction]')].find(e=>e.value==='Товарный знак');if(radio)radio.checked=true;
 const typeLabel=$('#rc-type').selectedOptions[0].textContent;
 const speedLabel=$('#rc-speed').selectedOptions[0].textContent;
 const certLabel=$('#rc-cert').selectedOptions[0].textContent;
 const fipsLine=r.fipsAccelerationFee?` Ускоренный поиск ФИПС (платная услуга, не госпошлина): ${formatRub(r.fipsAccelerationFee)}.`:'';
 const task=m.querySelector('textarea');
 const summary=`Расчёт товарного знака. Обозначение: ${typeLabel}.
Классов МКТУ: ${s.classesCount}. Позиций сверх 10: ${s.extraItemsCount}.
Вариант поиска: ${speedLabel}. Свидетельство: ${certLabel}.
Подача и экспертиза: ${formatRub(r.stage1Fee)}; регистрация и свидетельство: ${formatRub(r.stage2Fee)}.
Итого госпошлин: ${formatRub(r.totalStateFee)}.${fipsLine}
Услуги BeBrand оплачиваются отдельно.`;
 if(!task.value.trim()) task.value=summary;
 else if(!task.value.includes(summary)) task.value+=`\n\n${summary}`;
 task.focus();
 task.setSelectionRange(task.value.length,task.value.length);
});
