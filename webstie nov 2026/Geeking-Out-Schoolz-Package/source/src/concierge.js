import './concierge.css';

const session = { messages: [], draft: '', draftMode: 'text', readControls: false };
const mounts = new WeakMap();
// The one off-site destination the guide may offer: Schoolz, for school visitors. Opens in a new tab.
const allowedExternal = new Set(['https://schoolz.me']);
const allowedPaths = new Set(['/', '/services/', '/products/', '/team/', '/about/', '/testimonials/', '/connect/', '/philosophy/', '/process/', '/faq/', '/arcade/', '/contact/', '/terms/', '/privacy/', '/concierge/']);
const suggestions = [
  ['Find a starting point', 'Which services are a good place to start for my business?'],
  ['Automate a workflow', 'What kinds of business workflows can Geeking Out automate?'],
  ['Explore our products', 'Give me a quick overview of your products and who they are for.'],
  ['Start a project', 'How do I start a project with your team?'],
];
const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const guideIcon = '<svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><rect x="5" y="9" width="22" height="16" rx="6"/><path d="M16 5v4M11 16h2M19 16h2M11 29h10"/><circle cx="16" cy="4" r="1"/></svg>';
const micIcon = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="2" width="6" height="11" rx="3"/><path d="M4 9v1a6 6 0 0 0 12 0V9M10 16v3M7 19h6"/></svg>';

export function renderConcierge() {
  return `<section class="store-panel concierge-panel" data-concierge aria-label="Ask the Geeking Out concierge">
    <p class="concierge-lead">Ask about our services, products, or pricing — or describe your project and the guide will point you the right way.</p>
    <div class="concierge-log" data-concierge-log role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions" aria-atomic="false" tabindex="0"></div>
    <div class="concierge-typing" data-concierge-typing hidden aria-hidden="true"><span></span><span></span><span></span><small>Thinking through your question…</small></div>
    <nav class="concierge-result-links" data-concierge-result-links aria-label="Suggested places in the store" hidden></nav>
    <form class="concierge-form" data-concierge-form><label for="concierge-question">Your question</label><textarea id="concierge-question" name="question" rows="3" maxlength="2000" enterkeyhint="send" placeholder="What are you curious about?" aria-describedby="concierge-input-help concierge-count" required></textarea><div class="concierge-input-meta"><span id="concierge-input-help">Enter to send · Shift + Enter for a new line</span><span id="concierge-count" data-concierge-count>0 / 2000</span></div><div class="concierge-compose-actions"><div class="concierge-voice-actions"><button class="concierge-secondary" type="button" data-concierge-mic aria-describedby="concierge-voice-help" hidden>${micIcon}<span data-concierge-mic-label>Use voice</span></button><button class="concierge-text-button" type="button" data-concierge-cancel-voice hidden>Cancel dictation</button></div><button class="concierge-send" type="submit" data-concierge-send>Send <span aria-hidden="true">↗</span></button></div></form>
    <p class="concierge-status" data-concierge-status role="status" aria-live="polite" aria-atomic="true"></p>
    <div class="concierge-empty" data-concierge-empty><p>Not sure where to start?</p><div class="concierge-starters">${suggestions.map(([label, question]) => `<button type="button" data-concierge-starter="${escape(question)}">${escape(label)}</button>`).join('')}</div></div>
    <div class="concierge-audio-settings"><label data-concierge-read-option hidden><input type="checkbox" data-concierge-read-toggle> Show read-aloud controls</label><button class="concierge-text-button" type="button" data-concierge-stop-reading hidden>Stop reading</button></div>
    <p class="concierge-voice-note" id="concierge-voice-help" data-concierge-voice-note>Checking voice options…</p>
    <div class="concierge-fineprint"><p class="concierge-disclosure">AI answers can be mistaken. Messages are sent to Anthropic. <a href="/privacy/">Privacy policy</a></p><span class="concierge-session-note">Chat clears when you reload.</span><button type="button" class="concierge-text-button" data-concierge-clear>Clear conversation</button></div>
    <nav class="concierge-shortcuts" aria-label="Explore without chatting"><a href="/services/">Services</a><a href="/products/">Products</a><a class="concierge-shortcut-team" href="/contact/">Talk to the team <span aria-hidden="true">↗</span></a></nav>
  </section>`;
}

