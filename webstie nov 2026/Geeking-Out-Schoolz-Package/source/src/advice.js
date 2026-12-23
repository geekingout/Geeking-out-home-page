// The people outside our cafe: who they are, what they advise, and where they stand. Business, software and marketing,
// two tips each, and then a word about where to take it: the contact page, which opens with their topic already written.
// They are neighborhood characters, not clients, so nobody claims we did work for them. No three.js here, so it can be tested.
import { BLOCK_SEATS as SEAT } from './city/plan.js';

const at = (x, z, rest = {}) => ({ x, z, doing: 'host', stay: [12, 24], ...rest }), look = (x, z) => ({ look: { x, z } });
const sit = ({ x, z, table, beside }) => ({ x, z, look: table, beside, doing: 'sit', stay: [24, 44] });
// Three circles of people talking, a pair by the window, a pair at the curb, and whoever is reading the wall on the avenue.
const CORNER = look(-31.7, 2.9), MIDDLE = look(-26.3, 4.75), DOOR = look(-19.8, 4.7), CURB = look(-30, 4.75), WINDOW = look(-26.2, 1.2), WALL = look(-29.6, -8.6);

/**
 * `who`: whose likeness (characters.js). `outfit`: other clothes and hair for a face that is also seen elsewhere.
 * `hook` is called out to whoever walks by; `lead` is the last thing they say; `topic` completes "I’d like to discuss …"
 * in the contact form. `phone`: there on a phone too.
 */
