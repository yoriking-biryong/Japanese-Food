(() => {
 'use strict';
 const categories=[['boil','끓일 것'],['blanch','데칠 것'],['reduce','졸일 것'],['grill','구울 것']];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const aliases={
  '갑오징어':['오징어'],'오징어':['갑오징어'],'가쓰오부시':['가다랑어포','가쓰오부시'],
  '다시마물':['다시마다시','다시물','다시마국물'],'다시마다시':['다시마물','다시물'],
  '가쓰오다시':['가다랑어국물','가쓰오부시국물'],'달걀':['계란'],'달걀물':['계란물'],
  '달걀말이':['계란말이'],'흰살생선':['흰생선살','흰살생선살'],'표고':['표고버섯','생표고버섯'],
  '백합조개':['백합','대합','대합조개'],'건미역':['미역'],'미역':['건미역'],
  '깻잎':['청차조기잎','시소'],'간장':['진간장'],'피망':['청피망'],
  '도미 머리':['머리'],'도미':['참돔'],'꼬리':['도미꼬리'],'전복 내장':['내장'],
  '전복살':['전복'],'무즙':['간무'],'실파':['쪽파'],'배합초':['초대리'],
  '다래':['양념간장'],'술찜 양념':['술찜소스'],'메밀국수':['메밀면','소바면'],
  '문어':['문어다리'],'밥':['쌀밥'],'삼치':[],'해삼':[],'대파':[],'물':[]
 };
 const names=[...new Set([...Object.keys(aliases),'소금물','다시물','다시','돈부리다시','소바다시','폰즈','조림장','생선','건다시마','다시마','무순','두부','죽순','청주','우엉','꽈리고추','설탕','맛술','식초','소금','양파','소고기','팽이버섯','숙주','우동','당근','무','쑥갓 줄기','쑥갓','배추말이','배추','은행','전복','내장','버터','어묵','새우','닭고기','밤','참치','김','생강','박고지','레몬','오이'])].sort((a,b)=>b.length-a.length);
 const namePattern=new RegExp(names.map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
 const suffixes=/^(?:은|는|이|가|을|를|와|과|에|에서|로|으로|부터|만|도|용|처럼|까지|랑|이다|인|의)$/;
 function termText(text){
  let html='',end=0;
  for(const match of String(text).matchAll(namePattern)){
   const term=match[0],at=match.index;
   // Avoid hiding a short ingredient inside another word (e.g. 무 in 마무리, 김 in 김발).
   if(at>0&&/[가-힣A-Za-z]/.test(text[at-1]))continue;
   const suffix=text.slice(at+term.length).match(/^[가-힣]+/)?.[0]||'';
   if(suffix&&!suffixes.test(suffix))continue;
   html+=esc(text.slice(end,at))+`<span data-cooking-term="${esc(term)}">${esc(term)}</span>`;
   end=at+term.length;
  }
  return html+esc(text.slice(end));
 }
 function startBlock(steps,title='시작하자마자'){
  return `<section class="cooking-start"><h4>${esc(title)}</h4><ol>${steps.map(text=>`<li>${termText(text)}</li>`).join('')}</ol></section>`;
 }
 function menuBody(menu,withStart){
  const plan=window.COOKING_OPERATIONS[menu.id];
  const actions=window.COOKING_ACTIONS[menu.id].map(([kind,text,step],index)=>({kind,text,step,order:index+1}));
  const tasks=kind=>{
   const group=actions.filter(action=>action.kind===kind);
   return group.length?`<ol class="cooking-task-list">${group.map(action=>`<li value="${action.order}" data-cooking-order="${action.order}" data-cooking-source-step="${action.step}">${termText(action.text)}</li>`).join('')}</ol>`:'없음';
  };
  return `${withStart?startBlock(window.COOKING_STARTS[menu.id].steps):''}<dl class="cooking-overview-grid">${categories.map(([key,label])=>`<div class="cooking-operation cooking-${key}${actions.some(action=>action.kind===key)?'':' cooking-empty'}"><dt>${label}</dt><dd>${tasks(key)}</dd></div>`).join('')}</dl>${plan.extra?.length?`<dl class="cooking-overview-extra">${plan.extra.map(([label])=>`<div><dt>${esc(label)}</dt><dd>${tasks('extra')}</dd></div>`).join('')}</dl>`:''}`;
 }
 function compact(menu){
  const actions=(window.COOKING_ACTIONS?.[menu.id]||[]).filter(([kind,,,caption])=>caption&&categories.some(([key])=>key===kind));
  if(!actions.length)return '';
  const groups=[];
  actions.forEach(([kind,,,text],index)=>{
   let group=groups[groups.length-1];
   if(!group||group.kind!==kind){group={kind,label:categories.find(([key])=>key===kind)[1],tasks:[]};groups.push(group);}
   group.tasks.push({text,order:index+1});
  });
  return `<dl class="cooking-card-summary" aria-label="재료별 조리 순서 요약">${groups.map(({kind,label,tasks})=>`<div class="cooking-card-${kind}"><dt>${label}</dt><dd>${tasks.map(({text,order})=>`<span data-cooking-card-order="${order}"><b>${order}.</b> ${esc(text)}</span>`).join(' → ')}</dd></div>`).join('')}</dl>`;
 }
 function frame(id,title,body,enabled){
  return `<section class="cooking-overview" data-cooking-study aria-label="${esc(title)}"><div class="water-toolbar"><b>${title.startsWith('두 메뉴')?'두 메뉴 조리할 것 한눈에':'조리할 것 한눈에'}</b><button type="button" class="water-toggle" role="switch" aria-label="${title.startsWith('두 메뉴')?'두 메뉴 ':''}조리할 것 한눈에 보기" aria-checked="${enabled}" aria-controls="${id}" data-water-toggle data-cooking-toggle><span class="water-switch-track" aria-hidden="true"></span><span data-water-state aria-hidden="true">${enabled?'켜짐':'꺼짐'}</span></button></div><div id="${id}" data-cooking-content ${enabled?'':'hidden'}><div class="cooking-quiz-controls"><button type="button" data-cook-action="toggle" aria-pressed="false">재료 가리고 풀기</button><button type="button" data-cook-action="check" hidden>정답 확인</button><button type="button" data-cook-action="reveal" hidden>정답 보기</button><button type="button" data-cook-action="reset" hidden>다시 풀기</button></div><div data-cooking-prompts>${body}</div><p class="cooking-quiz-status" role="status" aria-live="polite"></p><p class="cooking-overview-note">작업 앞 번호 = 각 메뉴의 실제 조리 순서 · 끓·데·졸·구 분류 유지 · 데칠 것에 삶기 포함</p></div></section>`;
 }
 function render(menu,enabled=true,scope='recipe'){
  if(!window.COOKING_OPERATIONS?.[menu.id]||!window.COOKING_STARTS?.[menu.id])return '';
  return frame(`cooking-operations-${scope}-${menu.id}`,menu.name+' 조리할 것 한눈에',menuBody(menu,true),enabled);
 }
 function pair(ids,enabled=true,scope='pair'){
  const menus=ids.map(id=>window.MENUS.find(m=>m.id===id));
  if(menus.length!==2||menus.some(m=>!m))return '';
  const source=(window.CLASSROOM_PAIR_RECIPES||[]).find(r=>r.pair.length===ids.length&&r.pair.every(id=>ids.includes(id)));
  const shared=source&&window.COOKING_PAIR_STARTS?.[source.id];
  const start=shared?startBlock(shared.steps,'두 메뉴 시작하자마자'):`<div class="cooking-pair-starts"><p class="cooking-pair-note">이 조합은 메뉴별 시작 작업을 나란히 확인하세요. 공통 물을 쓰는 순서는 수업에서 배운 조합 기준으로 확인합니다.</p>${menus.map(m=>startBlock(window.COOKING_STARTS[m.id].steps,m.name+' · 시작하자마자')).join('')}</div>`;
  const body=start+`<div class="cooking-pair-grid">${menus.map(m=>`<article class="cooking-pair-menu"><h4>${esc(m.name)}</h4>${menuBody(m,false)}</article>`).join('')}</div>`;
  return frame(`cooking-operations-${scope}-${ids.join('-')}`,'두 메뉴 조리할 것 한눈에',body,enabled);
 }
 const normalize=value=>String(value).normalize('NFKC').replace(/[\s·.,()（）]/g,'').toLowerCase();
 const matches=(value,answer)=>[answer,...aliases[answer]||[]].some(a=>normalize(a)===normalize(value));
 function clearState(term){
  term.classList.remove('cooking-correct','cooking-incorrect','cooking-revealed');
  term.querySelector('input')?.removeAttribute('aria-invalid');
  term.querySelector('[data-cooking-feedback]')?.remove();
 }
 function quizMode(root,on){
  root.dataset.cookingMode=on?'quiz':'read';
  const terms=[...root.querySelectorAll('[data-cooking-term]')];
  terms.forEach((term,index)=>{
   clearState(term);
   const answer=term.dataset.cookingTerm;
   if(on)term.innerHTML=`<input type="text" class="cooking-answer" aria-label="재료 빈칸 ${index+1}" placeholder="재료 ${index+1}" size="${Math.max(5,Math.min(answer.replace(/\s/g,'').length+2,9))}" autocomplete="off" spellcheck="false">`;
   else term.textContent=answer;
  });
  const toggle=root.querySelector('[data-cook-action="toggle"]');
  toggle.textContent=on?'내용 보기':'재료 가리고 풀기';toggle.setAttribute('aria-pressed',String(on));
  root.querySelectorAll('[data-cook-action]').forEach(b=>{if(b!==toggle)b.hidden=!on;});
  root.querySelector('.cooking-quiz-status').textContent=on?`재료 이름 ${terms.length}칸을 채워 보세요. 시작 준비와 추가 조리의 재료도 함께 가려집니다.`:'';
  if(on)root.querySelector('.cooking-answer')?.focus();
 }
 function check(root){
  if(root.dataset.cookingMode!=='quiz')return;
  const terms=[...root.querySelectorAll('[data-cooking-term]')];let correct=0,empty=0;
  terms.forEach(term=>{
   clearState(term);const input=term.querySelector('input');
   const ok=matches(input.value,term.dataset.cookingTerm);if(ok)correct++;if(!input.value.trim())empty++;
   term.classList.add(ok?'cooking-correct':'cooking-incorrect');input.setAttribute('aria-invalid',String(!ok));
   const feedback=document.createElement('small');feedback.dataset.cookingFeedback='';feedback.textContent=ok?'맞음':input.value.trim()?'다시 확인':'미입력';term.append(feedback);
  });
  root.querySelector('.cooking-quiz-status').textContent=`${terms.length}개 중 ${correct}개 정답${empty?` · 미입력 ${empty}개`:''}. ${correct===terms.length?'모두 맞혔어요!':'다시 확인 표시를 고친 뒤 정답 확인을 눌러 보세요.'}`;
 }
 document.addEventListener('click',event=>{
  const button=event.target.closest('[data-cook-action]');if(!button)return;
  const root=button.closest('[data-cooking-study]');if(!root)return;
  const action=button.dataset.cookAction;
  if(action==='toggle')quizMode(root,root.dataset.cookingMode!=='quiz');
  else if(action==='reset')quizMode(root,true);
  else if(action==='check')check(root);
  else if(action==='reveal'){
   root.querySelectorAll('[data-cooking-term]').forEach(term=>{clearState(term);term.querySelector('input').value=term.dataset.cookingTerm;term.classList.add('cooking-revealed');});
   root.querySelector('.cooking-quiz-status').textContent='정답을 표시했어요. 다시 풀기를 누르면 모든 빈칸이 비워집니다.';
  }
 });
 document.addEventListener('input',event=>{
  if(!event.target.matches('.cooking-answer'))return;
  clearState(event.target.closest('[data-cooking-term]'));
  event.target.closest('[data-cooking-study]').querySelector('.cooking-quiz-status').textContent='작성한 답을 정답 확인으로 비교해 보세요.';
 });
 document.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&!event.isComposing&&event.target.matches('.cooking-answer')){event.preventDefault();check(event.target.closest('[data-cooking-study]'));}
 });
 window.CookingOverview={render,pair,compact};
})();
