const list = document.getElementById('list');
for (const w of Object.values(Store.all())) {
    const card = document.createElement('article');
    const a = document.createElement('a');
    a.href = 'reader.html?id=' + encodeURIComponent(w.id);
    a.textContent = w.title;
    const h = document.createElement('h2');
    h.append(a);
    card.append(h);
    const p = document.createElement('p');
    p.textContent = w.subtitle || '';
    card.append(p);
    const edit = document.createElement('a');
    edit.href = 'editor.html?id=' + encodeURIComponent(w.id);
    edit.textContent = '編集する';
    card.append(edit);
    list.append(card);
}
document.getElementById('export').onclick = Store.exportAll;
