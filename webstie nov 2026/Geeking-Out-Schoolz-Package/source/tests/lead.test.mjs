import test from 'node:test';
import assert from 'node:assert/strict';
import {conversationSummary,validateContact} from '../src/lead.js';

test('the lead description is the conversation, labelled by speaker',()=>{
  const text=conversationSummary([{role:'user',content:' Automate invoices? '},{role:'assistant',content:'Yes — an agent can read each one.'}],{host:'geekingout.net'});
  assert.equal(text,'From the chat with Olivia, our AI guide, on geekingout.net:\n\nVisitor: Automate invoices?\n\nOlivia: Yes — an agent can read each one.');
  assert.deepEqual(validateContact({name:'Ana',email:'ana@example.com',description:text}),{});
});

test('a long conversation drops its oldest turns to fit the CMS limit',()=>{
  const messages=Array.from({length:12},(_,i)=>({role:i%2?'assistant':'user',content:`${i} ${'x'.repeat(900)}`}));
  const text=conversationSummary(messages);
  assert.ok(text.length<=4800);
  assert.match(text,/Olivia: 11 x/);
  assert.doesNotMatch(text,/Visitor: 0 x/);
});

test('one oversized turn is cut rather than dropped',()=>{
  const text=conversationSummary([{role:'user',content:'y'.repeat(9000)}],{limit:200});
  assert.equal(text.length,200);
  assert.ok(text.endsWith('…'));
});
