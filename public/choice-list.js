(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BtechChoices = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function clean(value, colleges) {
    const known = new Set(colleges.map(c => c.slug)), seen = new Set();
    return (Array.isArray(value) ? value : []).filter(row => row && typeof row.slug === 'string' && known.has(row.slug) && !seen.has(row.slug) && seen.add(row.slug)).slice(0, 100).map(row => ({ slug: row.slug, note: typeof row.note === 'string' ? row.note.slice(0, 1000) : '' }));
  }
  function move(rows, slug, direction) {
    const result = rows.map(row => ({ ...row }));
    const from = result.findIndex(row => row.slug === slug), to = from + direction;
    if (from >= 0 && (direction === -1 || direction === 1) && to >= 0 && to < result.length) [result[from], result[to]] = [result[to], result[from]];
    return result;
  }
  const cell = value => { let text = String(value ?? ''); if (/^\s*[=+\-@]|^[\t\r\n]/.test(text)) text = "'" + text; return '"' + text.replace(/"/g, '""') + '"'; };
  function csv(rows, colleges) {
    const known = new Map(colleges.map(c => [c.slug, c]));
    return '\uFEFF' + [['Priority', 'College', 'City', 'State', 'College page', 'Personal note'], ...clean(rows, colleges).map((row, index) => { const c = known.get(row.slug); return [index + 1, c.name, c.city, c.state, 'https://www.btechhelpline.com/colleges/' + c.slug + '/', row.note]; })].map(row => row.map(cell).join(',')).join('\r\n');
  }
  return { clean, move, csv };
});
