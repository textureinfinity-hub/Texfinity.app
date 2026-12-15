// Run with: node --test tests/*.test.mjs
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import '../price.js';
import '../checkout.js';

const make=(save,has=()=>true)=>createCheckout({cart:{has},save});
const saved=async()=>({saved:true,refused:''});

test('wrong entries never reach the server',async()=>{
  const c=make(()=>assert.fail('saved a wrong entry'));
  for(const [email,discord,field] of [['','efou_','email'],['nope','efou_','email'],['a@b.co','','discord'],['a@b.co','a..b','discord'],['a@b.co','Two Words','discord']]){
    const r=await c.submit(email,discord);
    assert.equal(r.field,field);assert.ok(r.error);assert.equal(c.busy,false);
  }
});

test('while typing, an empty box is fine and a wrong one is not',()=>{
  const c=make(saved);
  assert.equal(c.emailError(' '),'');assert.equal(c.emailError(' a@b.co '),'');assert.ok(c.emailError('a@b'));
  assert.equal(c.discordError(''),'');assert.equal(c.discordError('@Efou_'),'');assert.ok(c.discordError('x'));
});

test('a good order is cleaned up, saved and ready for Ko-fi',async()=>{
  let sent;const c=make(async o=>{sent=o;return saved()});
  const p=c.submit(' a@b.co ',' @Efou_ ');
  assert.equal(c.busy,true);
  assert.deepEqual(await p,{ready:true});
  assert.deepEqual(sent,{email:'a@b.co',discord:'efou_'});
  assert.equal(c.busy,false);assert.equal(c.roleSaved,true);
  assert.match(c.orderText(),/^Texfinity Pro order\nEmail for the license: a@b\.co\nDiscord: @efou_\nItems: PRO\nTotal: €(14\.99|20)\nPaid with Ko-fi \(receipt attached\)$/);
});

test('Pro is €14.99 until 1 January 2027 00:00 in Sofia, then €20 by itself',t=>{
  const end=Date.parse('2026-12-31T22:00:00Z'),c=make(saved);
  const order=total=>'Texfinity Pro order\nEmail for the license: \nDiscord: @\nItems: PRO\nTotal: '+total+'\nPaid with Ko-fi (receipt attached)';
  t.mock.timers.enable({apis:['Date'],now:end-1});
  assert.deepEqual([proPrice().sale,c.PRICE,c.orderText()],[true,14.99,order('€14.99')]);
  assert.equal(proPrice().endText,'1 January 2027, 00:00 Bulgarian time');
  t.mock.timers.setTime(end);
  assert.deepEqual([proPrice().sale,c.PRICE,c.orderText()],[false,20,order('€20')]);
});

test('a refused name stops the order',async()=>{
  const r=await make(async()=>({saved:false,refused:'No such user'})).submit('a@b.co','efou_');
  assert.deepEqual(r,{field:'discord',error:'No such user'});
});

test('a broken server never blocks the sale',async()=>{
  let down=false;const c=make(async()=>{if(down)throw new Error('down');return saved()});
  await c.submit('a@b.co','efou_');down=true;
  assert.deepEqual(await c.submit('a@b.co','efou_'),{ready:true});
  assert.equal(c.roleSaved,false);assert.equal(c.busy,false);
});

test('removing Pro while waiting stops the order',async()=>{
  let inCart=true;
  const c=make(async()=>{inCart=false;return saved()},()=>inCart);
  assert.deepEqual(await c.submit('a@b.co','efou_'),{});
});

test('paid and start over',()=>{
  const c=make(saved);assert.equal(c.stage,'details');
  c.paid();assert.equal(c.stage,'paid');c.restart();assert.equal(c.stage,'details');
});

test('accountServer reads the answers and gives up on a hanging server',async t=>{
  let answer,got;
  const s=createServer((q,r)=>{let b='';q.on('data',d=>b+=d).on('end',()=>{got=[q.method,q.url,JSON.parse(b)];if(answer)r.writeHead(answer[0]).end(answer[1])})});
  await new Promise(r=>s.listen(0,'127.0.0.1',r));
  t.after(()=>{s.closeAllConnections();s.close()});
  const save=accountServer('http://127.0.0.1:'+s.address().port,300),order={email:'a@b.co',discord:'efou_'};
  answer=[200,'{"ok":true}'];assert.deepEqual(await save(order),{saved:true,refused:''});
  assert.deepEqual(got,['POST','/pro-discord',order]);
  answer=[400,'{"error":"bad name"}'];assert.deepEqual(await save(order),{saved:false,refused:'bad name'});
  answer=[500,'oops'];assert.deepEqual(await save(order),{saved:false,refused:''});
  answer=null;await assert.rejects(save(order),{name:'TimeoutError'});
});
