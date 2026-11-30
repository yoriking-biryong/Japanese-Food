(() => {
 'use strict';
 const KEY='ilsik-study:ingredient-water-groups:v1';
 const plans=window.INGREDIENT_WATER_PLANS||{};
 const labels={stock:'다시 먼저',together:'함께 넣기',sequence:'순서대로 넣기',single:'한 재료만',new:'새 물 사용'};
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let enabled=true;
 try{enabled=localStorage.getItem(KEY)!=='off';}catch{}
 function overview(menu){return window.CookingOverview?.render(menu,enabled)||'';}
 function pairOverview(ids,scope='pair'){return window.CookingOverview?.pair(ids,enabled,scope)||'';}
 function rows(items,parts={}){
  return `<div class="ingredient-reference">${items.map(i=>`<div data-water-ingredient="${esc(i.name)}"><span><b>${esc(i.name)}</b>${i.note?`<small>${esc(i.note)}</small>`:''}${parts[i.name]?`<span class="water-part">${esc(parts[i.name])}</span>`:''}</span><strong>${esc(i.amount)}</strong></div>`).join('')}</div>`;
 }
 function render(menu,scope='recipe'){
  const plan=plans[menu.id];
  if(!plan)return rows(menu.ingredients);
  const id=`water-groups-${scope}-${menu.id}`,used=new Set();
  const groups=plan.groups.map(group=>{
   const ingredients=group.items.map(name=>menu.ingredients.find(i=>i.name===name)).filter(Boolean);
   ingredients.forEach(i=>used.add(i.name));
   return `<section class="water-group water-${esc(group.kind)}"><header><span class="water-kind">${esc(labels[group.kind])}</span><h4>${esc(group.title)}</h4></header><p class="water-flow">${esc(group.flow)}</p>${group.detail?`<p class="water-detail">${esc(group.detail)}</p>`:''}${rows(ingredients,group.parts)}<p class="water-source">수업 ${group.refs.map(esc).join('·')}단계</p></section>`;
  }).join('');
  const rest=menu.ingredients.filter(i=>!used.has(i.name));
  return `<div class="ingredient-water-view" data-water-view="${esc(menu.id)}"><div class="water-toolbar"><div><b>삶기·데치기 묶음</b><p>함께 넣기 · 순서대로 넣기 · 새 물 사용</p></div><button type="button" class="water-toggle" role="switch" aria-label="삶기·데치기 묶음 보기" aria-checked="${enabled}" aria-controls="${id}" data-water-toggle><span class="water-switch-track" aria-hidden="true"></span><span data-water-state aria-hidden="true">${enabled?'켜짐':'꺼짐'}</span></button></div><p class="water-quantity-note">수량은 지급량입니다. 양념 배합량과는 다릅니다.</p><div data-water-plain ${enabled?'hidden':''}>${rows(menu.ingredients)}</div><div id="${id}" data-water-grouped ${enabled?'':'hidden'}><p class="water-reading-note">수업 레시피 기준 · ‘함께’는 한 번에, ‘순서대로’는 앞 재료를 건진 뒤 넣습니다.</p>${plan.noBlanch?'<p class="water-no-blanch">따로 삶거나 데칠 재료 없음 · 다시만 먼저 준비</p>':''}${groups}${plan.notice?`<p class="water-notice">${esc(plan.notice)}</p>`:''}${rest.length?`<section class="water-rest"><h4>그 외 재료</h4>${rows(rest)}</section>`:''}</div></div>`;
 }
 function refresh(){
  document.querySelectorAll('.cooking-overview').forEach(view=>{
   const button=view.querySelector('[data-cooking-toggle]');
   button.setAttribute('aria-checked',String(enabled));
   button.querySelector('[data-water-state]').textContent=enabled?'켜짐':'꺼짐';
   view.querySelector('[data-cooking-content]').hidden=!enabled;
  });
  document.querySelectorAll('[data-water-view]').forEach(view=>{
   const button=view.querySelector('[data-water-toggle]');
   button.setAttribute('aria-checked',String(enabled));
   button.querySelector('[data-water-state]').textContent=enabled?'켜짐':'꺼짐';
   view.querySelector('[data-water-plain]').hidden=enabled;
   view.querySelector('[data-water-grouped]').hidden=!enabled;
  });
 }
 document.addEventListener('click',event=>{
  if(!event.target.closest('[data-water-toggle]'))return;
  enabled=!enabled;
  try{localStorage.setItem(KEY,enabled?'on':'off');}catch{}
  refresh();
 });
 window.addEventListener('storage',event=>{
  if(event.key!==KEY&&event.key!==null)return;
  try{enabled=localStorage.getItem(KEY)!=='off';}catch{}
  refresh();
 });
 window.IngredientWaterGroups={render,overview,pairOverview};
})();
