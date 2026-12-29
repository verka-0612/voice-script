const work = Store.get(new URLSearchParams(location.search).get('id') || 'karanowaremmono');
if (!work) {
    document.body.textContent = '作品が見つかりません。';
    throw Error('作品なし');
}
document.title = work.title + '｜読み合わせ';
document.querySelector('h1').textContent = work.title;
document.querySelector('.subtitle').textContent = work.subtitle || '';
document.getElementById('editLink').href = 'editor.html?id=' + encodeURIComponent(work.id);
const events = work.events;
const names = work.roles || [];
const selected = new Set();
const root = document.getElementById('roles');
function refresh() {
    document.querySelectorAll('.speech').forEach(e => e.classList.toggle('mine', selected.has(e.dataset.selection)));
    root.querySelectorAll('button').forEach(b => {
        b.classList.toggle('active', selected.has(b.dataset.role));
        b.setAttribute('aria-pressed', String(selected.has(b.dataset.role)));
    });
}
names.forEach(n => {
    const b = document.createElement('button');
    b.textContent = n;
    b.dataset.role = n;
    b.onclick = () => {
        selected.has(n) ? selected.delete(n) : selected.add(n);
        refresh();
    };
    root.append(b);
});
document.getElementById('intro').textContent = work.intro || '';
const main = document.getElementById('script');
let sceneKey = '', speechIndex = 0;
events.forEach(e => {
    let el;
    if (e.type === 'section') {
        el = document.createElement('h2');
        el.textContent = e.text;
        el.id = e.id || 'part-' + main.querySelectorAll('h2').length;
        sceneKey = el.id;
        speechIndex = 0;
        const opt = document.createElement('option');
        opt.value = el.id;
        opt.textContent = e.text;
        document.getElementById('sectionJump').append(opt);
    }
    else if (e.type === 'speech') {
        el = document.createElement('div');
        el.className = 'speech';
        el.dataset.role = e.role;
        el.dataset.selection = e.note === 'ナレーション' ? e.role + '（ナレーション）' : e.role;
        const who = document.createElement('span');
        who.className = 'who';
        who.textContent = e.role + (e.note ? '（' + e.note + '）' : '');
        const body = document.createElement('span');
        body.className = 'speech-text';
        body.textContent = e.text;
        el.dataset.lineId = e.id || sceneKey + '-line-' + speechIndex;
        el.dataset.sceneId = sceneKey;
        speechIndex++;
        el.append(who, body);
    }
    else {
        el = document.createElement('div');
        el.className = 'cue';
        el.textContent = e.text;
    }
    main.append(el);
});
document.getElementById('color').oninput = e => document.body.style.setProperty('--hi', e.target.value);
document.getElementById('cues').onchange = e => document.body.classList.toggle('hidecues', !e.target.checked);
document.getElementById('dark').onchange = e => document.body.classList.toggle('dark', e.target.checked);
document.getElementById('size').onchange = e => document.body.style.setProperty('--size', e.target.value + 'px');
const toggle = document.getElementById('toggleSettings'), panel = document.getElementById('settingsBody');
function showSettings(open) {
    panel.hidden = !open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.textContent = open ? '設定を閉じる' : '設定を開く';
}
toggle.onclick = () => showSettings(panel.hidden);
document.getElementById('sectionJump').onchange = e => {
    const target = document.getElementById(e.target.value);
    if (target) {
        showSettings(false);
        updateHeaderOffset();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    e.target.value = '';
};
const header = document.querySelector('header');
function updateHeaderOffset() {
    document.documentElement.style.setProperty('--header-offset', header.offsetHeight + 'px');
}
if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(updateHeaderOffset).observe(header);
}
else {
    window.addEventListener('resize', updateHeaderOffset);
}
if (window.matchMedia('(max-width:600px)').matches)
    showSettings(true);