export const ADVISERS = [
  { id: 'rosa', name: 'Rosa', job: 'Runs a bakery', field: 'Business', who: 'coderF', phone: true, hook: 'Buying software? Ask me first.',
    tips: ['Before you buy software, write the job on one page: who does what, in what order. Sometimes the fix is the order, not the software.', 'Buy for the job you have today. You can always add to it. It’s much harder to get a team to unlearn something.'],
    lead: 'Off the shelf, or built for you? Geeking Out is a good place to ask. It’s a fair first question.', topic: 'whether to buy software or have it built',
    stops: [sit(SEAT.a1), at(-26.7, 1, WINDOW), at(-24.3, -6.3, { ...look(-24.3, -8.7), doing: 'stand' })] },
  { id: 'marcus', name: 'Marcus', job: 'Owns a repair shop', field: 'Business', who: 'producer', phone: true, hook: 'Who holds your passwords?',
    tips: ['Put your domain, your website and your email in the company’s name. If one person leaves, the business shouldn’t leave with them.', 'Make one list of every account: who can open it, and what it costs. Do it once, then keep it current.'],
    lead: 'If your website is a mystery box somebody set up years ago, Geeking Out can help you take it over.', topic: 'taking over a website someone else built',
    stops: [at(-32.5, 2.9, CORNER), sit(SEAT.c1), at(-16.7, 2.2, look(-16.5, 3.3))] },
  { id: 'june', name: 'June', job: 'Runs a nonprofit', field: 'Business', who: 'schoolz', phone: true, hook: 'Don’t automate that yet.',
    tips: ['Time a task before you automate it. Ten minutes a month? Leave it alone. An hour a day? That’s your project.', 'Start with the step everyone complains about. Those are the hours your team will be glad to get back.'],
    lead: 'Got a task like that? Describe it to Geeking Out the way you’d explain it to a new hire.', topic: 'automating a task that eats up our day',
    stops: [at(-27.05, 4.6, MIDDLE), sit(SEAT.b2), at(-31.1, -2.2, { ...look(-29, -2.2), doing: 'stand' })] },
  { id: 'walt', name: 'Walt', job: 'Retired shopkeeper', field: 'Business', who: 'walkerC', outfit: { top: '#5b6b4e', bottom: '#5a4a3c' }, hook: 'Forty years in retail. Ask away.',
    tips: ['Call five customers and ask why they picked you. Write down their exact words. That’s your pitch.', 'Pick one number and look at it every Monday. Calls, bookings, orders: whichever one pays the rent.'],
    lead: 'Want that number on a screen instead of in your head? Geeking Out can build that.', topic: 'a dashboard for the numbers we watch',
    stops: [sit(SEAT.b1), at(-23.2, 4.25, look(-22.2, 4.3))] },
  { id: 'theo', name: 'Theo', job: 'App developer', field: 'Software', who: 'coderM', phone: true, outfit: { top: '#35506b', bottom: '#4a4a4e' }, hook: 'Build less. Seriously.',
    tips: ['Build the smallest version someone would miss if you took it away. Show it to five real people, then build the next piece.', 'Ask who owns the code and where it lives. The answer should be you, in your own account.'],
    lead: 'Geeking Out can help you find that first version. Bring the idea, even a messy one.', topic: 'the first version of an app',
    stops: [at(-31.3, 2.2, CORNER), at(-31.2, -4.6, { ...look(-29, -4.6), doing: 'stand' }), at(-19.5, 5.4, DOOR)] },
  { id: 'leo', name: 'Leo', job: 'Software tester', field: 'Software', who: 'staffy', outfit: { bottom: '#5a4a38' }, hook: 'Try your site on an old phone.',
    tips: ['Open your website on an old phone, away from Wi-Fi. Plenty of your customers see it that way.', 'Then try using it with only the Tab key. Where you get stuck, so does anyone who can’t use a mouse.'],
    lead: 'If either test hurt, send Geeking Out the address and say where it went wrong.', topic: 'a website that’s slow or hard to use',
    stops: [at(-25.65, 4.4, MIDDLE), at(-16.5, 3.3, look(-16.7, 2.2))] },
  { id: 'maya', name: 'Maya', job: 'Data engineer', field: 'Software', who: 'walkerD', phone: true, hook: 'Thinking about AI? Start small.',
    tips: ['Let AI write the draft and let a person press send. Start there, above all with anything a customer will read.', 'AI answers are only as good as what you feed them. Gather the documents you trust, and leave out the old ones.'],
    lead: 'That’s how Geeking Out builds its own agents. Ask what one could do for you.', topic: 'what AI could do for our team',
    stops: [at(-31.3, 3.6, CORNER), at(-22.2, 4.3, look(-23.2, 4.25)), at(-19.2, -6.35, { ...look(-19.2, -8.7), doing: 'stand' })] },
  { id: 'sam', name: 'Sam', job: 'IT manager', field: 'Software', who: 'producer', outfit: { top: '#6e2f33', bottom: '#6b6250', hair: '#8a6a4c' }, hook: 'When did you last test a backup?',
    tips: ['A backup you’ve never restored is a guess. Restore one this month, and time how long it takes.', 'Turn on two-step sign-in for email first. Whoever gets into your email can reset almost everything else.'],
    lead: 'Running on something old that nobody wants to touch? That’s a good reason to talk to Geeking Out.', topic: 'an old system nobody wants to touch',
    stops: [at(-20.55, 4.6, DOOR), at(-32.3, -6.5, { ...WALL, doing: 'stand' })] },
  { id: 'nadia', name: 'Nadia', job: 'Brand designer', field: 'Marketing', who: 'planner', phone: true, hook: 'What do you do? One line.',
    tips: ['Say what you do in the first line of your website. If a stranger can’t repeat it back, rewrite it.', 'Give each page one main button. When everything is shouting, nobody knows where to click.'],
    lead: 'Geeking Out designs the site around that one line. Bring yours, or work it out together.', topic: 'a new website',
    stops: [sit(SEAT.a2), at(-32.2, -3.3, look(-31.2, -3.4)), at(-25.7, 1.35, WINDOW)] },
  { id: 'simone', name: 'Simone', job: 'Sales coach', field: 'Marketing', who: 'walkerA', phone: true, outfit: { top: '#7c2f3f', bottom: '#3c3034' }, hook: 'How fast do you reply?',
    tips: ['Answer new inquiries the same day. It costs nothing, and people remember who got back to them first.', 'Count the fields on your contact form. Keep the ones you’d use on a first call, and drop the rest.'],
    lead: 'Geeking Out can build an assistant that answers the easy ones at night and hands you the rest.', topic: 'an assistant that answers our inquiries',
    stops: [at(-19.2, 4.15, DOOR), at(-30.5, 4.6, CURB)] },
  { id: 'dre', name: 'Dre', job: 'Photographer', field: 'Marketing', who: 'walkerB', phone: true, outfit: { top: '#6d4a34', bottom: '#3d434d' }, hook: 'Lose the stock photos.',
    tips: ['Use photos of your real place and your real people. A phone by a window is enough to start.', 'Put your hours, address and prices in words, not inside a picture. Search engines and screen readers need the words.'],
    lead: 'Geeking Out builds sites you can update yourself, so the photos stay current. Go say hello.', topic: 'a website we can update ourselves',
    stops: [at(-26.3, 5.5, MIDDLE), at(-31.5, -7.6, { ...WALL, doing: 'stand' })] },
  { id: 'ines', name: 'Ines', job: 'Owns a salon', field: 'Marketing', who: 'coderF', outfit: { top: '#1f6f6b', bottom: '#2f3a52', hair: '#5a4334' }, hook: 'Ask for the review today.',
    tips: ['Ask for a review the day the job is done. Send the link, so it takes one tap.', 'Search for yourself the way a customer would: what you do, plus your neighborhood. See who comes up first.'],
    lead: 'Not you? Tell Geeking Out what you searched for.', topic: 'getting found by people nearby',
    stops: [sit(SEAT.c2), at(-29.5, 4.95, CURB)] },
  // These two were at the cafe already (cafe.js); they have something to say as well.
  { id: 'regular', name: 'Grant', job: 'Accountant', field: 'Business', phone: true, hook: 'Check your subscriptions.',
    tips: ['Go through last month’s card statement and mark every subscription. Cancel the ones nobody can explain.', 'If your team copies numbers from one tool to another by hand, that’s a cost too. It just doesn’t send an invoice.'],
    lead: 'Geeking Out can get those tools talking to each other. Tell them which two.', topic: 'connecting the tools we already use' },
  { id: 'guest', name: 'Finn', job: 'Coffee roaster', field: 'Marketing', hook: 'You don’t need five social apps.',
    tips: ['Pick the one place your customers already are, and show up there every week. Skip the rest for now.', 'Collect email addresses, with permission. A social account can vanish overnight. The list is yours.'],
    lead: 'Geeking Out can build the page where people join that list.', topic: 'a page where customers sign up' },
];
export const adviceFrom = id => ADVISERS.find(person => person.id === id) || null;
export const ROUNDS = Object.fromEntries(ADVISERS.filter(person => person.stops).map(person => [person.id, person.stops]));
/** What they say, a card at a time: the tips, and then where to take it. */
export const cards = ({ field, tips, lead }) => [...tips.map((text, i) => ({ step: `${field} · Tip ${i + 1} of ${tips.length}`, text })), { step: `${field} · What next`, text: lead }];
