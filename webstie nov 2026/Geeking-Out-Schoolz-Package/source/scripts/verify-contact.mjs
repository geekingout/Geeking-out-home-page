import assert from 'node:assert/strict';
import {validateContact,sendLead} from '../.render/entry-server.js';

assert.equal(Object.keys(validateContact({})).length,3);
assert.ok(validateContact({name:'Example',email:'bad-address',description:'A project'}).email);
assert.deepEqual(validateContact({name:'Example',email:'person@example.test',description:'A project'}),{});
const payload={submissionId:'local-test-only',name:'Example',email:'person@example.test',description:'A project',elapsedMs:4000,website:''};
let received;
const success=await sendLead(payload,{fetcher:async(url,options)=>{received={url,options};return{ok:true,json:async()=>({ok:true,id:'test'})}}});
assert.equal(success.ok,true);assert.equal(received.options.headers['Content-Type'],'text/plain;charset=utf-8');assert.deepEqual(JSON.parse(received.options.body),payload);
await assert.rejects(()=>sendLead(payload,{fetcher:async()=>({ok:false})}));
await assert.rejects(()=>sendLead(payload,{fetcher:async()=>({ok:true,json:async()=>({status:'unknown'})})}));
assert.equal((await sendLead(payload,{fetcher:async()=>({ok:true,json:async()=>({ok:false,code:'validation',fields:{projectDescription:'Please add details'}})})})).ok,false);
await assert.rejects(()=>sendLead(payload,{timeout:5,fetcher:async(url,{signal})=>new Promise((resolve,reject)=>signal.addEventListener('abort',()=>reject(new DOMException('Timed out','AbortError'))))}),{name:'AbortError'});
console.log('Contact validation, transport format, confirmed success, server rejection, malformed response, and timeout checks passed using stubs. No messages sent.');
