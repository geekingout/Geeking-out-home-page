import './concierge.css';
import { validateContact, sendLead, conversationSummary } from './lead.js';
import { SERVICE_ROUTES } from './routes.ts';
import { backupTurn, backupSent, backupPrompt, KEPT_KINDS } from './concierge-backup.js';

// Lead-first (2026-12-04): visitors are not clients yet, so the panel asks one
// question and, once the guide has answered, offers a name-and-email card that
// sends the conversation itself to the team. Everything else stays out of view.
// `backup` is Olivia's backup script (concierge-backup.js): null while her AI
// answers, the script's state once /api/concierge has failed in this
// conversation. "Start over" clears it, so the next question tries her AI again.
const session = { messages: [], draft: '', draftMode: 'text', openedAt: 0, backup: null, lead: { state: 'hidden', name: '', email: '', sentTo: '', sentName: '' } };
const mounts = new WeakMap();
// The one off-site destination the guide may offer: Schoolz, for school visitors. Opens in a new tab.
const allowedExternal = new Set(['https://schoolz.me']);
const allowedPaths = new Set(['/', '/studio/', '/services/', '/products/', '/team/', '/about/', '/testimonials/', '/connect/', '/philosophy/', '/process/', '/faq/', '/arcade/', '/contact/', '/terms/', '/privacy/', '/concierge/', ...SERVICE_ROUTES.map(route => `/services/${route.slug}/`)]);
// Starters name the visitor's problem, not our menu, and send at once.
const suggestions = [
  ['Automate a workflow', 'We have a repetitive workflow we want to automate. Where would you start?'],
  ['Build an app or site', 'I need a website or app built. How would you approach it?'],
  ['Add AI to my business', 'How could AI agents help a business like mine?'],
];
const HEADING = 'What are you trying to build?';
const FOLLOW_UP = 'Ask a follow-up';
// The arrow is drawn, not typed: iPhones show the ↗ character as a blue emoji tile (2026-12-10).
const ARROW = '<svg class="concierge-arrow" aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 11.5 11.5 4.5M5.5 4.5h6v6"/></svg>';
// The CMS form pipeline silently drops a submission made under 3 s after the
// form opened (its bot speed trap). A fast visitor with autofill must not lose
// a lead to it, so a quick send waits out the difference; the elapsed time it
// reports is still the real one.
const MIN_FILL_MS = 3200;
const COUNT_FROM = 1800;
// The backup script answers after a short pause, so a reply reads as a reply.
const BACKUP_PAUSE = 650;
// A failure that is about the question itself (too long, unreadable) is the
// visitor's to fix. Every other failure means Olivia's AI can't answer.
const INPUT_ERRORS = new Set([400, 413]);
const NOTE = 'AI answers can be wrong. Messages go to Anthropic.';
const BACKUP_NOTE = 'Olivia’s AI answers are offline right now. Your messages reach the team only when you send them.';
const pause = (ms, signal) => new Promise((resolve, reject) => {
  if (signal.aborted) { reject(signal.reason); return; }
  const timer = setTimeout(resolve, ms);
  signal.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason); }, { once: true });
});
const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
const micIcon = '<svg viewBox="0 0 20 20" fill="none" aria-hidden="true"><rect x="7" y="2" width="6" height="11" rx="3"/><path d="M4 9v1a6 6 0 0 0 12 0V9M10 16v3M7 19h6"/></svg>';