updateHeaderOffset();
refresh();
// Personal notes: keep work, scene and line IDs stable across script revisions.
const WORK_ID = work.id;
const storageKey = 'voiceplay:memos:v1:' + WORK_ID;
const add = document.getElementById('addMemo'), panelMemo = document.getElementById('memoPanel'), inner = document.getElementById('memoInner');
let notes = [], pending = null, storageOK = true;
try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(data))
        notes = data;
}
catch (e) {
    storageOK = false;
}
function saveNotes() {
    try {
        localStorage.setItem(storageKey, JSON.stringify(notes));
        storageOK = true;
        return true;
    }
    catch (e) {
        storageOK = false;
        alert('保存できません。ブラウザの保存設定や空き容量を確認してください。');
        return false;
    }
}
function node(tag, txt, cls) {
    const n = document.createElement(tag);
    if (txt !== undefined)
        n.textContent = txt;
    if (cls)
        n.className = cls;
    return n;
}
function btn(txt, fn) {
    const b = node('button', txt);
    b.type = 'button';
    b.onclick = fn;
    return b;
}
function closeMemo() {
    panelMemo.hidden = true;
    inner.replaceChildren();
    pending = null;
    add.hidden = true;
}
function memoPanelTitle(title) {
    inner.replaceChildren();
    panelMemo.hidden = false;
    const head = node('div', undefined, 'memo-tools');
    head.append(node('h3', title), btn('閉じる', closeMemo));
    inner.append(head);
}
function lines() {
    return Array.from(document.querySelectorAll('.speech'));
}
function locate(n) {
    const line = lines().find(e => e.dataset.lineId === n.lineId && e.dataset.sceneId === n.sceneId);
    if (!line)
        return null;
    const s = line.querySelector('.speech-text').textContent;
    if (s === n.original && s.slice(n.start, n.end) === n.quote)
        return { line, start: n.start, end: n.end };
    // Only relocate an exact, unique quote with matching nearby context; otherwise require review.
    let hits = [], i = -1;
    while ((i = s.indexOf(n.quote, i + 1)) !== -1) {
        const before = s.slice(Math.max(0, i - n.before.length), i), after = s.slice(i + n.quote.length, i + n.quote.length + n.after.length);
        if ((n.before || n.after) && before === n.before && after === n.after)
            hits.push(i);
    }
    return hits.length === 1 ? { line, start: hits[0], end: hits[0] + n.quote.length } : null;
}
function renderMarks() {
    for (const line of lines()) {
        const body = line.querySelector('.speech-text');
        const s = body.textContent;
        let spans = [];
        for (const n of notes) {
            const loc = locate(n);
            if (loc && loc.line === line)
                spans.push({ ...loc, n });
        }
        spans.sort((a, b) => a.start - b.start || a.end - b.end);
        body.replaceChildren();
        let pos = 0;
        for (const x of spans) {
            if (x.start < pos)
                continue;
            body.append(document.createTextNode(s.slice(pos, x.start)));
            const mark = node('mark', s.slice(x.start, x.end), 'memo-mark');
            mark.tabIndex = 0;
            mark.setAttribute('role', 'button');
            mark.setAttribute('aria-label', '個人メモを表示');
            mark.onclick = () => {
                if (window.getSelection()?.isCollapsed)
                    showNote(x.n);
            };
            mark.onkeydown = e => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    showNote(x.n);
                }
            };
            body.append(mark);
            pos = x.end;
        }
        body.append(document.createTextNode(s.slice(pos)));
    }
}
function selectionAnchor() {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount)
        return null;
    const r = sel.getRangeAt(0);
    const el = n => n.nodeType === 1 ? n : n.parentElement;
    const a = el(r.startContainer)?.closest('.speech-text'), b = el(r.endContainer)?.closest('.speech-text');
    if (!a || a !== b)
        return null;
    const quote = r.toString();
    if (!quote.trim())
        return null;
    const pre = document.createRange();
    pre.selectNodeContents(a);
    pre.setEnd(r.startContainer, r.startOffset);
    const start = pre.toString().length;
    const s = a.textContent;
    const end = start + quote.length;
    if (s.slice(start, end) !== quote)
        return null;
    const line = a.closest('.speech');
    return { sceneId: line.dataset.sceneId, lineId: line.dataset.lineId, quote, start, end, original: s, before: s.slice(Math.max(0, start - 24), start), after: s.slice(end, end + 24) };
}
function selectionChanged() {
    if (!panelMemo.hidden)
        return;
    const a = selectionAnchor();
    if (a) {
        pending = a;
        add.hidden = false;
    }
    else {
        add.hidden = true;
        pending = null;
    }
}
document.addEventListener('selectionchange', selectionChanged);
// Prevent a mouse click on the toolbar from collapsing the selection before capture.
add.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse')
        e.preventDefault();
});
add.onclick = () => {
    const a = selectionAnchor() || pending;
    if (!a) {
        alert('同じセリフ内の文章を選択してください。');
        return;
    }
    window.getSelection()?.removeAllRanges();
    editNote(null, a);
};
function editNote(n, anchor) {
    memoPanelTitle(n ? 'メモを編集' : '個人メモを追加');
    add.hidden = true;
    inner.append(node('p', '選択箇所：' + anchor.quote, 'memo-quote'));
    const t = node('textarea');
    t.value = n ? n.text : '';
    t.placeholder = 'メモを入力';
    t.setAttribute('aria-label', 'メモ内容');
    inner.append(t);
    const actions = node('div', undefined, 'memo-tools');
    actions.append(btn('保存', () => {
        if (!t.value.trim()) {
            t.focus();
            return;
        }
        const old = notes.slice();
        if (n) {
            notes = notes.map(x => x.id === n.id ? { ...x, text: t.value.trim() } : x);
        }
        else {
            notes.push({ ...anchor, id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2), text: t.value.trim() });
        }
        if (!saveNotes()) {
            notes = old;
            return;
        }
        closeMemo();
        renderMarks();
    }), btn('キャンセル', closeMemo));
    inner.append(actions);
}
function showNote(n) {
    memoPanelTitle('個人メモ');
    inner.append(node('p', '選択箇所：' + n.quote, 'memo-quote'), node('p', n.text));
    const actions = node('div', undefined, 'memo-tools');
    actions.append(btn('編集', () => editNote(n, n)), btn('削除', () => {
        if (!confirm('このメモを削除しますか？'))
            return;
        const old = notes;
        notes = notes.filter(x => x.id !== n.id);
        if (!saveNotes()) {
            notes = old;
            return;
        }
        closeMemo();
        renderMarks();
    }), btn('一覧へ', showList));
    inner.append(actions);
}
function showList() {
    memoPanelTitle('個人メモ一覧');
    add.hidden = true;
    inner.append(node('p', 'このブラウザに保存される個人用メモです。', 'memo-small'));
    if (!storageOK)
        inner.append(node('p', '保存領域を読み込めませんでした。'));
    if (!notes.length)
        inner.append(node('p', 'メモはまだありません。'));
    for (const n of notes) {
        const loc = locate(n);
        const item = node('div', undefined, 'memo-item');
        item.append(node('div', '「' + n.quote + '」', 'memo-quote'), node('div', n.text));
        if (!loc)
            item.append(node('div', '要確認：元の箇所に紐付けできません', 'memo-small'));
        const actions = node('div', undefined, 'memo-tools');
        if (loc)
            actions.append(btn('該当箇所へ', () => {
                closeMemo();
                loc.line.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }));
        actions.append(btn('詳細・編集', () => showNote(n)));
        item.append(actions);
        inner.append(item);
    }
}
document.getElementById('memoList').onclick = showList;
renderMarks();
