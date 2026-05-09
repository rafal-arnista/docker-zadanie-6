(async () => {
  try {
    const res = await fetch(`${API_BASE}/api/stats`);
    const data = await res.json();
    const el = document.getElementById('hero-count');
    if (el && data.totalProducts !== undefined) {
      el.textContent = data.totalProducts;
    }
  } catch {
    const el = document.getElementById('hero-count');
    if (el) el.textContent = '—';
  }
})();
