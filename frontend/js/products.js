const $ = id => document.getElementById(id);

function setState(state, msg = '') {
    $('loading').style.display     = state === 'loading' ? 'block' : 'none';
    $('error-state').style.display = state === 'error'   ? 'block' : 'none';
    $('products-grid').style.display = state === 'ok'    ? 'block' : 'none';
    if (state === 'error') {
        $('error-msg').textContent           = msg;
        $('product-count-label').textContent = 'Błąd ładowania produktów';
    }
}


function renderProducts(items) {
    $('product-count-label').textContent =
        `${items.length} produkt${items.length !== 1 ? 'ów' : ''} znalezionych`;

    $('products-grid').innerHTML = items.map(p => `
        <div style="border:1px solid #ddd; border-radius:6px; padding:12px; margin-bottom:8px;">
            <strong>#${p.id} – ${p.name}</strong>
            <span> · ${p.category || 'Bez kategorii'}</span>
            <span> · ${p.price} PLN</span>
        </div>
    `).join('');
}

async function loadProducts() {
    setState('loading');
    try {
        const res = await fetch(`${API_BASE}/api/items`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        renderProducts(await res.json());
        setState('ok');
    } catch (e) {
        setState('error', `Nie można załadować produktów: ${e.message}`);
    }
}


$('toggle-form-btn').addEventListener('click', () => {
    const w = $('add-form-wrapper');
    w.style.display = w.style.display === 'none' ? 'block' : 'none';
    $('form-message').textContent = '';
});

$('cancel-form-btn').addEventListener('click', () => {
    $('add-form-wrapper').style.display = 'none';
    $('form-message').textContent = '';
});

$('submit-product-btn').addEventListener('click', async () => {
    const name     = $('prod-name').value.trim();
    const price    = $('prod-price').value.trim();
    const category = $('prod-category').value.trim();

    if (!name) { $('form-message').textContent = '⚠ Nazwa produktu jest wymagana.'; return; }

    try {
        const res = await fetch(`${API_BASE}/api/items`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, price: parseFloat(price) || 0, category })
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const created = await res.json();
        $('form-message').textContent = `✓ Dodano "${created.name}" (ID: ${created.id})`;
        ['prod-name', 'prod-price', 'prod-category'].forEach(id => $(id).value = '');
        await loadProducts();
    } catch (e) {
        $('form-message').textContent = `⚠ Błąd: ${e.message}`;
    }
});

$('refresh-btn').addEventListener('click', loadProducts);

loadProducts();
