import assert from 'node:assert/strict';
import test from 'node:test';
import {STAGE_ORDER} from '../src/campaign.mjs';
import {createMusicPlayer, getTrackInfo} from '../src/music.mjs';

class VisibilityDocument extends EventTarget {
  hidden = false;
  listeners = new Set();
  addEventListener(type, listener, ...options) {
    super.addEventListener(type, listener, ...options);
    if (type === 'visibilitychange') this.listeners.add(listener);
  }
  removeEventListener(type, listener, ...options) {
    super.removeEventListener(type, listener, ...options);
    if (type === 'visibilitychange') this.listeners.delete(listener);
  }
  show(visible) {
    this.hidden = !visible;
    this.dispatchEvent(new Event('visibilitychange'));
  }
}

// The audio clock only advances while running. Source stop() accepts a future
// time and triggers ended when the virtual clock reaches it, like Web Audio.
class Parameter {
  constructor(value = 0) { this.value = value; }
  setValueAtTime(value) { this.value = value; return this; }
  linearRampToValueAtTime(value) { return this.setValueAtTime(value); }
  exponentialRampToValueAtTime(value) { return this.setValueAtTime(value); }
  setTargetAtTime(value) { return this.setValueAtTime(value); }
  cancelScheduledValues() { return this; }
}

class FakeNode {
  connections = new Set();
  connect(destination) { this.connections.add(destination); return destination; }
  disconnect() { this.connections.clear(); }
}

class Source extends FakeNode {
  stopAt = Infinity;
  ended = false;
  constructor(context) { super(); this.context = context; }
  start() {
    assert.equal(this.started, undefined, 'a source can only start once');
    this.started = true;
    this.context.started.push(this);
  }
  stop(time = this.context.currentTime) { this.stopAt = time; }
  finishIfDue() {
    if (!this.ended && this.stopAt <= this.context.currentTime) {
      this.ended = true;
      this.onended?.();
    }
  }
}

class FakeContext {
  currentTime = 0;
  sampleRate = 24000;
  state = 'suspended';
  started = [];
  destination = new FakeNode();
  createGain() { return Object.assign(new FakeNode(), {gain:new Parameter(1)}); }
  createBiquadFilter() {
    return Object.assign(new FakeNode(), {frequency:new Parameter(350), Q:new Parameter(1), gain:new Parameter()});
  }
  createOscillator() {
    return Object.assign(new Source(this), {frequency:new Parameter(440), detune:new Parameter()});
  }
  createBufferSource() { return Object.assign(new Source(this), {playbackRate:new Parameter(1)}); }
  createBuffer(channels, length, sampleRate) {
    const data = Array.from({length:channels}, () => new Float32Array(length));
    return {duration:length/sampleRate, getChannelData:channel => data[channel]};
  }
  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
  async close() { this.state = 'closed'; }
  advance(dt) {
    if (this.state !== 'running') return;
    this.currentTime += dt;
    this.started.forEach(source => source.finishIfDue());
  }
}

const settle = () => new Promise(resolve => setImmediate(resolve));

function setup(t, options = {}) {
  const document = new VisibilityDocument();
  const context = new FakeContext();
  const intervals = new Map(), timeouts = new Map();
  let next = 0, peak = 0, time = 0, contextCreations = 0;
  const timers = {
    setInterval(call, ms) {
      const id = ++next;
      assert.ok(ms > 0 && Number.isFinite(ms));
      intervals.set(id, {call, ms, next:time + ms});
      peak = Math.max(peak, intervals.size);
      return id;
    },
    clearInterval(id) { intervals.delete(id); },
    setTimeout(call, ms) {
      const id = ++next;
      timeouts.set(id, {call, due:time + ms});
      return id;
    },
    clearTimeout(id) { timeouts.delete(id); },
  };

  const contextFactory = () => { contextCreations++; return context; };
  const player = createMusicPlayer({document, timers, contextFactory, ...options});
  t.after(() => player.destroy());
  async function advance(seconds = 1) {
    await settle();
    const end = time + seconds * 1000;
    while (time < end) {
      const step = Math.min(10, end - time);
      time += step;
      context.advance(step/1000);
      for (const [id, job] of timeouts) {
        if (job.due > time) continue;
        timeouts.delete(id);
        job.call();
      }
      for (const job of intervals.values()) {
        if (job.next > time) continue;
        job.next += job.ms;
        job.call();
      }
    }
    await settle();
  }
  return {player, context, document, intervals, timeouts, peak:() => peak, contextCreations:() => contextCreations, advance};
}

