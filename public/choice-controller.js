(() => {
  const form = document.getElementById('choice-add');
  if (!form) return;
  const api = window.BtechChoices, colleges = JSON.parse(document.getElementById('catalogue-data').textContent);
  const bySlug = new Map(colleges.map(c => [c.slug, c])), key = 'btech:preference-list';
  const list = document.getElementById('choice-rows'), status = document.getElementById('choice-status');
  const exportButton = document.getElementById('choice-export'), printButton = document.getElementById('choice-print');
  const e = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function read(name) { try { return JSON.parse(localStorage.getItem(name)); } catch { return null; } }
  let rows = api.clean(read(key), colleges);
  function save(message) {
    try { localStorage.setItem(key, JSON.stringify(rows)); status.textContent = message + ' Saved on this browser.'; }
    catch { status.textContent = message + ' Browser storage is unavailable. Export before leaving; these changes last only for this visit.'; }
  }
  function renderOptions() {
    const query = form.elements.search.value.trim().toLowerCase();
    const matches = colleges.filter(c => !rows.some(row => row.slug === c.slug) && (!query || (c.name + ' ' + c.city + ' ' + c.state).toLowerCase().includes(query)));
    form.elements.college.innerHTML = '<option value="">Choose a college</option>' + matches.map(c => `<option value="${e(c.slug)}">${e(c.name)} · ${e(c.state)}</option>`).join('');
    document.getElementById('choice-search-status').textContent = matches.length + ' colleges available to add.';
  }
  function render() {
    list.innerHTML = rows.length ? rows.map((row, index) => { const c = bySlug.get(row.slug); return `<article class="choice-row" data-choice="${e(row.slug)}"><div class="choice-priority" aria-label="Priority ${index + 1}">${index + 1}</div><div class="choice-detail"><h2><a href="/colleges/${e(c.slug)}/">${e(c.name)}</a></h2><p>${e(c.city)} · ${e(c.state)}</p><a href="/colleges/${e(c.slug)}/#main">Check college details &amp; sources →</a><label class="no-print">Personal note<textarea data-choice-note maxlength="1000" rows="2" placeholder="Why this college? Questions about the programme, costs or location…">${e(row.note)}</textarea></label><p class="choice-print-note">${e(row.note)}</p><div class="button-row no-print"><button type="button" class="text-button" data-choice-action="up" aria-label="Move ${e(c.name)} higher" ${index === 0 ? 'disabled' : ''}>↑ Higher</button><button type="button" class="text-button" data-choice-action="down" aria-label="Move ${e(c.name)} lower" ${index === rows.length - 1 ? 'disabled' : ''}>↓ Lower</button><button type="button" class="text-button" data-choice-action="remove">Remove</button></div></div></article>`; }).join('') : '<div class="journey-empty"><h2>Start with the colleges that matter to you.</h2><p>Add a college below, or copy your browser shortlist. Then put your preferred college first.</p><a href="/colleges/">Explore colleges →</a></div>';
    exportButton.disabled = printButton.disabled = !rows.length;
    document.getElementById('choice-count').textContent = rows.length + ' colleges in your preference list';
    renderOptions();
  }
  form.elements.search.addEventListener('input', renderOptions);
  form.addEventListener('submit', event => {
    event.preventDefault(); const slug = form.elements.college.value;
    if (!bySlug.has(slug) || rows.some(row => row.slug === slug)) return;
    if (rows.length >= 100) { status.textContent = 'This list supports up to 100 colleges.'; return; }
    rows.push({ slug, note: '' }); save('College added.'); render();
  });
  document.getElementById('choice-import').addEventListener('click', () => {
    const saved = read('btech:saved');
    rows = api.clean([...rows, ...(Array.isArray(saved) ? saved.map(slug => ({ slug, note: '' })) : [])], colleges);
    save('Browser shortlist copied; existing notes and priorities retained.'); render();
  });
  list.addEventListener('click', event => {
    const button = event.target.closest('[data-choice-action]'); if (!button) return;
    const slug = button.closest('[data-choice]').dataset.choice;
    rows = button.dataset.choiceAction === 'remove' ? rows.filter(row => row.slug !== slug) : api.move(rows, slug, button.dataset.choiceAction === 'up' ? -1 : 1);
    save(button.dataset.choiceAction === 'remove' ? 'College removed from this preference list.' : 'Preference order updated.'); render();
  });
  list.addEventListener('input', event => {
    if (!event.target.matches('[data-choice-note]')) return;
    const card = event.target.closest('[data-choice]'), row = rows.find(item => item.slug === card.dataset.choice);
    if (!row) return; row.note = event.target.value.slice(0, 1000); card.querySelector('.choice-print-note').textContent = row.note; save('Note updated.');
  });
  exportButton.addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob([api.csv(rows, colleges)], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url; link.download = 'btechhelpline-preferences.csv'; document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    status.textContent = 'CSV prepared with your priority order and personal notes.';
  });
  printButton.addEventListener('click', () => window.print());
  render();
})();