function safeLinks(links) {
  if (!Array.isArray(links)) return [];
  const used = new Set();
  return links.flatMap(link => {
    if (!link || typeof link.label !== 'string' || typeof link.href !== 'string') return [];
    try {
      const url = new URL(link.href, location.origin);
      const path = url.pathname === '/' ? '/' : `/${url.pathname.replace(/^\/+|\/+$/g, '')}/`;
      const href = path === '/' && url.hash === '#menu' ? '/#menu' : path;
      if (url.origin !== location.origin && allowedExternal.has(url.origin) && path === '/' && !url.username && !url.password) {
        const external = `${url.origin}/`;
        if (used.has(external)) return [];
        used.add(external);
        return [{ label: link.label.trim().slice(0, 90) || 'Visit schoolz.me', href: external, external: true }];
      }
      if (url.origin !== location.origin || !allowedPaths.has(path) || used.has(href) || url.username || url.password) return [];
      used.add(href);
      return [{ label: link.label.trim().slice(0, 90) || 'Explore the store', href }];
    } catch { return []; }
  }).slice(0, 4);
}

function requestMessages(question) {
  const messages = [...session.messages.slice(-10).map(({ role, content }) => ({ role, content: content.slice(0, 2000) })), { role: 'user', content: question }];
  // Leave room for JSON overhead under the server's 12k total request limit.
  while (messages.length > 1 && messages.reduce((sum, message) => sum + message.content.length, 0) > 10000) messages.splice(0, 2);
  return messages;
}

