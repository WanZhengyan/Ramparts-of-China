import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {beijingDay, dailyToken, readVisitors} from '../src/visitors.mjs';

const day = '2026-12-13';
const id = '6ddc2f81-4912-4b00-b91e-d00255144d6b';
const sample = {day, visitors:23, resetInMs:142300};

test('both entry points share one independent counter and only the homepage shows it', () => {
  const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
  const home = read('index.html'), game = read('play.html');
  const pattern = /<script type="module" async src="\.\/src\/visitors.mjs\?v=[^"]+"><\/script>/g;
  assert.equal(home.match(pattern)?.length,1);
  assert.deepEqual(game.match(pattern),home.match(pattern));
  assert.match(home,/<footer[^>]*>[\s\S]*id="visitor-count"[\s\S]*<\/footer>/);
  assert.ok(!game.includes('id="visitor-count"'));
  for(const label of ['Visitors today', '今日访客']) assert.ok(read('src/home.mjs').includes(label));
});

test('Beijing date rolls over at 16:00 UTC, including on New Year', () => {
  const t = Date.parse('2026-12-31T16:00Z');
  assert.equal(beijingDay(t-1),'2026-12-31');
  assert.equal(beijingDay(t),'2027-01-01');
});

test('only a day and a browser token are posted without credentials or referrer', async () => {
  let args;
  const result = await readVisitors(day, async()=>id, async(...a)=>{args=a;return Response.json(sample);});
  assert.deepEqual(result,sample);
  const [url, options] = args;
  assert.equal(new URL(url).pathname,'/api/visitors');
  assert.equal(options.method,'POST');
  assert.equal(options.credentials,'omit');
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.equal(options.cache,'no-store');
  assert.equal(options.body, day+':'+id);
});

test('missing browser storage reads the real count without registering a fresh visitor', async () => {
  assert.equal(await dailyToken(day),null);
  let sent;
  assert.deepEqual(await readVisitors(day,()=>null,async(url,opts)=>{
    sent=opts;
    return Response.json(sample);
  }),sample);
  assert.equal(sent.method,undefined);
  assert.equal(sent.body,undefined);
});

test('midnight or clock mismatch uses the server day to register with the correct token',async()=>{
  const requested = [];
  const data = await readVisitors('2026-12-12',d=>{requested.push(d);return id;},async()=>Response.json(sample));
  assert.deepEqual(requested,['2026-12-12',day]);
  assert.deepEqual(data,sample);
});

test('network and validation failures stay distinct from a real zero', async () => {
  const token=()=>id;
  for(const bad of [null, -1, '23', 0.2, 2**54]) {
    assert.equal(await readVisitors(day,token,async()=>Response.json({...sample,visitors:bad})),null);
  }
  assert.equal(await readVisitors(day,token,async()=>{throw Error('offline');}),null);
  assert.equal(await readVisitors(day,token,async()=>new Response(null,{status:503})),null);
  assert.equal((await readVisitors(day,()=>null,async()=>Response.json({...sample,visitors:0}))).visitors,0);
});
