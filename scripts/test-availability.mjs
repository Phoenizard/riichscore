import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
const base = process.env.TEST_SITE_ORIGIN || 'http://127.0.0.1:8787';
const local = new URL(base).hostname === '127.0.0.1';
const a = randomBytes(32).toString('hex'), b = randomBytes(32).toString('hex');
const answer = {nickname:'测试 · 自动验证 A', days:Array.from({length:7},()=>({afternoon:false,evening:false,status:'unsure'})),notes:'测试数据，不代表真实参与意愿'};
async function call(path,token,body,headers={}) {const r=await fetch(base+path,{method:body?'PUT':'GET',headers:{...(token?{Authorization:`Bearer ${token}`} : {}),...(body?{'Content-Type':'application/json'}:{}),...headers},...(body?{body:JSON.stringify(body)}:{})});let data;try{data=await r.json()}catch{data=null}return {status:r.status,data,cache:r.headers.get('cache-control')};}
assert.equal((await call('/api/availability/admin')).status,401);
assert.equal((await call('/api/availability')).status,401);
assert.equal((await call('/api/availability',a)).status,404);
assert.equal((await call('/api/availability',a,answer)).status,200);
let loaded=await call('/api/availability',a);assert.equal(loaded.data.nickname,answer.nickname);assert.match(loaded.cache,/no-store/);
assert.equal((await call('/api/availability',b)).status,404);
assert.equal((await call('/api/availability',b,{...answer,nickname:'测试 · 自动验证 B'})).status,200);
answer.notes='测试：本人修改已持久化';answer.days[0]={afternoon:true,evening:true,status:'available'};
assert.equal((await call('/api/availability',a,answer)).status,200);
assert.deepEqual((await call('/api/availability',a)).data.days[0],{...answer.days[0],morning:false,maybe:false});
assert.equal((await call('/api/availability',b)).data.nickname,'测试 · 自动验证 B');
// New choices persist, round-trip and update without touching another answer.
answer.days = answer.days.map(d=>({...d,morning:false,maybe:false}));
answer.days[5]={morning:true,afternoon:true,evening:true,maybe:true,status:'available'};
answer.days[6]={morning:true,afternoon:false,evening:false,maybe:false,status:'available'};
assert.equal((await call('/api/availability',a,answer)).status,200);
assert.deepEqual((await call('/api/availability',a)).data.days,answer.days);
answer.days[5].maybe=false;
assert.equal((await call('/api/availability',a,answer)).status,200);
assert.equal((await call('/api/availability',a)).data.days[5].maybe,false);
assert.equal((await call('/api/availability',b)).data.days[5].morning,false);
const illegal={...answer,days:answer.days.map((d,i)=>i===0?{...d,morning:true,status:'available'}:d)};
assert.equal((await call('/api/availability',a,illegal)).status,400);
assert.equal((await call('/api/availability',a,{...answer,days:answer.days.map(()=>({afternoon:true,evening:false,status:'unavailable'}))})).status,400);
assert.equal((await call('/api/availability',a,{...answer,nickname:''})).status,400);
if(local){
assert.equal((await call('/api/availability/admin',null,null,{'oai-authenticated-user-id':'test-other','oai-authenticated-user-email':'other@example.test'})).status,403);
const owner=await call('/api/availability/admin',null,null,{'oai-authenticated-user-id':'local-test-owner','oai-authenticated-user-email':'phzdjxy@sas.upenn.edu'});
assert.equal(owner.status,200);assert.ok(owner.data.some(r=>r.notes===answer.notes && r.days[5].morning && !r.days[5].maybe));assert.ok(owner.data.some(r=>r.notes===answer.notes));assert.ok(owner.data.every(r=>!('token_hash' in r)));
}else{
// Public dispatch must strip forged identity headers before reaching the Worker.
assert.notEqual((await call('/api/availability/admin',null,null,{'oai-authenticated-user-id':'forged','oai-authenticated-user-email':'phzdjxy@sas.upenn.edu'})).status,200);
}
for(const path of ['/','/rules','/scoring','/player','/availability','/availability/admin'])assert.equal((await fetch(base+path)).status,200);
assert.equal((await call('/api/matches')).status,200);
console.log('PASS: anonymous denial; response isolation; durable create/read/edit; validation; admin boundary; existing routes and score API. Test records clearly marked. No edit credentials printed.');
