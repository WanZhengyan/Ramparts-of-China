import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {losAngelesDay, closingDate, dailyToken, readVisitors} from '../src/visitors.mjs';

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

test('Los Angeles midnight changes with daylight saving time, independent of browser time zone', () => {
  for(const [instant, before, after] of [
    ['2027-01-01T08:00Z','2026-12-31','2027-01-01'],
    ['2026-03-09T07:00Z','2026-03-08','2026-03-09'],
    ['2026-07-05T07:00Z','2026-07-04','2026-07-05'],
    ['2026-11-02T08:00Z','2026-11-01','2026-11-02']
  ]) {
    const t = Date.parse(instant);
    assert.equal(losAngelesDay(t-1),before);
    assert.equal(losAngelesDay(t),after);
    assert.equal(closingDate(before),after);
  }
  assert.equal(closingDate(losAngelesDay(Date.parse('2026-12-13T03:00Z'))),'2026-12-13');
});

test('the server may schedule a full 25-hour day at the end of daylight saving time',async()=>{
  const read = ms=>readVisitors(day,()=>id,async()=>Response.json({...sample,resetInMs:ms}));
  assert.equal((await read(90_000_000)).resetInMs,90_000_000);
  assert.equal(await read(90_000_001),null);
});

test('only a day and a browser token are posted without credentials or referrer', async () => {
  let args;
  const result = await readVisitors(day, async()=>id, async(...a)=>{args=a;return Response.json(sample);});
  assert.deepEqual(result,sample);
  const [url, options] = args;
  assert.equal(new URL(url).pathname,'/api/visitors');
  assert.equal(new URL(url).searchParams.get('v'),'2');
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
