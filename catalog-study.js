'use strict';
window.CatalogStudy=(()=>{
  const KEY='ilsik-study:catalog-cooking:v1',menus=new Map(window.MENUS.map(m=>[m.id,m]));
  const categories=[['boil','끓일 것'],['blanch','데칠 것'],['reduce','졸일 것'],['grill','구울 것']];
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const drafts=new Map(),label=kind=>categories.find(([key])=>key===kind)?.[1];
  const defaults=id=>(window.COOKING_ACTIONS?.[id]||[]).filter(([kind,,,text])=>text&&label(kind)).map(([kind,,,text])=>({kind,text}));
  function validate(data){
    if(data?.version!==1||!data.menus||typeof data.menus!=='object'||Array.isArray(data.menus))throw Error('format');
    for(const [id,rows] of Object.entries(data.menus)){
      if(!menus.has(id)||!Array.isArray(rows)||rows.length>40||rows.some(r=>!r||!label(r.kind)||typeof r.text!=='string'||!r.text.trim()||r.text.length>600))throw Error('entry');
    }
    return data.menus;
  }
  function read(){
    try{const raw=localStorage.getItem(KEY);return {menus:raw===null?{}:validate(JSON.parse(raw))};}
    catch{return {error:'저장된 조리 순서를 읽지 못했습니다. 기존 기록은 덮어쓰지 않습니다.'};}
  }
  const rows=(id,state=read())=>(state.menus?.[id]??defaults(id)).map(r=>({...r}));
  function source(kind,id){
    const menu=menus.get(id);if(!menu)return;
    if(kind==='catalog-measures')return window.CatalogMeasures.source(id);
    if(kind==='catalog-focus'){
      const template=document.createElement('template');template.innerHTML=window.SummaryEditor.html(menu);
      return {title:menu.name,menus:[id],steps:[template.content.textContent],labels:['시험장에서 먼저 떠올리기'],summary:true,catalog:true};
    }
    if(kind==='catalog-cooking'){
      const items=rows(id);return {title:menu.name,menus:[id],steps:items.map(r=>r.text),labels:items.map(r=>label(r.kind)),summary:true,catalog:true};
    }
  }
  function cooking(menu){
    const items=rows(menu.id),groups=[];
    items.forEach((row,index)=>{
      let group=groups.at(-1);
      if(!group||group.kind!==row.kind){group={kind:row.kind,tasks:[]};groups.push(group);}
      group.tasks.push({...row,index});
    });
    if(!items.length)return '<p class="small muted">표시할 조리 작업이 없습니다. 조리 순서 수정에서 추가하세요.</p>';
    return `<dl class="cooking-card-summary" aria-label="재료별 조리 순서 요약">${groups.map(g=>`<div class="cooking-card-${g.kind}"><dt>${label(g.kind)}</dt><dd>${g.tasks.map(r=>`<div class="catalog-task" data-cooking-card-order="${r.index+1}">${window.RecipeMarks.wrap('catalog-cooking',menu.id,r.index,`<p>${esc(r.text)}</p>`)}</div>`).join('')}</dd></div>`).join('')}</dl>`;
  }
  function render(menu){
    return `<section class="catalog-study" data-catalog-study="${menu.id}" aria-label="${esc(menu.name)} 요약 학습">${window.RecipeMarks.wrap('catalog-focus',menu.id,0,`<p class="small muted" data-focus-menu="${menu.id}">${window.SummaryEditor.html(menu)}</p>`)}${window.SummaryEditor.controls(menu)}${window.CatalogMeasures.render(menu)}<div data-catalog-cooking="${menu.id}">${cooking(menu)}</div><div class="focus-edit-tools"><button type="button" data-catalog-edit="${menu.id}" aria-expanded="false" aria-controls="catalog-editor-${menu.id}">조리 순서 수정 ✎</button><span class="small muted" data-catalog-status="${menu.id}" role="status"></span></div><div id="catalog-editor-${menu.id}" data-catalog-editor="${menu.id}" class="catalog-editor" hidden></div></section>`;
  }
  function refresh(){document.querySelectorAll('[data-catalog-cooking]').forEach(el=>{const m=menus.get(el.dataset.catalogCooking);if(m)el.innerHTML=cooking(m);});}
  function save(id,items,expected){
    const state=read();if(state.error)return state;
    if(expected!==undefined&&JSON.stringify(rows(id,state))!==expected)return {error:'다른 창에서 이 조리 순서가 바뀌었습니다. 입력한 내용을 복사한 뒤 취소하고 다시 열어 주세요.'};
    const normalized=items.map(r=>({kind:r.kind,text:r.text.trim()}));
    try{validate({version:1,menus:{[id]:normalized}});}catch{return {error:'작업은 최대 40개, 내용은 각각 1~600자로 입력해 주세요.'};}
    const next={...state.menus};
    if(JSON.stringify(normalized)===JSON.stringify(defaults(id)))delete next[id];else next[id]=normalized;
    try{localStorage.setItem(KEY,JSON.stringify({version:1,menus:next}));refresh();return {ok:true};}
    catch{return {error:'저장하지 못했습니다. 입력한 내용을 복사해 보관해 주세요.'};}
  }
  function rowFields(root,items){
    root.querySelector('[data-catalog-fields]').innerHTML=items.map((r,i)=>`<fieldset class="catalog-edit-row"><legend>작업 ${i+1}</legend><label>조리 분류<select data-catalog-kind>${categories.map(([key,name])=>`<option value="${key}" ${key===r.kind?'selected':''}>${name}</option>`).join('')}</select></label><label>재료와 작업<textarea data-catalog-text rows="2" maxlength="600">${esc(r.text)}</textarea></label><div class="catalog-row-actions"><button type="button" data-catalog-action="up" aria-label="작업 ${i+1} 위로" ${i===0?'disabled':''}>↑</button><button type="button" data-catalog-action="down" aria-label="작업 ${i+1} 아래로" ${i===items.length-1?'disabled':''}>↓</button><button type="button" data-catalog-action="remove" aria-label="작업 ${i+1} 삭제">삭제</button></div></fieldset>`).join('');
  }
  const fields=root=>[...root.querySelectorAll('.catalog-edit-row')].map(el=>({kind:el.querySelector('select').value,text:el.querySelector('textarea').value}));
  function open(id){
    const root=document.querySelector(`[data-catalog-editor="${id}"]`);if(!root)return;
    if(!root.hidden){root.querySelector('textarea,button')?.focus();return;}
    const state=read(),items=rows(id,state);drafts.set(id,JSON.stringify(items));
    root.innerHTML=`<h4>${esc(menus.get(id).name)} · 재료별 조리 순서</h4><p class="small muted">실제로 조리할 순서대로 적어 주세요. ↑ ↓로 작업을 위아래로 옮길 수 있습니다. 도감 카드에만 적용됩니다.</p><div data-catalog-fields></div><div class="catalog-editor-actions"><button type="button" data-catalog-action="add">+ 작업 추가</button><button type="button" data-catalog-action="default">기본 순서 불러오기</button></div><p class="small muted" role="status" data-catalog-message>${esc(state.error||'수정 전 문장의 형광펜 기록은 내 학습 노트에 남습니다.')}</p><div class="catalog-editor-actions"><button type="button" class="primary" data-catalog-action="save">조리 순서 저장</button><button type="button" data-catalog-action="cancel">취소</button></div>`;
    rowFields(root,items);root.hidden=false;document.querySelector(`[data-catalog-edit="${id}"]`)?.setAttribute('aria-expanded','true');root.querySelector('textarea,button')?.focus();
  }
  function close(id){
    const root=document.querySelector(`[data-catalog-editor="${id}"]`);if(root){root.hidden=true;root.innerHTML='';}drafts.delete(id);
    const button=document.querySelector(`[data-catalog-edit="${id}"]`);button?.setAttribute('aria-expanded','false');button?.focus({preventScroll:true});
  }
  document.addEventListener('click',event=>{
    const edit=event.target.closest('[data-catalog-edit]');if(edit){open(edit.dataset.catalogEdit);return;}
    const button=event.target.closest('[data-catalog-action]'),root=button?.closest('[data-catalog-editor]');if(!root)return;
    const action=button.dataset.catalogAction,id=root.dataset.catalogEditor,message=root.querySelector('[data-catalog-message]'),items=fields(root);
    if(action==='cancel'){close(id);return;}
    if(action==='save'){
      const result=save(id,items,drafts.get(id));if(result.error){message.textContent=result.error;return;}
      close(id);document.querySelector(`[data-catalog-status="${id}"]`).textContent='내 조리 순서 저장됨';return;
    }
    if(action==='default'){rowFields(root,defaults(id));message.textContent='기본 순서를 불러왔습니다. 저장하면 적용됩니다.';return;}
    let index=[...root.querySelectorAll('.catalog-edit-row')].indexOf(button.closest('.catalog-edit-row'));
    if(action==='add'){if(items.length>=40){message.textContent='작업은 최대 40개까지 추가할 수 있습니다.';return;}items.push({kind:'boil',text:''});index=items.length-1;}
    if(action==='remove'){items.splice(index,1);index=Math.min(index,items.length-1);}
    if(action==='up'||action==='down'){const to=index+(action==='up'?-1:1);if(to<0||to>=items.length)return;[items[index],items[to]]=[items[to],items[index]];index=to;}
    rowFields(root,items);root.querySelectorAll('[data-catalog-text]')[index]?.focus();
  });
  window.addEventListener('storage',event=>{if(event.key===KEY||event.key===null)refresh();});
  return {render,source,read,save,rows,defaults,validate};
})();
