import test from 'node:test';
import assert from 'node:assert/strict';
import {backupTurn,backupSent,findEmail,cleanName,knownContact,KEPT_KINDS} from '../src/concierge-backup.js';
import {conversationSummary} from '../src/lead.js';

const blank={name:'',email:'',state:'hidden',sentName:'',sentTo:''};
// Plays a conversation through the script; returns every turn.
function play(texts,{lead=blank,generic=false}={}){
  let state={step:'start'};const turns=[];
  texts.forEach((text,i)=>{const turn=backupTurn(state,text,{lead,generic:i===0&&generic});turns.push(turn);state=turn.state});
  return turns;
}

test('a question becomes a name, an email and a send, with no confirmation when the visitor typed them',()=>{
  const [first,name,email]=play(['We want to automate our invoice processing with AI agents.','Ana Ruiz','ana@example.com']);
  assert.equal(first.kind,'question');
  assert.match(first.reply.content,/not able to answer in detail right now/);
  assert.match(first.reply.content,/What’s your name\?$/);
  assert.ok(first.reply.links.some(link=>link.href==='/services/ai-agents-automation/'),'points to the service the question names');
  assert.equal(name.kind,'name');
  assert.equal(name.reply.content,'Thanks, Ana. What email should the team write to?');
  assert.equal(email.kind,'email');
  assert.equal(email.reply,null);
  assert.deepEqual(email.send,{name:'Ana Ruiz',email:'ana@example.com'});
  assert.equal(email.state.step,'sending');
});

test('a starter or a one-liner gets asked for more first',()=>{
  const [first,detail]=play(['Build an app or site','A booking app for our three gyms'],{generic:true});
  assert.equal(first.state.step,'detail');
  assert.match(first.reply.content,/tell me a little more/);
  assert.equal(detail.kind,'detail');
  assert.equal(detail.reply.content,'Thanks, that helps. What’s your name?');
});

test('names are cleaned, and a sentence at the name step is kept as detail',()=>{
  assert.equal(cleanName('Hi, my name is Ana.'),'Ana');
  assert.equal(cleanName("I'm  Bo Lee"),'Bo Lee');
  const [,detail,name]=play(['We need a website for our law firm with client intake','Can you also handle the hosting and the domain for us?','Bo']);
  assert.equal(detail.kind,'detail');
  assert.equal(detail.state.step,'name');
  assert.match(detail.reply.content,/pass that on too/);
  assert.equal(name.state.name,'Bo');
});

test('an email given at the name step is taken, and the name asked after it',()=>{
  const [,email,name]=play(['We need a website for our law firm with client intake','bo@firm.com','Bo']);
  assert.equal(email.kind,'email');
  assert.equal(email.reply.content,'Got your email. And your name?');
  assert.deepEqual(name.send,{name:'Bo',email:'bo@firm.com'});
  const [,both]=play(['We need a website for our law firm with client intake','Bo Lee, bo@firm.com']);
  assert.deepEqual(both.send,{name:'Bo Lee',email:'bo@firm.com'});
});

test('a bad email is asked for again, never sent',()=>{
  const [,,bad,no,good]=play(['We need a website for our law firm with client intake','Bo','bo at firm dot com','no','bo@firm.com']);
  assert.equal(bad.send,undefined);
  assert.match(bad.reply.content,/doesn’t look like an email/);
  assert.equal(no.state.step,'email');
  assert.ok(no.reply.links.some(link=>link.href==='/contact/'));
  assert.deepEqual(good.send,{name:'Bo',email:'bo@firm.com'});
  assert.equal(findEmail('it is bo@firm.com.'),'bo@firm.com');
});

test('details left in the lead card, or used for an earlier send, are confirmed before sending',()=>{
  const lead={...blank,name:'Ana',email:'ana@example.com'};
  const [first,yes]=play(['We want to automate our invoice processing with AI agents.','Send it'],{lead});
  assert.equal(first.state.step,'confirm');
  assert.deepEqual(first.reply.quick,['Send it','Not now']);
  assert.match(first.reply.content,/They’ll write to ana@example\.com\.$/);
  assert.deepEqual(yes.send,{name:'Ana',email:'ana@example.com'});
  const [,no,again]=play(['We want to automate our invoice processing with AI agents.','Not now','Actually, yes please'],{lead});
  assert.equal(no.send,undefined);
  assert.match(no.reply.content,/Nothing has been sent/);
  assert.equal(again.state.step,'confirm');
  // A card email with only the name asked: still confirmed.
  const [,named]=play(['We want to automate our invoice processing with AI agents.','Ana'],{lead:{...blank,email:'ana@example.com'}});
  assert.equal(named.state.step,'confirm');
  assert.deepEqual(knownContact({...blank,sentName:'Cy',sentTo:'cy@example.com'}),{name:'Cy',email:'cy@example.com'});
  assert.deepEqual(knownContact({...blank,name:'Ana',email:'not-an-email'}),{name:'Ana',email:''});
});

test('after a send, a new message offers to send that too',()=>{
  const [,,email]=play(['We want to automate our invoice processing with AI agents.','Ana','ana@example.com']);
  const sent=backupSent(email.state,{ok:true},email.send);
  assert.equal(sent.state.step,'sent');
  assert.equal(sent.reply.content,'Done. The team has your message and will write to ana@example.com. Thanks, Ana!');
  const more=backupTurn(sent.state,'Also: we use QuickBooks.',{lead:blank});
  assert.equal(more.kind,'question');
  assert.equal(more.state.step,'confirm');
  assert.match(more.reply.content,/as well/);
});

test('a failed send says so and offers a retry; a rejected field is asked again',()=>{
  const state={step:'sending',name:'Ana',email:'ana@example.com'};
  const down=backupSent(state,{ok:false},state);
  assert.equal(down.state.step,'retry');
  assert.deepEqual(down.reply.quick,['Try again']);
  assert.deepEqual(backupTurn(down.state,'Try again',{lead:blank}).send,{name:'Ana',email:'ana@example.com'});
  const email=backupSent(state,{ok:false,fields:{email:'That email address does not look right.'}},state);
  assert.equal(email.state.step,'email');
  assert.equal(email.state.email,'');
  assert.match(email.reply.content,/^That email address does not look right\. What email/);
  const description=backupSent(state,{ok:false,fields:{description:'Too long.'}},state);
  assert.ok(description.reply.links.some(link=>link.href==='/contact/'));
});

test('the team gets the visitor’s own words, marked as taken by the backup',()=>{
  const turns=play(['Build an app or site','A booking app for our three gyms','Ana','ana@example.com'],{generic:true});
  const messages=turns.flatMap((turn,i)=>[{role:'user',content:['Build an app or site','A booking app for our three gyms','Ana','ana@example.com'][i],kind:turn.kind},...(turn.reply?[{role:'assistant',content:turn.reply.content,scripted:true}]:[])]);
  const kept=messages.filter(message=>message.role==='user'?KEPT_KINDS.has(message.kind):!message.scripted);
  const text=conversationSummary(kept,{host:'geekingout.net',backup:true});
  assert.equal(text,'From the chat with Olivia on geekingout.net. Her AI answers were offline, so she took the visitor’s details for the team:\n\nVisitor: Build an app or site\n\nVisitor: A booking app for our three gyms');
});
