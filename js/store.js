window.Store = (() => {
    const key = 'voiceplay:works:v1';
    const deletedKey = 'voiceplay:deleted:v1';

    // ローカル保存台本の取得
    function locals() {
        try {
            return JSON.parse(
                localStorage.getItem(key) || '{}'
            );
        }
        catch (e) {
            return {};
        }
    }

    // 削除済み台本IDの取得
    function deleted() {
        try {
            return JSON.parse(
                localStorage.getItem(deletedKey) || '[]'
            );
        }
        catch (e) {
            return [];
        }
    }

    // 台本一覧の取得
    function all() {
        const works = {};

        // 公開台本を登録
        window.PUBLISHED_WORKS.forEach(function (work) {
            works[work.id] = work;
        });

        // ローカル保存分を優先
        const savedWorks = locals();

        Object.keys(savedWorks).forEach(function (id) {
            works[id] = savedWorks[id];
        });

        // 削除済み台本を除外
        deleted().forEach(function (id) {
            delete works[id];
        });

        return works;
    }

    // 台本の保存
    function save(w) {
        const a = locals();
        a[w.id] = w;

        localStorage.setItem(
            key,
            JSON.stringify(a)
        );

        // 再保存された台本は削除対象から外す
        const ids = deleted().filter(function (id) {
            return id !== w.id;
        });

        localStorage.setItem(
            deletedKey,
            JSON.stringify(ids)
        );
    }

    // 台本の削除
    function remove(id) {
        const a = locals();

        delete a[id];

        localStorage.setItem(
            key,
            JSON.stringify(a)
        );

        // 公開台本の場合は非表示対象に登録
        if (published(id)) {
            const ids = deleted();

            if (!ids.includes(id)) {
                ids.push(id);
            }

            localStorage.setItem(
                deletedKey,
                JSON.stringify(ids)
            );
        }
    }

    // 作品IDの生成
    function uid() {
        return Date.now().toString(36)
            + '-'
            + Math.random().toString(36).slice(2, 10);
    }

    // 公開台本かどうか
    function published(id) {
        return window.PUBLISHED_WORKS.some(
            function (w) {
                return w.id === id;
            }
        );
    }

    // 台本を1作品ずつJSONで書き出す
    function exportWork(id) {
        const work = all()[id];

        if (!work) {
            alert('作品が見つかりません。');
            return;
        }

        let json;

        try {
            // JSONを生成し、ダウンロード前に構文を検証する
            json = JSON.stringify(work, null, 4);
            JSON.parse(json);
        }
        catch (error) {
            alert('JSONの書き出しに失敗しました。台本の内容を確認してください。');
            console.error('JSON書き出しエラー:', error);
            return;
        }

        // 末尾には文字列の「\\n」ではなく実際の改行を付ける
        const blob = new Blob([json + '\n'], {
            type: 'application/json'
        });

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');

        a.href = url;
        a.download = work.id + '.json';
        a.click();

        setTimeout(function () {
            URL.revokeObjectURL(url);
        }, 1000);
    }

    return {
        all,
        get: id => all()[id],
        save,
        remove,
        uid,
        exportWork,
        published
    };
})();