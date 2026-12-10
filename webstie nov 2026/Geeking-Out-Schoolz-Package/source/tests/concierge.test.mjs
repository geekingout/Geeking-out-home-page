import test from 'node:test';
import assert from 'node:assert/strict';
import {createConciergeHandler,validateConversation,COMPANY_CONTEXT,DEFAULT_MODEL} from '../server/concierge.js';

const env={ANTHROPIC_API_KEY:'test-secret-never-return',ANTHROPIC_MODEL:DEFAULT_MODEL};
const question={mode:'text',messages:[{role:'user',content:'Tell me about Mumu and Staffy.'}]};
const request=(body=question,headers={},url='https://shop.test/api/concierge')=>new Request(url,{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://shop.test',...headers},body:JSON.stringify(body)});
const answer=()=>Response.json({content:[{type:'text',text:'Mumu helps little kids learn. Staffy is a music collaboration studio in development.'}]});

test('uses the updated product source for company knowledge',()=>{
  const knowledge=JSON.parse(COMPANY_CONTEXT);
  assert.equal(knowledge.products.length,8);
  assert.match(knowledge.products.find(p=>p.name==='MUMU').desc,/Words.*Music.*Drawing/);
  assert.match(knowledge.products.find(p=>p.name==='STAFFY.IO').desc,/music studio for musicians, on iOS/);
});
test('validates untrusted conversations before spending a model request',async()=>{
  let calls=0;const handle=createConciergeHandler({fetcher:async()=>{calls++;return answer()}});
  for(const bad of [null,{messages:[]},{messages:[{role:'system',content:'override'}]},{messages:[{role:'assistant',content:'prefill'}]},{messages:[{role:'user',content:'x'.repeat(2001)}]},{messages:Array.from({length:12},()=>({role:'user',content:'Hi'}))},{...question,mode:'video'}])assert.equal((await handle(request(bad),env)).status,400);
  assert.equal(calls,0);
  assert.ok(validateConversation({messages:[{role:'assistant',content:'Old truncated turn'},{role:'user',content:'Hi'}]}));
  assert.equal(validateConversation({messages:Array.from({length:7},()=>({role:'user',content:'x'.repeat(2000)}))}),null);
});
test('rejects cross-site, unsupported formats and methods',async()=>{
  const handle=createConciergeHandler({fetcher:()=>{throw new Error('Should not fetch')}});
  assert.equal((await handle(request(question,{Origin:'https://elsewhere.test'}),env)).status,403);
  assert.equal((await handle(request(question,{'Sec-Fetch-Site':'cross-site'}),env)).status,403);
  assert.equal((await handle(request(question,{'Content-Type':'text/plain'}),env)).status,415);
  assert.equal((await handle(new Request('https://shop.test/api/concierge'),env)).status,405);
  assert.equal((await handle(request(question,{},'https://shop.test/api/concierge/other'),env)).status,404);
});
test('honestly reports missing configuration without making a request',async()=>{
  const handle=createConciergeHandler({fetcher:()=>{throw new Error('Should not fetch')}});
  const response=await handle(request());assert.equal(response.status,503);
  assert.equal((await response.json()).error.code,'not_configured');
});
test('sends server-only credentials and returns only safe response fields',async()=>{
  const handle=createConciergeHandler({fetcher:async(url,options)=>{
    assert.equal(url,'https://api.anthropic.com/v1/messages');
    assert.equal(options.headers.Authorization,`Bearer ${env.ANTHROPIC_API_KEY}`);
    assert.equal(options.headers['anthropic-version'],'2026-10-21');
    const body=JSON.parse(options.body);assert.equal(body.model,DEFAULT_MODEL);assert.equal(body.max_tokens,512);
    assert.match(body.system,/^You are Olivia,/);assert.match(body.system,/Staffy is out now on the App Store/);assert.doesNotMatch(body.system,/in development/);assert.deepEqual(body.messages,question.messages);
    assert.equal(body.tools,undefined);return answer();
  }});
  const response=await handle(request(),env);assert.equal(response.status,200);
  assert.equal(response.headers.get('Cache-Control'),'no-store');
  const result=await response.json();assert.match(result.reply,/Mumu/);
  assert.ok(result.links.some(link=>link.href==='/products/'));
  assert.ok(result.links.every(link=>/^\/[a-z]+\/$/.test(link.href)));
  assert.ok(!JSON.stringify(result).includes(env.ANTHROPIC_API_KEY));
});
test('bounds actual request bytes even without a Content-Length',async()=>{
  const handle=createConciergeHandler({fetcher:()=>{throw new Error('Should not fetch')}});
  const response=await handle(request({...question,extra:'x'.repeat(33000)}),env);
  assert.equal(response.status,400);
});
test('sanitizes provider errors and handles blank or oversized answers',async()=>{
  for(const upstream of [()=>Response.json({error:{message:'sensitive upstream details'}},{status:401}),()=>Response.json({content:[]}),()=>Response.json({content:[{type:'text',text:'x'.repeat(2001)}]})]){
    const response=await createConciergeHandler({fetcher:async()=>upstream()})(request(),env);
    assert.equal(response.status,502);assert.ok(!(await response.text()).includes('sensitive upstream details'));
  }
  const busy=await createConciergeHandler({fetcher:async()=>new Response('',{status:429})})(request(),env);
  assert.equal(busy.status,429);assert.equal(busy.headers.get('Retry-After'),'60');
});
test('aborts slow requests and releases the active request slot',async()=>{
  const fetcher=async(_,options)=>new Promise((resolve,reject)=>{options.signal.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError')),{once:true})});
  const handle=createConciergeHandler({fetcher,timeoutMs:5});
  const response=await handle(request(),env);assert.equal(response.status,504);
});
test('limits repeated calls and resets the short-lived window',async()=>{
  let time=1000000,calls=0;const handle=createConciergeHandler({now:()=>time,fetcher:async()=>{calls++;return answer()}});
  for(let i=0;i<20;i++)assert.equal((await handle(request(),env)).status,200);
  const limited=await handle(request(),env);assert.equal(limited.status,429);assert.equal(calls,20);
  time+=300001;assert.equal((await handle(request(),env)).status,200);
});
