(() => {
  const root = document.getElementById('saathi-widget'); if (!root) return;
  const node = id => document.getElementById(id);
  const launcher = node('saathi-launcher'), panel = node('saathi-panel'), chat = node('saathi-chat'), callback = node('saathi-callback-view');
  const questionForm = node('saathi-question'), callbackForm = node('saathi-callback'), status = node('saathi-status'), log = node('saathi-log');
  let language = 'en', asking = false, submitting = false;
  const say = (en, hi) => language === 'hi' ? hi : en;
  const notice = (text, error = false) => { status.textContent = text; status.classList.toggle('error', error); };
  function open() { panel.hidden = false; launcher.setAttribute('aria-expanded', 'true'); root.querySelector('[data-saathi-prompt]').focus(); }
  function close() { panel.hidden = true; launcher.setAttribute('aria-expanded', 'false'); launcher.focus(); }
  function showCallback() { chat.hidden = true; callback.hidden = false; callbackForm.elements.name.focus(); }
  function showChat() { callback.hidden = true; chat.hidden = false; questionForm.elements.question.focus(); }
  function bubble(text, student = false) {
    const box = document.createElement('article'); box.className = 'saathi-bubble' + (student ? ' student' : '');
    const name = document.createElement('strong'); name.textContent = student ? say('You', 'आप') : 'BTech Saathi';
    const message = document.createElement('p'); message.textContent = text; box.append(name, message); log.append(box);
    while (log.children.length > 40) log.firstElementChild.remove();
    return box;
  }
  async function request(url, payload, auth = false) {
    let token = ''; if (auth) try { token = localStorage.getItem('token') || ''; } catch {}
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(payload), signal: AbortSignal.timeout(auth ? 45000 : 15000) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.success) throw new Error(result.error || say('Service unavailable. Please retry shortly or call the team.', 'सेवा उपलब्ध नहीं है। थोड़ी देर बाद कोशिश करें या टीम को कॉल करें।'));
    return result.data;
  }
  async function ask(text) {
    if (asking || !text.trim()) return;
    asking = true; const send = questionForm.querySelector('[type=submit]'); send.disabled = true;
    bubble(text, true); notice(say('Finding guidance…', 'गाइड में जानकारी खोज रहा हूँ…'));
    try {
      const data = await request('/api/tools/saathi', { message: text, language });
      const box = bubble(data.answer);
      for (const item of (data.links || []).slice(0, 6)) {
        let url; try { url = new URL(item.url, location.origin); } catch { continue; }
        if (!['https:', 'http:'].includes(url.protocol)) continue;
        const link = document.createElement('a'); link.href = url.href; link.textContent = item.title;
        if (url.origin !== location.origin) { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
        box.append(link);
      }
      if (data.note) { const note = document.createElement('p'); note.textContent = data.note; box.append(note); }
      if (data.action === 'callback') { const button = document.createElement('button'); button.type = 'button'; button.textContent = say('Open callback form', 'कॉल अनुरोध का फॉर्म खोलें'); button.addEventListener('click', showCallback); box.append(button); }
      notice('');
    } catch (error) { notice(error.message + ' ' + say('You can also use My messages or request a callback.', 'My messages या कॉल अनुरोध का विकल्प भी चुन सकते हैं।'), true); }
    finally { asking = false; send.disabled = false; }
  }
  launcher.addEventListener('click', () => panel.hidden ? open() : close());
  node('saathi-close').addEventListener('click', close);
  root.addEventListener('keydown', event => { if (event.key === 'Escape' && !panel.hidden) { event.preventDefault(); close(); } });
  node('saathi-callback-menu').addEventListener('click', showCallback);
  node('saathi-back').addEventListener('click', showChat);
  root.querySelectorAll('[data-saathi-prompt]').forEach(button => button.addEventListener('click', () => { showChat(); ask(button.dataset.saathiPrompt); }));
  questionForm.addEventListener('submit', event => { event.preventDefault(); if (!questionForm.reportValidity()) return; const text = questionForm.elements.question.value.trim(); if (asking) return; questionForm.elements.question.value = ''; ask(text); });
  node('saathi-language').addEventListener('click', () => {
    language = language === 'en' ? 'hi' : 'en'; node('saathi-language').textContent = language === 'hi' ? 'English' : 'हिन्दी';
    root.querySelectorAll('[data-en][data-hi]').forEach(item => { item.textContent = item.dataset[language]; item.lang = language; });
    node('saathi-intro').textContent = say('Namaste! Find guidance from our published guides, or request a callback from the team.', 'नमस्ते! हमारे प्रकाशित गाइड से जानकारी पाएं या टीम से कॉल का अनुरोध भेजें।');
  });
  function remember(id, accessKey) {
    try {
      if (window.BtechMessages?.remember) return window.BtechMessages.remember(id, accessKey, 'Callback request · BTech Saathi');
      const old = JSON.parse(localStorage.getItem('btech:message-references'));
      const rows = Array.isArray(old) ? old.filter(row => row && row.id !== id && /^[a-f0-9]{24}$/i.test(row.id) && /^[a-f0-9]{64}$/i.test(row.accessKey)) : [];
      rows.unshift({ id, accessKey, subject: 'Callback request · BTech Saathi' }); localStorage.setItem('btech:message-references', JSON.stringify(rows.slice(0, 50))); return true;
    } catch { return false; }
  }
  callbackForm.addEventListener('submit', async event => {
    event.preventDefault(); if (submitting || !callbackForm.reportValidity()) return;
    submitting = true; const button = node('saathi-submit-callback'), result = node('saathi-callback-result'); button.disabled = true;
    result.textContent = say('Saving your callback request…', 'कॉल अनुरोध सहेज रहे हैं…');
    const values = Object.fromEntries(new FormData(callbackForm));
    try {
      const data = await request('/api/leads', { name: values.name, mobile: values.mobile, email: values.email, branch: values.branch.trim() || 'Not Sure', state: values.state.trim() || 'To discuss', preferredContactTime: values.preferredContactTime, message: values.topic + (values.message ? ': ' + values.message : ''), requestType: 'callback', contactConsent: callbackForm.elements.contactConsent.checked, partnerConsent: false }, true);
      const stored = remember(data.leadId, data.accessKey); result.replaceChildren();
      const heading = document.createElement('strong'); heading.textContent = say('Callback request saved.', 'कॉल अनुरोध सहेज लिया गया।');
      const detail = document.createElement('p'); detail.textContent = say('The team will review your preferred time. Your callback is not confirmed yet. Keep this private tracking code:', 'टीम आपका पसंदीदा समय देखेगी। कॉल का समय अभी पक्का नहीं हुआ है। यह निजी ट्रैकिंग कोड संभालकर रखें:');
      const code = document.createElement('code'); code.textContent = data.accessKey;
      const hint = document.createElement('p'); hint.textContent = stored ? say('A reference is also saved on this browser. Read team replies in My messages.', 'इस ब्राउज़र पर रेफरेंस भी सहेजा गया है। टीम के जवाब My messages में देखें।') : say('Browser storage is unavailable. Copy the tracking code before leaving.', 'ब्राउज़र स्टोरेज उपलब्ध नहीं है। जाने से पहले ट्रैकिंग कोड कॉपी करें।');
      const link = document.createElement('a'); link.href = '/messages/?request=' + encodeURIComponent(data.leadId); link.textContent = say('Open request & replies →', 'अनुरोध और जवाब देखें →');
      const time = document.createElement('p'); time.textContent = say('Preferred time: ', 'पसंदीदा समय: ') + values.preferredContactTime;
      result.append(heading, time, detail, code, hint, link); callbackForm.reset();
    } catch (error) { result.textContent = error.message + ' ' + say('If the connection timed out, check My messages before submitting again. The team can also be reached by phone.', 'कनेक्शन टाइमआउट हुआ हो तो दोबारा भेजने से पहले My messages देखें। टीम को फोन भी कर सकते हैं।'); }
    finally { submitting = false; button.disabled = false; }
  });
})();
