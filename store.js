window.Store = (() => {
    const key = 'voiceplay:works:v1';
    function locals() {
        try {
            return JSON.parse(localStorage.getItem(key) || '{}');
        }
        catch (e) {
            return {};
        }
    }
    function all() {
        return { ...Object.fromEntries(window.PUBLISHED_WORKS.map(w => [w.id, w])), ...locals() };
    }
    function save(w) {
        const a = locals();
        a[w.id] = w;
        localStorage.setItem(key, JSON.stringify(a));
    }
    function remove(id) {
        const a = locals();
        delete a[id];
        localStorage.setItem(key, JSON.stringify(a));
    }
    function uid() {
        return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }
    function exportAll() {
        const blob = new Blob(['window.PUBLISHED_WORKS = ' + JSON.stringify(Object.values(all()), null, 2) + ';\n'], { type: 'text/javascript' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'works.js';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    return { all, get: id => all()[id], save, remove, uid, exportAll, published: id => window.PUBLISHED_WORKS.some(w => w.id === id) };
})();
