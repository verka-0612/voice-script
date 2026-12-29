const list = document.getElementById('list');

for (const w of Object.values(Store.all())) {
    const card = document.createElement('article');

    // 台本タイトル
    const a = document.createElement('a');
    a.href = 'reader.html?id=' + encodeURIComponent(w.id);
    a.textContent = w.title;

    const h = document.createElement('h2');
    h.append(a);
    card.append(h);

    // サブタイトル
    const p = document.createElement('p');
    p.textContent = w.subtitle || '';
    card.append(p);

    // ボタン配置用
    const actions = document.createElement('div');
    actions.className = 'actions work-actions';

    // 編集ボタン
    const edit = document.createElement('a');
    edit.href = 'editor.html?id=' + encodeURIComponent(w.id);
    edit.textContent = '編集する';
    actions.append(edit);

    // 削除ボタン
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'danger';
    remove.textContent = '削除する';

    remove.onclick = function () {
        // 削除前の確認
        const result = confirm(
            '「' + w.title + '」を削除しますか？'
        );

        if (!result) {
            return;
        }

        Store.remove(w.id);

        // 一覧から削除
        card.remove();

        alert('台本を削除しました。');
    };

    // 公開用JSONの書き出し
    const exportButton = document.createElement('button');
    exportButton.type = 'button';
    exportButton.textContent = 'JSON書き出し';
    exportButton.onclick = function () {
        Store.exportWork(w.id);
    };
    actions.append(exportButton);

    actions.append(remove);
    card.append(actions);
    list.append(card);
}

document.getElementById('export').onclick = Store.exportAll;