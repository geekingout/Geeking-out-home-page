// Olivia's backup script (2026-12-17). Victor: "if olivia is off for whatever
// reason just turn it into a mock chat bot that eventually submits a form.
// sometimes the claude api doesn't work so we need a backup".
//
// When /api/concierge can't answer (no key, no credit, the daily cap, a timeout,
// Anthropic down), the panel stops showing an error and runs this script for the
// rest of the conversation. It never pretends to answer: it says it can't go
// into detail, points to the pages the question names, asks for a name and an
// email, and hands the panel a lead to send through the same form pipeline as
// the lead card. Nothing here calls a model, so it costs nothing and can't fail
// the way the model did. Pure functions: the panel owns the DOM and the send.
import { linksFor } from './concierge-links.js';

const EMAIL = /[^\s@<>()[\]",;:]+@[^\s@<>()[\]",;:]+\.[^\s@<>()[\]",;:.]{2,}/;
const YES = /^(?:y|ya|yes|yeah|yep|yup|sure|ok(?:ay)?|please|send(?: it)?|go ahead|do it|sounds good|try again)\b/i;
const NO = /^(?:n|no|nope|nah|not now|not yet|cancel|don[’']?t|stop|never ?mind|skip|rather not)\b/i;
const NAME_LEAD = /^(?:(?:hi|hello|hey)[,!.\s]+)?(?:my name is|my name'?s|name is|name:|i am|i[’']?m|im|it[’']?s|its|this is|call me)\s+/i;
// Small screens read these as two buttons under Olivia's question.
export const CONFIRM = ['Send it', 'Not now'];
export const RETRY = ['Try again'];
const CONTACT = { label: 'Contact page', href: '/contact/' };

// The visitor's words the team needs (their questions and the detail they
// add) are kept; answers to the script (a name, an email, a yes) are not, since
// the form carries those in its own fields.
export const KEPT_KINDS = new Set(['question', 'detail']);

export const findEmail = text => text.match(EMAIL)?.[0].replace(/[.!?]+$/, '') || '';
export const validEmail = value => (typeof value === 'string' && EMAIL.test(value.trim()) && findEmail(value.trim()) === value.trim() ? value.trim() : '');
const firstName = name => name.split(/\s+/)[0];

export function cleanName(text) {
  return text.replace(/\s+/g, ' ').trim().replace(NAME_LEAD, '').replace(/[\s.!,;:]+$/, '').slice(0, 120);
}
// A message that reads like a sentence or a question, not a name.
const notAName = text => /[?]/.test(text) || text.length > 60 || text.split(/\s+/).length > 6;

/** What the panel's lead card or an earlier send already knows. */
export function knownContact(lead) {
  return {
    name: (lead.name || '').trim() || lead.sentName || '',
    email: validEmail(lead.email) || lead.sentTo || '',
  };
}

// The next thing to ask, given what is known. Returns [text, step, quick].
function nextAsk(contact, confirm) {
  if (!contact.name) return ['What’s your name?', 'name'];
  if (!contact.email) return [`Thanks, ${firstName(contact.name)}. What email should the team write to?`, 'email'];
  // An email the visitor didn't type to the script (left in the lead card, or
  // used for an earlier send): ask before sending on their behalf.
  if (confirm) return [`Shall I send this to the team? They’ll write to ${contact.email}.`, 'confirm', CONFIRM];
  return ['', 'send'];
}

/**
 * One visitor turn. `state` is {step, name, email}, where name and email are
 * only what the visitor typed to the script; `lead` is the panel's lead state
 * (card fields, an earlier send); `generic` says the message was a starter
 * button or too short to act on. Returns the new state, the visitor message's
 * kind, Olivia's reply ({content, links?, quick?}, null when the panel should
 * send at once) and `send` ({name, email}) when the lead should go out now.
 */
export function backupTurn(state, text, { lead = {}, generic = false } = {}) {
  const known = knownContact(lead);
  const got = { name: state.name || '', email: state.email || '' };
  const contact = () => ({ name: got.name || known.name, email: got.email || known.email });
  const step = state.step || 'start';
  const done = (kind, next, reply, extra = {}) => ({ kind, state: { ...state, ...got, ...next }, reply, ...extra });
  const sendNow = kind => done(kind, { step: 'sending' }, null, { send: contact() });
  const ask = (intro, kind, links) => {
    const [question, nextStep, quick] = nextAsk(contact(), !got.email);
    if (nextStep === 'send') return sendNow(kind);
    return done(kind, { step: nextStep }, { content: [intro, question].filter(Boolean).join(' '), links, quick });
  };

  if (step === 'start') {
    const links = linksFor(text);
    const opening = `I’m not able to answer in detail right now, so let me pass this to the team. A person reads every message the same day.${links.length ? ' There’s more on the pages below in the meantime.' : ''}`;
    if (generic) return done('question', { step: 'detail' }, { content: `${opening} First, tell me a little more about what you need.`, links });
    return ask(opening, 'question', links);
  }
  if (step === 'detail') return NO.test(text) ? ask('No problem.', 'reply') : ask('Thanks, that helps.', 'detail');
  if (step === 'name') {
    const email = findEmail(text);
    if (email) {
      got.email = email;
      const rest = cleanName(text.replace(email, ' '));
      if (rest && !notAName(rest)) got.name = rest;
      return got.name || known.name ? ask('', 'email') : done('email', { step: 'name' }, { content: 'Got your email. And your name?' });
    }
    if (NO.test(text) && text.length < 20) return done('reply', { step: 'name' }, { content: 'The team needs something to call you. A first name is fine.' });
    if (notAName(text)) return done('detail', { step: 'name' }, { content: 'I’ll pass that on too. What’s your name?' });
    got.name = cleanName(text);
    if (!got.name) return done('reply', { step: 'name' }, { content: 'What’s your name?' });
    return ask('', 'name');
  }
  if (step === 'email') {
    const email = findEmail(text);
    if (email) { got.email = email; return ask('', 'email'); }
    if (NO.test(text)) return done('reply', { step: 'email' }, { content: 'The team needs an email to write back. If you’d rather not share one here, the contact page has other ways to reach us.', links: [CONTACT] });
    return done('reply', { step: 'email' }, { content: 'That doesn’t look like an email address. What email should the team write to?' });
  }
  if (step === 'confirm' || step === 'retry') {
    if (YES.test(text)) return sendNow('reply');
    if (NO.test(text)) return done('reply', { step: 'declined' }, { content: 'No problem. Nothing has been sent. Write here whenever you want the team to have it.' });
    return done('detail', { step: 'confirm' }, { content: `I’ll include that. Shall I send it now? They’ll write to ${contact().email}.`, quick: CONFIRM });
  }
  // 'sent' or 'declined': a new message after the visitor finished or said no.
  const { name, email } = contact();
  if (!name || !email) return ask('Thanks.', 'question');
  return done('question', { step: 'confirm' }, { content: `${step === 'sent' ? 'Want me to send this to the team as well?' : 'Shall I send this to the team?'} They’ll write to ${email}.`, quick: CONFIRM });
}

/** Olivia's reply once the panel has tried to send the lead. */
export function backupSent(state, result, sent) {
  if (result?.ok) return { state: { ...state, step: 'sent' }, reply: { content: `Done. The team has your message and will write to ${sent.email}. Thanks, ${firstName(sent.name)}!` } };
  const field = result?.fields && Object.keys(result.fields)[0];
  const said = field && String(result.fields[field]).trim();
  if (field === 'email') return { state: { ...state, email: '', step: 'email' }, reply: { content: `${said || 'That email address didn’t go through.'} What email should the team write to?` } };
  if (field === 'name') return { state: { ...state, name: '', step: 'name' }, reply: { content: `${said || 'That name didn’t go through.'} What’s your name?` } };
  if (field) return { state: { ...state, step: 'declined' }, reply: { content: 'The team couldn’t take this message as it is. The contact page will get it to them.', links: [CONTACT] } };
  return { state: { ...state, step: 'retry' }, reply: { content: 'I couldn’t send that just now. Want me to try again?', links: [CONTACT], quick: RETRY } };
}

/** The input's placeholder and keyboard hints while the script waits on a step. */
export function backupPrompt(step) {
  if (step === 'name') return { placeholder: 'Your name', autocomplete: 'name', inputmode: 'text' };
  if (step === 'email') return { placeholder: 'you@company.com', autocomplete: 'email', inputmode: 'email' };
  if (step === 'confirm' || step === 'retry') return { placeholder: 'Type yes or no', autocomplete: 'off', inputmode: 'text' };
  if (step === 'detail') return { placeholder: 'A little more about what you need', autocomplete: 'off', inputmode: 'text' };
  return { placeholder: 'Write to the team', autocomplete: 'off', inputmode: 'text' };
}
