// 公開台本を読み込んでから各ページを起動する
(async function () {
    const page = document.currentScript.dataset.page;
    const notice = document.createElement('p');
    notice.textContent = '台本を読み込み中です。';
    notice.setAttribute('role', 'status');
    document.body.prepend(notice);

    // 読み込み順を保証するため、スクリプトを順番に追加する
    function loadScript(path) {
        return new Promise(function (resolve, reject) {
            const script = document.createElement('script');
            script.src = path;
            script.onload = resolve;
            script.onerror = function () {
                reject(new Error(path + ' の読み込みに失敗しました。'));
            };
            document.body.append(script);
        });
    }

    async function loadJSON(path) {
        const response = await fetch(path);
        if (!response.ok) {
            throw new Error(path + ' の読み込みに失敗しました（HTTP ' + response.status + '）。');
        }
        return await response.json();
    }

    try {
        const files = await loadJSON('works/index.json');
        if (!Array.isArray(files) || !files.every(function (name) {
            return typeof name === 'string' && /^[a-zA-Z0-9_-]+\\.json$/.test(name);
        })) {
            throw new Error('works/index.json の形式が正しくありません。');
        }

        // 1件でも読み込みに失敗した場合は起動を中止する
        const works = await Promise.all(files.map(function (name) {
            return loadJSON('works/' + name);
        }));

        if (!works.every(function (work) {
            return work && typeof work.id === 'string'
                && typeof work.title === 'string'
                && Array.isArray(work.events);
        })) {
            throw new Error('台本JSONの形式が正しくありません。');
        }

        window.PUBLISHED_WORKS = works;
        await loadScript('js/store.js');
        notice.remove();
        await loadScript('js/' + page + '.js');
    }
    catch (error) {
        notice.textContent = '台本の読み込みに失敗しました。' + error.message;
        if (!notice.isConnected) {
            document.body.prepend(notice);
        }
        console.error(error);
    }
})();
