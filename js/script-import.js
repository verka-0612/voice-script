// テンプレートTXTを編集画面の作品データへ変換する。
// DOMや保存処理とは分離し、書式の変更箇所を一か所にまとめる。
window.ScriptImport = (function () {
    function parse(source) {
        const lines = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n');
        const result = { title: '', subtitle: '', intro: '', roles: [], events: [] };
        const memo = [];
        const characterNotes = [];
        let area = '';
        let pending = null;
        let ended = false;
        const seen = new Set();

        function fail(line, message) {
            throw new Error((line + 1) + '行目：' + message);
        }

        function finishSpeech() {
            if (pending) {
                pending.text = pending.text.trim();
                if (!pending.text) {
                    fail(pending.line, 'セリフの本文がありません。');
                }
                delete pending.line;
                pending = null;
            }
        }

        function event(type, text, extra = {}) {
            result.events.push({ type, text, ...extra });
        }

        for (let i = 0; i < lines.length; i++) {
            const raw = lines[i];
            const line = raw.trim();
            if (!line) {
                if (pending && pending.text) pending.text += '\n';
                continue;
            }
            if (ended) fail(i, '【終】の後に内容があります。');
            if (!result.title) {
                const title = line.match(/^声劇台本『(.+)』$/);
                if (!title || !title[1].trim()) fail(i, '先頭に「声劇台本『作品名』」を記入してください。');
                result.title = title[1].trim();
                continue;
            }
            const headers = { '【企画・上演メモ】': 'memo', '【登場人物】': 'roles', '【本編】': 'body' };
            if (Object.prototype.hasOwnProperty.call(headers, line)) {
                finishSpeech();
                const next = headers[line];
                if (seen.has(next)) fail(i, '見出しが重複しています。');
                if ((next === 'memo' && area !== '') || (next === 'roles' && area !== 'memo') || (next === 'body' && area !== 'roles')) {
                    fail(i, '見出しの順序を確認してください。');
                }
                seen.add(next);
                area = next;
                continue;
            }
            if (line === '【終】') {
                finishSpeech();
                if (area !== 'body') fail(i, '【本編】の後に【終】を記入してください。');
                ended = true;
                continue;
            }
            if (area === 'memo') {
                memo.push(raw);
            }
            else if (area === 'roles') {
                const role = line.match(/^(.+?)(?:[（(]([^）)]+)[）)])?［(.+)］$/);
                if (!role || !role[1].trim()) fail(i, '登場人物は「役名（ふりがな）［役柄］」の形式で記入してください。');
                const name = role[1].trim();
                if (result.roles.includes(name)) fail(i, '役名が重複しています：' + name);
                result.roles.push(name);
                characterNotes.push(line);
            }
            else if (area === 'body') {
                const scene = line.match(/^【(場面\s*\d+\s*[：:][^】]+)】$/);
                const speech = line.match(/^([^：:]+)[：:]\s*$/);
                const cue = line.match(/^[（(](.+)[）)]$/);
                if (scene) {
                    finishSpeech();
                    event('section', scene[1].trim());
                }
                else if (cue) {
                    finishSpeech();
                    event('cue', line);
                }
                else if (speech) {
                    finishSpeech();
                    const role = speech[1].trim();
                    if (!result.roles.includes(role)) fail(i, '登場人物にない役名です：' + role);
                    event('speech', '', { role, note: '' });
                    pending = result.events[result.events.length - 1];
                    pending.line = i;
                }
                else if (pending && !line.startsWith('【')) {
                    pending.text += (pending.text ? '\n' : '') + raw;
                }
                else {
                    fail(i, '場面・役名・ト書きの書式を確認してください。');
                }
            }
            else {
                fail(i, '見出しを確認してください。');
            }
        }
        if (!ended) throw new Error('末尾に【終】がありません。');
        if (!result.events.length) throw new Error('本編に場面・セリフ・ト書きがありません。');
        result.intro = ['【企画・上演メモ】', ...memo, '', '【登場人物】', ...characterNotes].join('\n').trim();
        return result;
    }
    return { parse };
})();
