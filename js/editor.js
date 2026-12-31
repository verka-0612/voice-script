const $ = id => document.getElementById(id), id = new URLSearchParams(location.search).get('id');
const existing = id ? Store.get(id) : null;
if (id && !existing) {
    document.body.textContent = '作品が見つかりません。';
    throw Error('作品なし');
}
let work = existing ? JSON.parse(JSON.stringify(existing)) : { id: Store.uid(), title: '', subtitle: '', intro: '', roles: [], events: [] };
if (existing) {
    $('heading').textContent = '台本を編集';
    $('back').hidden = false;
    $('back').href = 'reader.html?id=' + encodeURIComponent(id);
}
$('title').value = work.title;
$('sub').value = work.subtitle || '';
$('intro').value = work.intro || '';
$('roles').value = (work.roles || []).join('\n');
let dirty = false;
function changed() {
    dirty = true;
    $('status').textContent = '未保存の変更があります。';
}
document.querySelectorAll('input,textarea').forEach(e => e.addEventListener('input', changed));
function el(tag, txt) {
    const n = document.createElement(tag);
    if (txt !== undefined)
        n.textContent = txt;
    return n;
}
function button(txt, fn) {
    const b = el('button', txt);
    b.type = 'button';
    b.onclick = fn;
    return b;
}
function add(type) {
    const raw = $('insertAfter').value.trim();
    const n = raw === '' ? work.events.length : Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > work.events.length) {
        $('insertStatus').textContent = '0 から ' + work.events.length + ' までの整数を入力してください。';
        return;
    }
    work.events.splice(n, 0, { type, id: Store.uid(), text: '', ...(type === 'speech' ? { role: '', note: '' } : {}) });
    $('insertAfter').value = String(n + 1);
    $('insertStatus').textContent = '';
    changed();
    render();
    $('entries').children[n]?.scrollIntoView({ block: 'nearest' });
}
const types = [['section', '場面'], ['speech', 'セリフ'], ['cue', 'ト書き']];
for (const [type, label] of types)
    $('addTop').append(button('＋ ' + label, () => add(type)));
function field(parent, label, value, fn, multi = false) {
    const l = el('label', label), v = el(multi ? 'textarea' : 'input');
    v.value = value || '';
    v.oninput = () => {
        fn(v.value);
        changed();
    };
    l.append(v);
    parent.append(l);
}
function render() {
    const root = $('entries');
    root.replaceChildren();
    work.events.forEach((e, i) => {
        const a = el('article');
        a.className = 'entry';
        a.append(el('h3', (i + 1) + '. ' + (types.find(t => t[0] === e.type)?.[1] || e.type)));
        if (e.type === 'speech') {
            field(a, '役名', e.role, v => e.role = v);
            field(a, '補足（例：ナレーション）', e.note, v => e.note = v);
        }
        field(a, e.type === 'section' ? '場面名' : '本文', e.text, v => e.text = v, e.type !== 'section');
        const actions = el('div');
        actions.className = 'actions';
        const up = button('↑ 上へ', () => {
            if (i > 0) {
                [work.events[i - 1], work.events[i]] = [work.events[i], work.events[i - 1]];
                changed();
                render();
            }
        });
        up.disabled = i === 0;
        const down = button('↓ 下へ', () => {
            if (i < work.events.length - 1) {
                [work.events[i + 1], work.events[i]] = [work.events[i], work.events[i + 1]];
                changed();
                render();
            }
        });
        down.disabled = i === work.events.length - 1;
        actions.append(up, down, button('削除', () => {
            if (confirm('この項目を削除しますか？')) {
                work.events.splice(i, 1);
                changed();
                render();
            }
        }));
        a.append(actions);
        root.append(a);
    });
}
// 一括取り込みは新規作成時だけ有効。既存作品を誤って上書きしない。
const importFile = $('importFile');
const importButton = $('importButton');
const importStatus = $('importStatus');
if (existing) {
    $('importPanel').hidden = true;
}
else {
    importFile.onchange = function () {
        importButton.disabled = !importFile.files.length;
        importStatus.textContent = '';
    };
    importButton.onclick = async function () {
        const file = importFile.files[0];
        if (!file) return;
        if (!/\.txt$/i.test(file.name)) {
            importStatus.textContent = 'TXTファイルを選択してください。';
            return;
        }
        if (dirty && !confirm('現在の入力内容を取り込み内容で置き換えますか？')) return;
        importButton.disabled = true;
        try {
            const imported = ScriptImport.parse(await file.text());
            // 解析が成功してから画面を更新する。保存は利用者が明示的に行う。
            imported.events.forEach(function (entry) { entry.id = Store.uid(); });
            work = { id: work.id, ...imported };
            $('title').value = work.title;
            $('sub').value = work.subtitle;
            $('intro').value = work.intro;
            $('roles').value = work.roles.join('\n');
            $('insertAfter').value = '';
            $('insertStatus').textContent = '';
            render();
            changed();
            importStatus.textContent = '取り込みました。内容を確認・修正してから保存してください。';
        }
        catch (error) {
            importStatus.textContent = '取り込みできませんでした。' + error.message;
        }
        finally {
            importButton.disabled = false;
        }
    };
}
function save() {
    if (!$('title').value.trim()) {
        $('status').textContent = 'タイトルを入力してください。';
        $('title').focus();
        return false;
    }
    if (work.events.some(e => !e.text.trim() || (e.type === 'speech' && !e.role.trim()))) {
        $('status').textContent = '空の本文・場面名・役名を入力するか削除してください。';
        return false;
    }
    work.title = $('title').value.trim();
    work.subtitle = $('sub').value.trim();
    work.intro = $('intro').value;
    const roles = $('roles').value.split('\n').map(s => s.trim()).filter(Boolean);
    for (const e of work.events)
        if (e.type === 'speech') {
            e.role = e.role.trim();
            const r = e.role + (e.note === 'ナレーション' ? '（ナレーション）' : '');
            roles.push(r);
        }
    work.roles = [...new Set(roles)];
    $('roles').value = work.roles.join('\n');
    try {
        Store.save(work);
        dirty = false;
        history.replaceState(null, '', 'editor.html?id=' + encodeURIComponent(work.id));
        $('back').hidden = false;
        $('back').href = 'reader.html?id=' + encodeURIComponent(work.id);
        $('heading').textContent = '台本を編集';
        $('status').textContent = 'このブラウザに保存しました。';
        return true;
    }
    catch (e) {
        $('status').textContent = '保存に失敗しました。ブラウザの保存設定を確認してください。';
        return false;
    }
}
$('save').onclick = save;
$('saveBottom').onclick = save;
$('preview').onclick = () => {
    if (save())
        location.href = 'reader.html?id=' + encodeURIComponent(work.id);
};
window.addEventListener('beforeunload', e => {
    if (dirty) {
        e.preventDefault();
        e.returnValue = '';
    }
});
render();
