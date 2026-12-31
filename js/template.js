// 表示とダウンロードには同じテンプレートを使用する。
(async function () {
    const status = document.getElementById('templateStatus');
    const download = document.getElementById('download');
    try {
        const response = await fetch('templates/script-template.txt');
        if (!response.ok) {
            throw new Error('HTTP ' + response.status);
        }
        const template = await response.text();
        document.getElementById('templateText').textContent = template;
        download.disabled = false;
        download.onclick = function () {
            const blob = new Blob([template], { type: 'text/plain;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = 'script-template.txt';
            document.body.append(link);
            link.click();
            link.remove();
            setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        };
    }
    catch (error) {
        status.textContent = 'テンプレートを読み込めませんでした。' + error.message;
    }
})();