export function renderConcierge() {
  return `<section class="store-panel concierge-panel" data-concierge data-started="false" aria-label="Ask Olivia, the Geeking Out AI guide">
    <div class="concierge-log" data-concierge-log role="log" aria-label="Conversation" aria-live="polite" aria-relevant="additions" aria-atomic="false" tabindex="0"></div>
    <div class="concierge-typing" data-concierge-typing hidden aria-hidden="true"><span></span><span></span><span></span><small>Thinking through your question…</small></div>
    <nav class="concierge-result-links" data-concierge-result-links aria-label="Suggested places in the store" hidden></nav>
    <section class="concierge-leadcard" data-concierge-leadcard aria-labelledby="concierge-lead-title" hidden>
      <form data-concierge-leadform novalidate>
        <div class="concierge-leadcard-head"><p class="concierge-leadcard-title" id="concierge-lead-title">Want the team to take a look?</p><button class="concierge-text-button" type="button" data-concierge-lead-dismiss>Not now</button></div>
        <p class="concierge-leadcard-sub">We’ll send them this conversation, so there’s nothing to retype.</p>
        <div class="concierge-leadcard-fields">
          <div><label class="concierge-sr" for="concierge-lead-name">Your name</label><input id="concierge-lead-name" name="name" autocomplete="name" maxlength="120" placeholder="Your name" required aria-describedby="concierge-lead-name-error"><span class="concierge-field-error" id="concierge-lead-name-error" data-concierge-lead-error="name"></span></div>
          <div><label class="concierge-sr" for="concierge-lead-email">Email address</label><input id="concierge-lead-email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="254" placeholder="you@company.com" required aria-describedby="concierge-lead-email-error"><span class="concierge-field-error" id="concierge-lead-email-error" data-concierge-lead-error="email"></span></div>
          <button class="concierge-lead-send" type="submit" data-concierge-lead-send>Have someone reach out</button>
        </div>
        <div class="concierge-honeypot" aria-hidden="true"><label for="concierge-lead-website">Website</label><input id="concierge-lead-website" name="website" tabindex="-1" autocomplete="off"></div>
        <p class="concierge-lead-status" data-concierge-lead-status role="status" aria-live="polite"></p>
      </form>
      <p class="concierge-leadcard-done" data-concierge-lead-done tabindex="-1" hidden></p>
    </section>
    <form class="concierge-form" data-concierge-form>
      <label class="concierge-heading" for="concierge-question" data-concierge-heading>${HEADING}</label>
      <p class="concierge-sub">Olivia, our AI guide, answers right away. Someone from the team can follow up if you’d like.</p>
      <div class="concierge-field"><textarea id="concierge-question" name="question" rows="3" maxlength="2000" enterkeyhint="send" placeholder="Describe your project or ask a question" aria-describedby="concierge-input-help" required></textarea><button class="concierge-mic" type="button" data-concierge-mic aria-label="Dictate your question" title="Dictate your question" aria-pressed="false" hidden>${micIcon}</button></div>
      <span class="concierge-sr" id="concierge-input-help">Enter to send. Shift and Enter for a new line.</span>
      <div class="concierge-compose-actions"><span class="concierge-count" data-concierge-count aria-live="polite" hidden></span><button class="concierge-text-button" type="button" data-concierge-cancel-voice hidden>Cancel dictation</button><button class="concierge-send" type="submit" data-concierge-send>Ask ${ARROW}</button></div>
    </form>
    <p class="concierge-status" data-concierge-status role="status" aria-live="polite" aria-atomic="true"></p>
    <div class="concierge-starters" data-concierge-empty>${suggestions.map(([label, question]) => `<button type="button" data-concierge-starter="${escape(question)}">${escape(label)}</button>`).join('')}</div>
    <div class="concierge-fineprint"><span data-concierge-note>${NOTE}</span><a href="/privacy/">Privacy</a><button type="button" class="concierge-text-button" data-concierge-talk hidden>Talk to a person</button><button type="button" class="concierge-text-button" data-concierge-stop-reading hidden>Stop reading</button><button type="button" class="concierge-text-button" data-concierge-clear hidden>Start over</button></div>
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
      const href = (path === '/' || path === '/studio/') && url.hash === '#menu' ? '/studio/#menu' : path;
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
  if (!session.openedAt) session.openedAt = Date.now();
  const find = key => root.querySelector(`[data-concierge-${key}]`);
  const log = find('log'), form = find('form'), input = form.querySelector('textarea'), heading = find('heading');
  const status = find('status'), send = find('send'), empty = find('empty'), typing = find('typing');
  const count = find('count'), resultLinks = find('result-links'), mic = find('mic');
  const cancelVoice = find('cancel-voice'), stopReading = find('stop-reading'), clear = find('clear'), talk = find('talk'), note = find('note');
  const typingLabel = typing.querySelector('small');
  const leadCard = find('leadcard'), leadForm = find('leadform'), leadSend = find('lead-send'), leadStatus = find('lead-status'), leadDone = find('lead-done');
  const leadName = leadForm.elements.name, leadEmail = leadForm.elements.email, leadTrap = leadForm.elements.website;
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  const speechOutput = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance);
  let disposed = false, pending = null, recognition = null, listening = false, draftMode = session.draftMode, leadSending = false, backupSending = false;
  let voiceBase = '', voiceBaseMode = 'text', voiceTranscript = '', voiceError = false, utterance = null;
  const listeners = [];
  const on = (element, event, callback) => { element.addEventListener(event, callback); listeners.push(() => element.removeEventListener(event, callback)); };
  const announce = (message, error = false) => { if (disposed) return; status.textContent = message; status.dataset.error = String(error); };
  const saveDraft = () => {
    session.draft = input.value; session.draftMode = draftMode;
    count.hidden = input.value.length < COUNT_FROM; count.textContent = `${input.value.length} / 2000`;
  };
  const scrollLog = () => { log.scrollTop = log.scrollHeight; };
  const renderLead = () => {
    const { lead } = session, started = session.messages.length > 0;
    // The backup script asks for the name and email itself, so the card stays out of the way.
    leadCard.hidden = !started || Boolean(session.backup) || !(lead.state === 'open' || lead.state === 'sent');
    leadForm.hidden = lead.state === 'sent';
    leadDone.hidden = lead.state !== 'sent';
    if (lead.state === 'sent') leadDone.textContent = `Thanks, ${lead.sentName}. The team has this conversation and will write to ${lead.sentTo}.`;
    talk.hidden = !started || Boolean(session.backup) || lead.state !== 'dismissed';
    leadSend.disabled = leadSending;
    leadSend.textContent = leadSending ? 'Sending…' : 'Have someone reach out';
  };
  const updateBusy = () => {
    const busy = Boolean(pending) || backupSending, started = session.messages.length > 0 || busy;
    const backup = session.backup, prompt = backup ? backupPrompt(backup.step) : null;
    input.disabled = busy || listening;
    send.disabled = listening || backupSending;
    send.innerHTML = pending ? 'Stop' : backup ? `Send ${ARROW}` : `Ask ${ARROW}`;
    send.setAttribute('aria-label', pending ? 'Stop reply request' : backup ? 'Send reply' : 'Send question');
    mic.disabled = busy;
    mic.setAttribute('aria-pressed', String(listening));
    const micLabel = listening ? 'Finish dictation' : 'Dictate your question';
    mic.setAttribute('aria-label', micLabel); mic.title = micLabel;
    cancelVoice.hidden = !listening;
    typing.hidden = !busy;
    root.dataset.busy = String(busy);
    root.dataset.started = String(started);
    root.dataset.backup = String(Boolean(backup));
    heading.textContent = !started ? HEADING : backup ? 'Reply to Olivia' : FOLLOW_UP;
    input.placeholder = prompt ? prompt.placeholder : started ? 'Ask a follow-up' : 'Describe your project or ask a question';
    // The script asks for a name, then an email: hint the keyboard and autofill.
    if (prompt) { input.setAttribute('autocomplete', prompt.autocomplete); input.setAttribute('inputmode', prompt.inputmode); }
    else { input.removeAttribute('autocomplete'); input.removeAttribute('inputmode'); }
    typingLabel.textContent = backupSending ? 'Sending your message to the team…' : backup ? 'Olivia is typing…' : 'Thinking through your question…';
    note.textContent = backup ? BACKUP_NOTE : NOTE;
    empty.hidden = started;
    clear.hidden = session.messages.length === 0;
    clear.disabled = backupSending;
    root.querySelectorAll('[data-concierge-starter]').forEach(button => button.disabled = busy || listening);
    renderLead();
  };
  const focusComposer = () => { if (document.activeElement === document.body || form.contains(document.activeElement)) input.focus({ preventScroll: true }); };
  const appendLinks = (parent, links) => {
    for (const link of links) { const anchor = document.createElement('a'); anchor.className = 'concierge-link'; anchor.href = link.href; anchor.textContent = `${link.label} `; anchor.insertAdjacentHTML('beforeend', ARROW); if (link.external) { anchor.target = '_blank'; anchor.rel = 'noopener noreferrer'; } parent.append(anchor); }
  };
  const showResultLinks = links => { resultLinks.replaceChildren(); appendLinks(resultLinks, links); resultLinks.hidden = !links.length; };
  const appendMessage = (message, index = null) => {
    // Quick replies belong to the newest question only.
    log.querySelectorAll('.concierge-quick').forEach(node => node.remove());
    const article = document.createElement('article'); article.className = `concierge-message concierge-message--${message.role}`;
    const speaker = document.createElement('p'); speaker.className = 'concierge-speaker'; speaker.textContent = message.role === 'user' ? 'You' : 'Olivia';
    const body = document.createElement('p'); body.className = 'concierge-message-text'; body.textContent = message.content;
    article.append(speaker, body);
    if (message.role === 'assistant') {
      if (message.links?.length) { const links = document.createElement('nav'); links.className = 'concierge-message-links'; links.setAttribute('aria-label', 'Places mentioned in this reply'); appendLinks(links, message.links); article.append(links); }
      if (message.quick?.length && index === session.messages.length - 1) {
        const quick = document.createElement('div'); quick.className = 'concierge-quick';
        for (const label of message.quick) { const button = document.createElement('button'); button.type = 'button'; button.dataset.conciergeQuick = label; button.textContent = label; quick.append(button); }
        article.append(quick);
      }
      if (speechOutput && index !== null) { const read = document.createElement('button'); read.type = 'button'; read.className = 'concierge-read'; read.dataset.conciergeRead = String(index); read.textContent = 'Read aloud'; article.append(read); }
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
  const leadError = (field, message = '') => {
    const target = leadForm.querySelector(`[data-concierge-lead-error="${field}"]`); if (target) target.textContent = message;
    const control = field === 'name' ? leadName : leadEmail; control.setAttribute('aria-invalid', String(Boolean(message)));
  };

  // ── Backup script ─── When her AI can't answer, Olivia keeps the
  // conversation going on concierge-backup.js and sends a lead at the end.
  const keepContact = state => {
    if (state.name) session.lead.name = leadName.value = state.name;
    if (state.email) session.lead.email = leadEmail.value = state.email;
  };
  const say = reply => {
    const message = { role: 'assistant', content: reply.content, links: safeLinks(reply.links), quick: reply.quick, scripted: true };
    session.messages.push(message);
    if (disposed) return;
    appendMessage(message, session.messages.length - 1); updateBusy(); scrollLog(); announce('Reply received.'); focusComposer();
  };
  const sendBackup = async who => {
    backupSending = true; updateBusy(); announce('Sending your message to the team…');
    let result;
    try {
      const wait = MIN_FILL_MS - (Date.now() - session.openedAt);
      if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
      // The team gets the visitor's own words and any real answers, not the script's questions.
      const kept = session.messages.filter(message => message.role === 'user' ? KEPT_KINDS.has(message.kind ?? 'question') : !message.scripted);
      const description = conversationSummary(kept, { host: location.host || 'geekingout.net', backup: true });
      result = await sendLead({ name: who.name, email: who.email, description, elapsedMs: Date.now() - session.openedAt, website: leadTrap.value });
    } catch { result = { ok: false }; }
    const next = backupSent(session.backup, result, who);
    session.backup = next.state; backupSending = false;
    if (result.ok) Object.assign(session.lead, { state: 'sent', sentName: who.name, sentTo: who.email });
    if (next.state.step === 'email') session.lead.email = leadEmail.value = '';
    if (next.state.step === 'name') session.lead.name = leadName.value = '';
    say(next.reply);
  };
  const scripted = async request => {
    clearTimeout(request.timer);
    // Stop, Start over or closing the panel during the pause hands the text back, as for a real reply.
    try { await pause(BACKUP_PAUSE, request.controller.signal); } catch { return; }
    if (disposed || pending !== request) return;
    const generic = request.text.length < 25 || suggestions.some(([, question]) => question === request.text);
    const turn = backupTurn(session.backup, request.text, { lead: session.lead, generic });
    session.backup = turn.state; keepContact(turn.state);
    session.messages.push({ role: 'user', content: request.text, kind: turn.kind });
    pending = null;
    if (turn.send) await sendBackup(turn.send); else say(turn.reply);
  };
  const startBackup = request => { session.backup = { step: 'start' }; updateBusy(); return scripted(request); };

  input.value = session.draft; saveDraft();
  leadName.value = session.lead.name; leadEmail.value = session.lead.email;
  // Restore the log silently; only genuinely new turns should be announced.
  log.setAttribute('aria-live', 'off'); session.messages.forEach(appendMessage); log.setAttribute('aria-live', 'polite');
  mic.hidden = !Speech;
  updateBusy(); scrollLog();

  on(input, 'input', () => { if (!input.value.trim()) draftMode = 'text'; saveDraft(); });
  on(input, 'keydown', event => { if (event.key === 'Enter' && !event.shiftKey && !event.isComposing && event.keyCode !== 229) { event.preventDefault(); form.requestSubmit(); } });
  on(root, 'click', event => {
    const starter = event.target.closest?.('[data-concierge-starter]');
    if (starter && root.contains(starter) && !pending && !listening) { input.value = starter.dataset.conciergeStarter; draftMode = 'text'; saveDraft(); form.requestSubmit(); return; }
    const quick = event.target.closest?.('[data-concierge-quick]');
    if (quick && root.contains(quick) && !pending && !listening && !backupSending) { input.value = quick.dataset.conciergeQuick; draftMode = 'text'; saveDraft(); form.requestSubmit(); return; }
    const read = event.target.closest?.('[data-concierge-read]');
    if (!read || !root.contains(read) || !speechOutput) return;
    const message = session.messages[Number(read.dataset.conciergeRead)]; if (!message || message.role !== 'assistant') return;
    cancelSpeech();
    const voice = new window.SpeechSynthesisUtterance(message.content); utterance = voice; voice.lang = document.documentElement.lang || 'en-US'; voice.rate = 1;
    voice.onend = () => { if (disposed || utterance !== voice) return; utterance = null; stopReading.hidden = true; announce('Finished reading.'); };
    voice.onerror = () => { if (disposed || utterance !== voice) return; utterance = null; stopReading.hidden = true; announce('Read aloud is not available right now. The reply is here to read.'); };
    stopReading.hidden = false; announce('Reading the reply aloud.');
    try { window.speechSynthesis.speak(voice); } catch { utterance = null; stopReading.hidden = true; announce('Read aloud is not available right now.'); }
  });
  on(form, 'submit', async event => {
    event.preventDefault(); if (disposed || listening || backupSending) return;
    if (pending) { abortRequest(); return; }
    const text = input.value.trim(); if (!text) { input.focus(); return; }
    if (text.length > 2000) { announce('Keep your question to 2,000 characters.', true); return; }
    cancelSpeech(); showResultLinks([]);
    const mode = draftMode, controller = new AbortController();
    const request = { controller, text, mode, article: appendMessage({ role: 'user', content: text }), timer: null, timedOut: false };
    pending = request;
    input.value = ''; draftMode = 'text'; saveDraft(); updateBusy(); scrollLog();
    if (session.backup) { announce('Sending your reply to Olivia…'); scripted(request); return; }
    // A reply this slow counts as Olivia being down: the backup script takes the question.
    request.timer = setTimeout(() => { if (pending === request) { request.timedOut = true; controller.abort(); } }, 45000);
    announce('Sending your question to Olivia…');
    try {
      const response = await fetch('/api/concierge', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, credentials: 'same-origin', signal: controller.signal, body: JSON.stringify({ messages: requestMessages(text), mode }) });
      const payload = await response.json().catch(() => null);
      if (disposed || pending !== request) return;
      if (!response.ok) {
        // No key, no credit, the daily cap, Anthropic down: the backup script takes over.
        if (!INPUT_ERRORS.has(response.status)) { startBackup(request); return; }
        const error = new Error(typeof payload?.error?.message === 'string' ? payload.error.message.slice(0, 500) : 'We couldn’t get a reply. Try again or contact the team.'); error.links = safeLinks(payload?.links); throw error;
      }
      if (!payload || typeof payload.reply !== 'string' || !payload.reply.trim() || payload.reply.length > 16000) { startBackup(request); return; }
      const assistant = { role: 'assistant', content: payload.reply.trim(), links: safeLinks(payload.links) };
      session.messages.push({ role: 'user', content: text }, assistant);
      appendMessage(assistant, session.messages.length - 1);
      const offering = session.lead.state === 'hidden';
      if (offering) session.lead.state = 'open';
      pending = null; clearTimeout(request.timer); updateBusy(); scrollLog();
      announce(offering ? 'Reply received. To have the team follow up, leave your name and email above the question box.' : 'Reply received.');
      focusComposer();
    } catch (error) {
      if (disposed || pending !== request) return;
      // A timeout, or no connection to /api/concierge at all.
      if (request.timedOut || error instanceof TypeError) { startBackup(request); return; }
      pending = null; clearTimeout(request.timer); request.article.remove(); input.value = text; draftMode = mode; saveDraft(); updateBusy();
      showResultLinks(error.links?.length ? error.links : [{ label: 'Talk to the team', href: '/contact/' }]);
      // Only a problem with the question itself is left here (INPUT_ERRORS).
      announce(error.message || 'We couldn’t get a reply. Try again.', true); focusComposer();
    }
  });
  on(leadName, 'input', () => { session.lead.name = leadName.value; leadError('name'); });
  on(leadEmail, 'input', () => { session.lead.email = leadEmail.value; leadError('email'); });
  on(leadForm, 'submit', async event => {
    event.preventDefault(); if (disposed || leadSending) return;
    const name = leadName.value.trim(), email = leadEmail.value.trim();
    const description = conversationSummary(session.messages, { host: location.host || 'geekingout.net' });
    const errors = validateContact({ name, email, description });
    leadError('name', errors.name || ''); leadError('email', errors.email || ''); leadStatus.textContent = '';
    if (errors.name || errors.email) { (errors.name ? leadName : leadEmail).focus(); return; }
    leadSending = true; renderLead();
    try {
      const wait = MIN_FILL_MS - (Date.now() - session.openedAt);
      if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
      const result = await sendLead({ name, email, description, elapsedMs: Date.now() - session.openedAt, website: leadTrap.value });
      if (disposed) return;
      if (!result.ok) {
        leadSending = false; renderLead();
        for (const [field, message] of Object.entries(result.fields || {})) if (field === 'name' || field === 'email') leadError(field, message);
        leadStatus.textContent = result.fields?.description ? 'The team couldn’t take this conversation as it is. Try again, or use the contact page.' : 'Check the highlighted field.';
        return;
      }
      Object.assign(session.lead, { state: 'sent', sentName: name, sentTo: email });
      leadSending = false; renderLead(); leadDone.focus({ preventScroll: true });
    } catch (error) {
      if (disposed) return;
      leadSending = false; renderLead();
      leadStatus.textContent = error?.name === 'AbortError' ? 'Sending took too long. Your details are still here, so try again.' : (error?.message || 'We couldn’t send that just now. Try again.');
    }
  });
  on(find('lead-dismiss'), 'click', () => { session.lead.state = 'dismissed'; renderLead(); announce('No problem. Choose Talk to a person whenever you want the team to follow up.'); input.focus({ preventScroll: true }); });
  on(talk, 'click', () => { session.lead.state = 'open'; renderLead(); leadName.focus(); });
  on(mic, 'click', () => {
    if (!Speech || pending || disposed) return;
    if (recognition) { stopDictation(); return; }
    cancelSpeech(); voiceBase = input.value; voiceBaseMode = draftMode; voiceTranscript = ''; voiceError = false;
    let active;
    try { active = new Speech(); } catch { announce('Voice input is not available right now. You can type instead.', true); return; }
    recognition = active; active.lang = document.documentElement.lang || 'en-US'; active.continuous = false; active.interimResults = true; active.maxAlternatives = 1;
    listening = true; updateBusy(); announce('Requesting microphone access…');
    active.onstart = () => { if (!disposed && recognition === active) announce('Listening. Your browser may use its own transcription service. Choose the microphone again when you are done.'); };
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
      if (!voiceError) announce(voiceTranscript ? 'Review the transcript, then choose Ask.' : 'No speech was detected. You can try again or type instead.');
      input.focus({ preventScroll: true });
    };
    try { active.start(); } catch { recognition = null; listening = false; updateBusy(); announce('Voice input could not start. You can type your question instead.', true); }
  });
  on(cancelVoice, 'click', () => stopDictation(true));
  on(stopReading, 'click', () => { cancelSpeech(); announce('Reading stopped.'); });
  on(clear, 'click', () => {
    if (backupSending) return;
    abortRequest(); stopDictation(true); cancelSpeech(); session.messages.length = 0; session.backup = null;
    if (session.lead.state !== 'sent') session.lead.state = 'hidden';
    input.value = ''; draftMode = 'text'; saveDraft(); log.replaceChildren(); showResultLinks([]); updateBusy(); announce('Conversation cleared. Ask a new question whenever you are ready.'); input.focus({ preventScroll: true });
  });
  const cleanup = () => {
    if (disposed) return;
    saveDraft(); abortRequest('closed'); disposed = true;
    if (recognition) { recognition.onstart = recognition.onresult = recognition.onerror = recognition.onend = null; try { recognition.abort(); } catch {} recognition = null; }
    cancelSpeech(); listeners.forEach(remove => remove()); mounts.delete(root);
  };
  mounts.set(root, cleanup); return cleanup;
}
