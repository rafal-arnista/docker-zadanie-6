const $ = id => document.getElementById(id);

function setState(state, msg = '') {
    $('stats-loading').style.display = state === 'loading' ? 'block' : 'none';
    $('stats-error').style.display   = state === 'error'   ? 'block' : 'none';
    $('stats-content').style.display = state === 'ok'      ? 'block' : 'none';
    if (state === 'error') $('stats-error-msg').textContent = msg;
}

function formatUptime(seconds) {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
}

function escHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function loadStats() {
    setState('loading');
    try {
        const res = await fetch(`${API_BASE}/api/stats`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        const cacheStatus = res.headers.get('X-Cache-Status') || '—';
        const uptime      = data.uptime ?? 0;

        $('stat-total').textContent    = data.totalProducts ?? '—';
        $('stat-instance').textContent = data.instanceId    ?? '—';
        $('stat-uptime').textContent   = formatUptime(uptime);
        $('stat-cache').textContent    = cacheStatus;

        $('meta-tbody').innerHTML = [
            ['Instance ID',    data.instanceId],
            ['Node version',   data.nodeVersion],
            ['Total Products', data.totalProducts],
            ['Uptime (s)',     uptime.toFixed(2)],
            ['Timestamp',      data.timestamp],
            ['Cache Status',   cacheStatus],
        ].map(([k, v]) =>
            `<tr><td>${k}</td><td>${escHtml(String(v ?? '—'))}</td></tr>`
        ).join('');

        setState('ok');
    } catch (e) {
        setState('error', `Nie można załadować statystyk: ${e.message}`);
    }
}

$('refresh-stats-btn').addEventListener('click', loadStats);

loadStats();
