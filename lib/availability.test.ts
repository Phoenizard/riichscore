import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyDays, normalizeDays, validateAnswer, summarizeDay, dayDescription, dayOptions, type Day } from './availability.ts';

test('weekend morning and tentative choices remain separate from confirmed counts', () => {
  const a={nickname:'测试确定',days:emptyDays(),notes:''};
  a.days[5]={morning:true,afternoon:true,evening:true,maybe:false,status:'available'};
  const b={nickname:'测试可能',days:emptyDays(),notes:''};
  b.days[5]={...a.days[5],maybe:true};
  validateAnswer(a);validateAnswer(b);
  assert.deepEqual(summarizeDay([a,b],5),{morning:['测试确定'],afternoon:['测试确定'],evening:['测试确定'],maybe:['测试可能']});
  assert.match(dayDescription(b.days[5]),/^可能可以（上午/);
  b.days[5]={...emptyDays()[5],maybe:true};
  assert.equal(validateAnswer(b).days[5].maybe,true);
  assert.equal(dayDescription(b.days[5]),'可能可以');
  assert.deepEqual(dayOptions(0).map(o=>o[0]),['afternoon','evening','maybe']);
  assert.deepEqual(dayOptions(6).map(o=>o[0]),['morning','afternoon','evening','maybe']);
});
test('weekdays reject morning and all new flags reject nonboolean values',()=>{
  const a={nickname:'测试',days:emptyDays(),notes:''};
  a.days[0]={...a.days[0],morning:true,status:'available'};
  assert.throws(()=>validateAnswer(a),/仅限/);
  a.days=emptyDays();
  assert.throws(()=>validateAnswer({...a,days:a.days.map(d=>({...d,maybe:'yes'}))}));
});
test('legacy answers preserve available and unavailable values without inventing new selections',()=>{
  const old=[{afternoon:true,evening:true,status:'available'},{afternoon:false,evening:false,status:'unavailable'},...Array.from({length:5},()=>({afternoon:false,evening:false,status:'unsure'}))] as Day[];
  const normalized=normalizeDays(old);
  assert.equal(normalized[0].morning,false);assert.equal(normalized[0].maybe,false);
  assert.equal(normalized[1].status,'unavailable');assert.equal(old[0].morning,undefined);
  assert.equal(validateAnswer({nickname:'旧答案',days:old,notes:''}).days[0].evening,true);
  assert.deepEqual(summarizeDay([{nickname:'旧答案',days:normalized,notes:''}],0).afternoon,['旧答案']);
});