function delayNextTransition(context, name) {
  const native = context[name].bind(context);
  let finish;
  context[name] = () => new Promise(resolve => {
    finish = () => { context[name] = native; resolve(native()); };
  });
  return () => {
    assert.ok(finish, 'expected a pending AudioContext.' + name + '()');
    finish();
  };
}

test('every city and era has a distinct score title and a credit in both languages', () => {
  assert.equal(STAGE_ORDER.length, 42);
  for (const lang of ['en','zh']) {
    const titles = STAGE_ORDER.map(({cityId,era}) => {
      const track = getTrackInfo(cityId, era);
      assert.ok(track.credit[lang]?.trim(), 'missing ' + lang + ' credit for ' + cityId + '/' + era);
      const title = track.title[lang]?.trim();
      assert.ok(title, 'missing ' + lang + ' title for ' + cityId + '/' + era);
      assert.match(title, lang === 'zh' ? /\p{Script=Han}/u : /[A-Za-z]/);
      assert.deepEqual(track, getTrackInfo(cityId, era));
      return title;
    });
    assert.equal(new Set(titles).size, STAGE_ORDER.length);
  }
});

test('unlock, scene changes and repeated play requests share a single scheduler', async t => {
  const {player, context, intervals, peak, contextCreations, advance} = setup(t);
  player.setScene('jinzhou', 0);
  await advance(.2);
  assert.equal(context.started.length, 0);
  assert.equal(intervals.size, 0);

  assert.deepEqual(await Promise.all([player.unlock(),player.unlock()]), [true,true]);
  await advance(1);
  assert.ok(context.started.length > 0, 'first selection must play');
  const count = context.started.length;
  player.setScene('jinzhou', 0);
  player.setPaused(false);
  player.setMuted(false);
  assert.equal(await player.unlock(), true);
  await settle();
  assert.equal(context.started.length, count, 'unchanged scene and state should not retrigger notes');

  player.setScene('hangzhou', 3);
  player.setScene('beijing', 6);
  await advance(1);
  assert.ok(context.started.length > count, 'new selection must play');
  assert.equal(intervals.size, 1);
  assert.equal(peak(), 1);
  assert.equal(contextCreations(), 1);
});

test('mute can be staged before unlocking; zero volume stays silent across unmute', async t => {
  const {player, context, intervals, advance} = setup(t);
  player.setScene('chengdu', 2);
  player.setMuted(true);
  await player.unlock();
  await advance();
  assert.equal(intervals.size, 0);
  assert.equal(context.started.length, 0, 'initial mute should never play a first note');

  player.setVolume(0);
  player.setMuted(false);
  await advance();
  assert.equal(intervals.size, 0);
  assert.equal(context.started.length, 0);

  player.setVolume(.32);
  await advance();
  assert.ok(context.started.length > 0);
  player.setMuted(true);
  player.setMuted(true);
  await advance(.3);
  const count = context.started.length;
  await advance();
  assert.equal(intervals.size, 0);
  assert.equal(context.started.length, count);
  player.setMuted(false);
  await advance();
  assert.ok(context.started.length > count);
});

test('document visibility restores playing music while preserving a manual pause or mute', async t => {
  const {player, context, document, intervals, peak, advance} = setup(t);
  player.setScene('xian', 1);
  await player.unlock();
  await advance();
  document.show(false);
  await advance(.4);
  const before = context.started.length;
  assert.equal(intervals.size, 0);
  await advance();
  assert.equal(context.started.length, before);
  document.show(true);
  await advance();
  assert.ok(context.started.length > before);

  player.setPaused(true);
  player.setPaused(true);
  document.show(false);
  document.show(true);
  await advance();
  assert.equal(intervals.size, 0);
  const paused = context.started.length;
  await advance();
  assert.equal(context.started.length, paused);
  player.setPaused(false);
  await advance();
  assert.ok(context.started.length > paused);

  document.show(false);
  player.setMuted(true);
  document.show(true);
  await advance();
  assert.equal(intervals.size, 0);
  player.setMuted(false);
  await advance();
  assert.equal(intervals.size, 1);
  assert.equal(peak(), 1);
});