export function mountConcierge(host) {
  const root = host?.matches?.('[data-concierge]') ? host : host?.querySelector?.('[data-concierge]');
  if (!root) return () => {};
  mounts.get(root)?.();
  const find = key => root.querySelector(`[data-concierge-${key}]`);
  const log = find('log'), form = find('form'), input = form.querySelector('textarea');
  const status = find('status'), send = find('send'), empty = find('empty'), typing = find('typing');
  const count = find('count'), resultLinks = find('result-links'), mic = find('mic'), micLabel = find('mic-label');
  const cancelVoice = find('cancel-voice'), readToggle = find('read-toggle'), stopReading = find('stop-reading');
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const speechOutput = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
  let disposed = false, pending = null, recognition = null, listening = false, draftMode = session.draftMode;
  let voiceBase = '', voiceBaseMode = 'text', voiceTranscript = '', voiceError = false, utterance = null;
  const listeners = [];
  const on = (element, event, callback) => { element.addEventListener(event, callback); listeners.push(() => element.removeEventListener(event, callback)); };
  const announce = (message, error = false) => { if (disposed) return; status.textContent = message; status.dataset.error = String(error); };
  const saveDraft = () => { session.draft = input.value; session.draftMode = draftMode; count.textContent = `${input.value.length} / 2000`; };
  const scrollLog = () => { log.scrollTop = log.scrollHeight; };
  const updateBusy = () => {
    const busy = Boolean(pending);
    input.disabled = busy || listening;
    send.disabled = listening;
    send.textContent = busy ? 'Stop reply' : 'Send ↗';
    send.setAttribute('aria-label', busy ? 'Stop reply request' : 'Send question');
    mic.disabled = busy;
    mic.setAttribute('aria-pressed', String(listening));
    micLabel.textContent = listening ? 'Finish dictation' : 'Use voice';
    cancelVoice.hidden = !listening;
    typing.hidden = !busy;
    root.dataset.busy = String(busy);
    empty.hidden = session.messages.length > 0 || busy;
    root.querySelectorAll('[data-concierge-starter]').forEach(button => button.disabled = busy || listening);
  };
  const focusComposer = () => { if (document.activeElement === document.body || form.contains(document.activeElement)) input.focus({ preventScroll: true }); };
  const appendLinks = (parent, links) => {
    for (const link of links) { const anchor = document.createElement('a'); anchor.className = 'concierge-link'; anchor.href = link.href; anchor.textContent = `${link.label} ↗`; if (link.external) { anchor.target = '_blank'; anchor.rel = 'noopener noreferrer'; } parent.append(anchor); }
  };
  const showResultLinks = links => { resultLinks.replaceChildren(); appendLinks(resultLinks, links); resultLinks.hidden = !links.length; };
  const appendMessage = (message, index = null) => {
    const article = document.createElement('article'); article.className = `concierge-message concierge-message--${message.role}`;
    const speaker = document.createElement('p'); speaker.className = 'concierge-speaker'; speaker.textContent = message.role === 'user' ? 'You' : 'Claude Haiku';
    const body = document.createElement('p'); body.className = 'concierge-message-text'; body.textContent = message.content;
    article.append(speaker, body);
    if (message.role === 'assistant') {
      if (message.links?.length) { const links = document.createElement('nav'); links.className = 'concierge-message-links'; links.setAttribute('aria-label', 'Places mentioned in this reply'); appendLinks(links, message.links); article.append(links); }
      if (speechOutput && index !== null) { const read = document.createElement('button'); read.type = 'button'; read.className = 'concierge-read'; read.dataset.conciergeRead = String(index); read.textContent = 'Read reply'; read.hidden = !session.readControls; article.append(read); }
    }
    log.append(article); return article;
  };
  const cancelSpeech = () => {
    if (utterance) { utterance.onend = utterance.onerror = null; utterance = null; window.speechSynthesis.cancel(); }
    stopReading.hidden = true;
  };
  const stopDictation = (cancel = false) => {
    const active = recognition;
    if (!active) return;
    if (cancel) {
      recognition = null; active.onstart = active.onresult = active.onerror = active.onend = null;
      try { active.abort(); } catch {}
      listening = false; input.value = voiceBase; draftMode = voiceBaseMode; saveDraft(); updateBusy();
      announce('Dictation canceled. You can type your question.'); input.focus({ preventScroll: true });
    } else {
      announce('Finishing dictation…');
      try { active.stop(); } catch { stopDictation(true); }
    }
  };
  const abortRequest = (reason = 'stopped') => {
    if (!pending) return;
    const request = pending; pending = null; clearTimeout(request.timer); request.controller.abort(); request.article.remove();
    input.value = request.text; draftMode = request.mode; saveDraft(); updateBusy();
    if (reason !== 'closed') { announce(reason === 'timeout' ? 'This reply took too long. Your question is ready to try again.' : 'Request stopped. Your question is ready to edit.', reason === 'timeout'); focusComposer(); }
  };

  input.value = session.draft; saveDraft();
  // Restore the log silently; only genuinely new turns should be announced.
  log.setAttribute('aria-live', 'off'); session.messages.forEach(appendMessage); log.setAttribute('aria-live', 'polite');
  mic.hidden = !Speech;
  find('voice-note').textContent = Speech ? 'Voice is optional. Your browser may use its own transcription service. Review the text before sending.' : 'Voice input is not supported in this browser. You can type your question instead.';
  find('read-option').hidden = !speechOutput; readToggle.checked = session.readControls;
  updateBusy(); scrollLog();

  on(input, 'input', () => { if (!input.value.trim()) draftMode = 'text'; saveDraft(); });
  on(input, 'keydown', event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); form.requestSubmit(); } });
  on(root, 'click', event => {
    const starter = event.target.closest?.('[data-concierge-starter]');
    if (starter && root.contains(starter) && !pending && !listening) { input.value = starter.dataset.conciergeStarter; draftMode = 'text'; saveDraft(); announce('Edit the question if you like, then choose Send.'); input.focus({ preventScroll: true }); }
    const read = event.target.closest?.('[data-concierge-read]');
    if (!read || !root.contains(read) || !speechOutput || !session.readControls) return;
    const message = session.messages[Number(read.dataset.conciergeRead)]; if (!message || message.role !== 'assistant') return;
    cancelSpeech();
    const voice = new window.SpeechSynthesisUtterance(message.content); utterance = voice; voice.lang = document.documentElement.lang || 'en-US'; voice.rate = 1;
    voice.onend = () => { if (disposed || utterance !== voice) return; utterance = null; stopReading.hidden = true; announce('Finished reading.'); };
    voice.onerror = () => { if (disposed || utterance !== voice) return; utterance = null; stopReading.hidden = true; announce('Read aloud is not available right now. The reply is here to read.'); };
    stopReading.hidden = false; announce('Reading the reply aloud.');
    try { window.speechSynthesis.speak(voice); } catch { utterance = null; stopReading.hidden = true; announce('Read aloud is not available right now.'); }
  });
  on(form, 'submit', async event => {
    event.preventDefault(); if (disposed || listening) return;
    if (pending) { abortRequest(); return; }
    const text = input.value.trim(); if (!text) { input.focus(); return; }
    if (text.length > 2000) { announce('Please keep your question to 2,000 characters.', true); return; }
    cancelSpeech(); showResultLinks([]);
    const mode = draftMode, controller = new AbortController();
    const request = { controller, text, mode, article: appendMessage({ role: 'user', content: text }), timer: null };
    pending = request; request.timer = setTimeout(() => { if (pending === request) abortRequest('timeout'); }, 45000);
    input.value = ''; draftMode = 'text'; saveDraft(); updateBusy(); scrollLog(); announce('Sending your question to Claude Haiku…');
    try {
      const response = await fetch('/api/concierge', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, credentials: 'same-origin', signal: controller.signal, body: JSON.stringify({ messages: requestMessages(text), mode }) });
      const payload = await response.json().catch(() => null);
      if (disposed || pending !== request) return;
      if (!response.ok) {
        const fallback = response.status === 503 ? 'The concierge is not available yet. You can still explore the store or contact the team.' : response.status === 429 ? 'The concierge is busy. Please wait a moment and try again.' : 'We couldn’t get a reply. Please try again or contact the team.';
        const error = new Error(typeof payload?.error?.message === 'string' ? payload.error.message.slice(0, 500) : fallback); error.links = safeLinks(payload?.links); throw error;
      }
      if (!payload || typeof payload.reply !== 'string' || !payload.reply.trim() || payload.reply.length > 16000) throw new Error('The reply could not be read. Please try again or contact the team.');
      const assistant = { role: 'assistant', content: payload.reply.trim(), links: safeLinks(payload.links) };
      session.messages.push({ role: 'user', content: text }, assistant);
      appendMessage(assistant, session.messages.length - 1);
      pending = null; clearTimeout(request.timer); updateBusy(); scrollLog(); announce('Reply received from Claude Haiku.'); focusComposer();
    } catch (error) {
      if (disposed || pending !== request) return;
      pending = null; clearTimeout(request.timer); request.article.remove(); input.value = text; draftMode = mode; saveDraft(); updateBusy();
      showResultLinks(error.links?.length ? error.links : [{ label: 'Talk to the team', href: '/contact/' }]);
      const message = error instanceof TypeError ? 'We couldn’t connect to the concierge. Please try again.' : error.message || 'We couldn’t connect. Please try again.';
      announce(controller.signal.aborted ? 'Request stopped. Your question is ready to edit.' : message, true); focusComposer();
    }
  });
  on(mic, 'click', () => {
    if (!Speech || pending || disposed) return;
    if (recognition) { stopDictation(); return; }
    cancelSpeech(); voiceBase = input.value; voiceBaseMode = draftMode; voiceTranscript = ''; voiceError = false;
    let active;
    try { active = new Speech(); } catch { announce('Voice input is not available right now. You can type instead.', true); return; }
    recognition = active; active.lang = document.documentElement.lang || 'en-US'; active.continuous = false; active.interimResults = true; active.maxAlternatives = 1;
    listening = true; updateBusy(); announce('Requesting microphone access…');
    active.onstart = () => { if (!disposed && recognition === active) announce('Listening. Choose Finish dictation when you are done.'); };
    active.onresult = event => {
      if (disposed || recognition !== active) return;
      voiceTranscript = Array.from(event.results).map(result => result[0]?.transcript || '').join(' ').trim();
      input.value = [voiceBase.trim(), voiceTranscript].filter(Boolean).join(' ').slice(0, 2000); draftMode = 'voice'; saveDraft();
    };
    active.onerror = event => {
      if (disposed || recognition !== active) return; voiceError = true;
      const errors = { 'not-allowed': 'Microphone access was not allowed. You can type your question instead.', 'service-not-allowed': 'Voice input is not allowed in this browser. You can type instead.', 'audio-capture': 'No microphone is available. You can type your question instead.', 'no-speech': 'No speech was detected. Try voice again or type your question.', network: 'Your browser’s voice service is unavailable. You can type instead.', aborted: 'Dictation stopped. Review your question before sending.' };
      announce(errors[event.error] || 'Voice input stopped. You can review the text or type instead.', true);
    };
    active.onend = () => {
      if (disposed || recognition !== active) return; recognition = null; listening = false; updateBusy();
      if (!voiceError) announce(voiceTranscript ? 'Review the transcript, then choose Send.' : 'No speech was detected. You can try again or type instead.');
      input.focus({ preventScroll: true });
    };
    try { active.start(); } catch { recognition = null; listening = false; updateBusy(); announce('Voice input could not start. You can type your question instead.', true); }
  });
  on(cancelVoice, 'click', () => stopDictation(true));
  on(readToggle, 'change', () => {
    session.readControls = readToggle.checked;
    log.querySelectorAll('[data-concierge-read]').forEach(button => button.hidden = !session.readControls);
    if (!session.readControls) cancelSpeech();
    announce(session.readControls ? 'Read-aloud controls enabled. Choose Read reply on an answer to hear it.' : 'Read-aloud controls hidden.');
  });
  on(stopReading, 'click', () => { cancelSpeech(); announce('Reading stopped.'); });
  on(find('clear'), 'click', () => {
    abortRequest(); stopDictation(true); cancelSpeech(); session.messages.length = 0; input.value = ''; draftMode = 'text'; saveDraft(); log.replaceChildren(); showResultLinks([]); updateBusy(); announce('Conversation cleared. Ask a new question whenever you are ready.'); input.focus({ preventScroll: true });
  });
  const cleanup = () => {
    if (disposed) return;
    saveDraft(); abortRequest('closed'); disposed = true;
    if (recognition) { recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null; try { recognition.abort(); } catch {} recognition = null; }
    cancelSpeech(); listeners.forEach(remove => remove()); mounts.delete(root);
  };
  mounts.set(root, cleanup); return cleanup;
}
