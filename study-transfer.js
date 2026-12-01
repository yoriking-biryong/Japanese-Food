'use strict';
window.StudyTransfer = (() => {
  const KIND = 'ilsik-study-backup';
  const names = {
    'ilsik-study:v1': '나만의 메모·학습 완료·연습 기록·오답·진행 중 연습',
    'ilsik-study:recipe-highlights:v2': '레시피 형광펜',
    'ilsik-study:recipe-highlights:v1': '이전 형광펜 기록',
    'ilsik-study:recipe-marks:v1': '이전 별표 기록',
    'ilsik-study:summary-highlights:v1': '비교하며 외우기 형광펜',
    'ilsik-study:comparison-highlights:v1': '직접 쓰고 비교 형광펜',
    'ilsik-study:comparison-pink:v1': '내 글·수업 단계 분홍 표시',
    'ilsik-study:focus-overrides:v1': '직접 수정한 요약',
    'ilsik-study:catalog-highlights:v1': '메뉴 도감 형광펜',
    'ilsik-study:catalog-cooking:v1': '직접 수정한 도감 조리 순서',
    'ilsik-study:catalog-measures:v1': '직접 수정한 도감 계량 요약',
    'ilsik-study:ingredient-water-groups:v1': '함께 조리할 재료 표시 설정',
    'cooking-lab:v1': '치수·그릇 연습 기록과 설정'
  };
  const allowed = key => Object.hasOwn(names, key) || /^ilsik-study:menu-writing:v1:jp-(0[1-9]|1[0-9])$/.test(key);
  const label = key => names[key] || '메뉴별 직접 쓴 글 · ' + key.split(':').at(-1);
  function snapshot(storage) {
    const entries = {};
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (allowed(key)) {
        const raw = storage.getItem(key);
        if (raw !== null) entries[key] = raw;
      }
    }
    return entries;
  }
  const same = (a, b) => Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => a[k] === b[k]);
  function backup(storage, origin = location.origin) {
    return {kind: KIND, version: 1, exportedAt: new Date().toISOString(), sourceOrigin: origin, entries: snapshot(storage)};
  }
  function validate(value) {
    if (!value || value.kind !== KIND || value.version !== 1 || !value.entries || typeof value.entries !== 'object' || Array.isArray(value.entries)) {
      throw Error('전체 기록 백업 JSON 파일을 선택해 주세요. 수정 요약 전용 파일은 사용할 수 없습니다.');
    }
    const entries = Object.entries(value.entries);
    if (!entries.length || entries.length > Object.keys(names).length + 19) throw Error('가져올 기록이 없거나 파일 형식이 올바르지 않습니다.');
    for (const [key, raw] of entries) {
      if (!allowed(key) || typeof raw !== 'string') throw Error('알 수 없는 기록이 들어 있습니다. 이 연습장에서 내보낸 파일을 선택해 주세요.');
      if (key.endsWith('ingredient-water-groups:v1')) {
        if (!['on', 'off'].includes(raw)) throw Error('재료 표시 설정이 올바르지 않습니다.');
      } else {
        let parsed;
        try { parsed = JSON.parse(raw); } catch { throw Error(label(key) + ' 기록을 읽지 못했습니다.'); }
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw Error(label(key) + ' 기록 형식이 올바르지 않습니다.');
      }
    }
    if (JSON.stringify(value).length > 20 * 1024 * 1024) throw Error('백업 파일은 20MB 이하여야 합니다.');
    return value;
  }
  function preview(value, storage) {
    validate(value);
    const before = snapshot(storage);
    const conflicts = Object.keys(value.entries).filter(k => Object.hasOwn(before, k) && before[k] !== value.entries[k]);
    return {value, before, conflicts};
  }
  function restore(pending, storage, consent = false) {
    validate(pending.value);
    if (!same(snapshot(storage), pending.before)) throw Error('파일을 고른 뒤 이 사이트의 기록이 바뀌었습니다. 다른 학습 창을 닫고 파일을 다시 골라 주세요.');
    if (pending.conflicts.length && !consent) throw Error('기존 기록을 교체한다는 확인에 체크해 주세요.');
    const written = [];
    try {
      for (const [key, raw] of Object.entries(pending.value.entries)) {
        if (storage.getItem(key) === raw) continue;
        written.push(key);
        storage.setItem(key, raw);
        if (storage.getItem(key) !== raw) throw Error('저장 확인 실패');
      }
    } catch {
      let recovered = true;
      for (const key of written.reverse()) {
        try {
          if (Object.hasOwn(pending.before, key)) storage.setItem(key, pending.before[key]);
          else storage.removeItem(key);
          if (storage.getItem(key) !== (pending.before[key] ?? null)) recovered = false;
        } catch { recovered = false; }
      }
      throw Error(recovered ? '저장 공간이 부족하거나 저장이 차단되어 가져오지 못했습니다. 기존 기록은 원래대로 유지했습니다.' : '저장 중 오류가 발생했습니다. 일부 기록을 복구하지 못했으니 다운로드한 불러오기 전 백업 파일을 보관해 주세요.');
    }
    return Object.keys(pending.value.entries).length;
  }
  function counts(entries) {
    const get = key => { try { return JSON.parse(entries[key] || 'null') || {}; } catch { return {}; } };
    const base = get('ilsik-study:v1');
    const items = key => Array.isArray(get(key).items) ? get(key).items.length : 0;
    return {
      '나만의 메모': Object.values(base.notes || {}).filter(t => typeof t === 'string' && t.trim()).length,
      '메뉴별 직접 쓴 글': Object.keys(entries).filter(k => k.startsWith('ilsik-study:menu-writing:') && get(k).text?.trim()).length,
      '레시피 형광펜': items(Object.hasOwn(entries, 'ilsik-study:recipe-highlights:v2') ? 'ilsik-study:recipe-highlights:v2' : 'ilsik-study:recipe-highlights:v1'),
      '비교하며 외우기 형광펜': items('ilsik-study:summary-highlights:v1'),
      '메뉴 도감 형광펜': items('ilsik-study:catalog-highlights:v1'),
      '수정한 도감 조리 순서': Object.keys(get('ilsik-study:catalog-cooking:v1').menus || {}).length,
      '수정한 도감 계량 요약': Object.keys(get('ilsik-study:catalog-measures:v1').menus || {}).length,
      '직접 쓰고 비교 형광펜': items('ilsik-study:comparison-highlights:v1'),
      '분홍 표시': items('ilsik-study:comparison-pink:v1'),
      '수정 요약': Object.keys(get('ilsik-study:focus-overrides:v1').summaries || {}).length,
      '학습 완료 메뉴': base.reviewed?.length || 0,
      '연습 기록': base.history?.length || 0,
      '오답 기록': base.wrong?.length || 0,
      '진행 중 연습': base.session ? 1 : 0
    };
  }
  const api = {snapshot, backup, validate, preview, restore, counts, allowed};
  function init() {
    const $ = selector => document.querySelector(selector);
    const status = $('#transfer-status');
    if (!status) return;
    let pending = null, revision = 0;
    const message = (text, error = false) => { status.textContent = text; status.classList.toggle('error', error); };
    function showCounts(root, entries) {
      root.replaceChildren();
      for (const [name, count] of Object.entries(counts(entries))) {
        const row = document.createElement('div'), term = document.createElement('dt'), amount = document.createElement('dd');
        term.textContent = name; amount.textContent = count + '개'; row.append(term, amount); root.append(row);
      }
    }
    function refresh() { showCounts($('#current-counts'), snapshot(localStorage)); }
    function download(value, prefix) {
      const blob = new Blob([JSON.stringify(value, null, 2)], {type: 'application/json'});
      const url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = prefix + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json';
      document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    try { refresh(); } catch { message('이 브라우저의 기록에 접근하지 못했습니다. 브라우저 저장 허용 여부를 확인해 주세요.', true); }
    $('#export-records').addEventListener('click', () => {
      try {
        const value = backup(localStorage);
        if (!Object.keys(value.entries).length) throw Error('이 주소에 저장된 기록이 없습니다. 기존에 공부하던 사이트에서 열어 주세요.');
        download(value, 'ilsik-study-records'); refresh();
        message('전체 기록 파일을 다운로드했습니다. 이 JSON은 GitHub에 올리지 말고, 새 사이트에서 가져오세요.');
      } catch (error) { message(error.message, true); }
    });
    $('#import-records').addEventListener('change', async event => {
      const file = event.target.files[0], currentRevision = ++revision;
      pending = null; $('#import-preview').hidden = true; $('#confirm-replace').checked = false; message('');
      if (!file) return;
      try {
        if (file.size > 20 * 1024 * 1024) throw Error('백업 파일은 20MB 이하여야 합니다.');
        const value = JSON.parse(await file.text());
        if (currentRevision !== revision) return;
        pending = preview(value, localStorage);
        showCounts($('#incoming-counts'), value.entries);
        $('#file-info').textContent = file.name + ' · 저장 묶음 ' + Object.keys(value.entries).length + '개';
        $('#conflict-list').replaceChildren(...pending.conflicts.map(key => { const li = document.createElement('li'); li.textContent = label(key); return li; }));
        $('#replace-warning').hidden = !pending.conflicts.length;
        $('#apply-records').disabled = !!pending.conflicts.length;
        $('#import-preview').hidden = false;
      } catch (error) { if (currentRevision === revision) message(error.message || '파일을 읽지 못했습니다.', true); }
    });
    $('#confirm-replace').addEventListener('change', event => { $('#apply-records').disabled = !!pending?.conflicts.length && !event.target.checked; });
    $('#apply-records').addEventListener('click', () => {
      if (!pending) return;
      try {
        if (!same(snapshot(localStorage), pending.before)) throw Error('현재 기록이 바뀌었습니다. 파일을 다시 골라 주세요.');
        if (pending.conflicts.length) {
          if (!$('#confirm-replace').checked) throw Error('교체 확인에 체크해 주세요.');
          download(backup(localStorage), 'ilsik-before-import');
        }
        const amount = restore(pending, localStorage, $('#confirm-replace').checked);
        pending = null; $('#import-preview').hidden = true; $('#import-records').value = ''; refresh();
        $('#return-to-study').hidden = false;
        message('저장 묶음 ' + amount + '개를 가져왔습니다. 아래의 내 학습 노트로 돌아가 확인하세요.');
      } catch (error) { message(error.message, true); }
    });
  }
  if (typeof document !== 'undefined') init();
  return api;
})();