test('returning to the tab while its audio suspension is in flight restores playback', async t => {
  const {player, document, context, intervals, peak, advance} = setup(t);
  await player.unlock();
  await advance(.4);
  const finishSuspend = delayNextTransition(context, 'suspend');
  document.show(false);
  await advance(.2);
  document.show(true);
  await settle();
  finishSuspend();
  await settle();
  const count = context.started.length;
  await advance(2);
  assert.equal(context.state, 'running');
  assert.equal(intervals.size, 1);
  assert.ok(context.started.length > count, 'time and score should advance after returning to the tab');
  assert.equal(peak(), 1);
});

test('pausing during a pending resume prevents notes from starting when it resolves', async t => {
  const {player, document, context, intervals, advance} = setup(t);
  await player.unlock();
  await advance(.4);
  document.show(false);
  await advance(.3);
  assert.equal(context.state, 'suspended');
  const finishResume = delayNextTransition(context, 'resume');
  const count = context.started.length;
  document.show(true);
  await settle();
  player.setPaused(true);
  finishResume();
  await advance(.4);
  assert.equal(context.state, 'suspended');
  assert.equal(intervals.size, 0);
  assert.equal(context.started.length, count);
  player.setPaused(false);
  await advance(2);
  assert.equal(context.state, 'running');
  assert.ok(context.started.length > count);
});

test('an interval-only test clock can use native fade timers without an invalid receiver', async t => {
  const context = new FakeContext(), document = new VisibilityDocument();
  let scheduled = 0, canceled = 0;
  t.mock.method(globalThis, 'setTimeout', function () {
    assert.ok(this === undefined || this === globalThis, 'native timer called on a foreign object');
    return ++scheduled;
  });
  t.mock.method(globalThis, 'clearTimeout', function () {
    assert.ok(this === undefined || this === globalThis, 'native timer called on a foreign object');
    canceled++;
  });
  const player = createMusicPlayer({
    document, contextFactory:() => context, timers:{setInterval() { return 1; }, clearInterval() {}},
  });
  t.after(() => player.destroy());
  await player.unlock();
  player.setPaused(true);
  player.setPaused(false);
  assert.ok(scheduled > 0);
  assert.equal(canceled, scheduled, 'resumed playback must cancel the pending fade timer');
});

test('destroy releases live audio, scheduler and visibility subscription and is idempotent', async t => {
  const {player, context, document, intervals, timeouts, advance} = setup(t);
  player.setScene('nanjing', 5);
  assert.equal(await player.unlock(), true);
  await advance(.6);
  assert.ok(context.started.length > 0);
  const live = context.started.filter(source => !source.ended);
  assert.ok(live.length > 0, 'exercise destruction while notes are scheduled');
  const count = context.started.length;

  player.destroy();
  player.destroy();
  await settle();
  assert.equal(intervals.size, 0);
  assert.equal(timeouts.size, 0);
  assert.equal(document.listeners.size, 0);
  assert.equal(context.state, 'closed');
  for (const source of live) {
    assert.ok(source.stopAt <= context.currentTime || source.connections.size === 0,
      'scheduled source survived destruction');
  }
  document.show(false);
  document.show(true);
  await advance();
  assert.equal(context.started.length, count);
});

test('missing audio support leaves the soundtrack controls safe to use', async t => {
  const {player, intervals} = setup(t, {contextFactory() { throw new Error('Web Audio unavailable'); }});
  player.setScene('beijing', 4);
  assert.equal(await player.unlock(), false);
  player.setPaused(true);
  player.setMuted(true);
  player.setVolume(.7);
  player.destroy();
  player.destroy();
  assert.equal(intervals.size, 0);
});
