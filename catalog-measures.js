'use strict';
window.CatalogMeasures=(()=>{
  const KEY='ilsik-study:catalog-measures:v1',LIMIT=6000,menus=new Map(window.MENUS.map(m=>[m.id,m])),drafts=new Map();
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  // Use the same classroom quantities as the comparison sheet; never infer from issued ingredients.
  const original=id=>(window.LESSON_STUDY_NOTES?.[id]?.sauces||[]).map(([label,text])=>label+': '+text).join('\n');
  function validate(data){
    if(data?.version!==1||!data.menus||typeof data.menus!=='object'||Array.isArray(data.menus))throw Error('format');
    for(const [id,text] of Object.entries(data.menus))if(!menus.has(id)||typeof text!=='string'||!text.trim()||text.length>LIMIT)throw Error('entry');
    return data.menus;
  }
  function read(){
    try{const raw=localStorage.getItem(KEY);return {menus:raw===null?{}:validate(JSON.parse(raw))};}
    catch{return {error:'저장한 계량 요약을 읽지 못했습니다. 기존 기록은 덮어쓰지 않습니다.'};}
  }
  const value=(id,state=read())=>state.menus?.[id]??original(id);
  function source(id){
    const m=menus.get(id);return m&&{title:m.name,menus:[id],steps:[value(id)],labels:['외울 소스·계량'],summary:true,catalog:true};
  }
  function formatted(text){
    return esc(text).replace(/\b\d+(?:\.\d+)?(?:½)?(?:~\d+(?:\.\d+)?(?:½)?)?\s*(?:T|t|컵|mL|초)|반\s*컵/g,'<b>$&</b>').replace(/^([^:\n]+):/gm,'<strong>$1</strong>:');
  }
  const content=id=>window.RecipeMarks.wrap('catalog-measures',id,0,`<p>${formatted(value(id))}</p>`);
  function render(menu){
    return `<section class="catalog-measures" aria-label="${esc(menu.name)} 외울 소스·계량"><div class="catalog-measures-heading"><h4>외울 소스·계량</h4><span>T 큰술 · t 작은술</span></div><div data-measures-content="${menu.id}">${content(menu.id)}</div><div class="focus-edit-tools"><button type="button" data-measures-edit="${menu.id}" aria-expanded="false" aria-controls="measures-editor-${menu.id}">계량 수정 ✎</button><span class="small muted" data-measures-status="${menu.id}" role="status"></span></div><div id="measures-editor-${menu.id}" data-measures-editor="${menu.id}" class="catalog-editor" hidden></div></section>`;
  }
  function refresh(){document.querySelectorAll('[data-measures-content]').forEach(el=>{el.innerHTML=content(el.dataset.measuresContent);});}
  function save(id,text,expected){
    const state=read();if(state.error)return state;
    if(!menus.has(id)||typeof text!=='string'||!text.trim()||text.length>LIMIT)return {error:'계량 요약을 1~6,000자로 입력해 주세요.'};
    if(expected!==undefined&&value(id,state)!==expected)return {error:'다른 창에서 계량 요약이 바뀌었습니다. 입력한 내용을 복사한 뒤 취소하고 다시 열어 주세요.'};
    text=text.trim();const next={...state.menus};if(text===original(id))delete next[id];else next[id]=text;
    try{localStorage.setItem(KEY,JSON.stringify({version:1,menus:next}));refresh();return {ok:true};}
    catch{return {error:'저장하지 못했습니다. 입력한 내용을 복사해 보관해 주세요.'};}
  }
  function open(id){
    const root=document.querySelector(`[data-measures-editor="${id}"]`);if(!root)return;
    if(!root.hidden){root.querySelector('textarea')?.focus();return;}
    const state=read(),text=value(id,state);drafts.set(id,text);
    root.innerHTML=`<label for="measures-text-${id}">${esc(menus.get(id).name)} · 외울 소스·계량</label><p class="small muted">배합마다 줄을 나누어 적으세요. T는 큰술, t는 작은술입니다. 수정한 내용은 이 도감 카드에 저장됩니다.</p><textarea id="measures-text-${id}" data-measures-text rows="9" maxlength="${LIMIT}">${esc(text)}</textarea><div class="catalog-editor-actions"><button type="button" data-measures-action="default">수업 계량 불러오기</button></div><p class="small muted" role="status" data-measures-message>${esc(state.error||'수정 전 문장의 형광펜은 내 학습 노트에 남습니다.')}</p><div class="catalog-editor-actions"><button type="button" class="primary" data-measures-action="save">계량 저장</button><button type="button" data-measures-action="cancel">취소</button></div>`;
    root.hidden=false;document.querySelector(`[data-measures-edit="${id}"]`)?.setAttribute('aria-expanded','true');root.querySelector('textarea').focus();
  }
  function close(id){
    const root=document.querySelector(`[data-measures-editor="${id}"]`);if(root){root.hidden=true;root.innerHTML='';}drafts.delete(id);
    const button=document.querySelector(`[data-measures-edit="${id}"]`);button?.setAttribute('aria-expanded','false');button?.focus({preventScroll:true});
  }
  document.addEventListener('click',event=>{
    const edit=event.target.closest('[data-measures-edit]');if(edit){open(edit.dataset.measuresEdit);return;}
    const button=event.target.closest('[data-measures-action]'),root=button?.closest('[data-measures-editor]');if(!root)return;
    const id=root.dataset.measuresEditor,field=root.querySelector('textarea'),message=root.querySelector('[data-measures-message]');
    if(button.dataset.measuresAction==='cancel'){close(id);return;}
    if(button.dataset.measuresAction==='default'){field.value=original(id);message.textContent='수업 계량을 불러왔습니다. 저장하면 적용됩니다.';return;}
    const result=save(id,field.value,drafts.get(id));if(result.error){message.textContent=result.error;return;}
    close(id);document.querySelector(`[data-measures-status="${id}"]`).textContent='내 계량 요약 저장됨';
  });
  window.addEventListener('storage',event=>{if(event.key===KEY||event.key===null)refresh();});
  return {render,source,original,read,save,validate,value};
})();
