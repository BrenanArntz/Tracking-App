import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
const refreshCode = app.slice(app.indexOf('const updateToast ='), app.indexOf('refreshActivityButton.addEventListener'));
const current = '2026-12-15T18:10:00Z';
const newer = '2026-12-15T19:00:00Z';

function fixture(stamp = newer) {
  const toast = {hidden:true};
  const control = {setAttribute(){}, removeAttribute(){}};
  const document = Object.assign(new EventTarget(), {
    getElementById: id => id === 'home-release-time' ? {dateTime:current} : toast,
    querySelector: () => null
  });
  const state = {
    URL, AbortController, document, navigator:{onLine:true}, currentUser:{}, refreshOwner:null,
    homeVisible:()=>true, homeRefreshNotice:{hidden:true}, homeTab:control, refreshActivityButton:control,
    voiceSession:null, pendingChatWork:0, pendingAchievementReactions:new Set(),
    setTimeout(fn, delay) {
      if (delay === 900) {
        assert.equal(toast.hidden, false);
        assert.equal(state.spinner,'busy');
        state.toasts++;
        state.onToast?.();
        fn();
      }
    },
    clearTimeout(){}, showRefreshIndicator(value){ state.spinner=value; },
    toasts:0, reloads:0, reads:0, checks:0,
    location:{href:'https://example.test/',reload(){state.reloads++;}},
    async fetch(url, options) {
      state.checks++;
      state.cache = options.cache;
      state.path = url.pathname;
      if (stamp === 'failed') throw Error('offline');
      return {ok:true,text:async()=>'<time id="home-release-time" datetime="'+stamp+'">Last update</time>'};
    },
    renderWitnessesToday(){ state.reads++; return true; },
    loadHomeSections(){}, loadTeamDataFromSupabase(){}, weeklyGoals:{refresh(){}},
    refreshHomeEvents(){}, getEffectiveGroupTimezone(){}
  };
  runInNewContext(refreshCode, state);
  return state;
}

test('data still refreshes without a newer release or with a failed probe',async()=>{
  for (const stamp of [current, '2026-12-01T00:00:00Z', 'invalid', 'failed']) {
    const f=fixture(stamp);
    await f.refreshHome();
    assert.equal(f.reads,2);
    assert.equal(f.toasts,0);
    assert.equal(f.reloads,0);
    assert.equal(f.spinner,'done');
  }
});

test('one fresh check, spinner and toast for overlapping refreshes',async()=>{
  const f=fixture();
  await Promise.all([f.refreshHome(),f.refreshHome()]);
  assert.equal(f.checks,1);
  assert.equal(f.path,'/');
  assert.equal(f.cache,'no-store');
  assert.equal(f.toasts,1);
  assert.equal(f.reloads,1);
});

test('an open dialog, pending chat or navigation prevents an automatic reload',async()=>{
  for (const setup of [
    f=>{f.document.querySelector=()=>({});},
    f=>{f.pendingChatWork=1;},
    f=>{f.onToast=()=>{f.homeVisible=()=>false;};},
    f=>{f.onToast=()=>{f.document.hidden=true;};},
    f=>{f.onToast=()=>{f.currentUser={};};},
    f=>{f.onToast=()=>{f.document.dispatchEvent(new Event('input'));};}
  ]) {
    const f=fixture();
    setup(f);
    await f.refreshHome();
    assert.equal(f.reloads,0);
    assert.equal(f.refreshOwner,null);
  }
});

test('offline preserves Home with retry, then the next swipe can update',async()=>{
  const f=fixture();
  f.navigator.onLine=false;
  await f.refreshHome();
  assert.equal(f.checks,0);
  assert.equal(f.homeRefreshNotice.hidden,false);
  f.navigator.onLine=true;
  await f.refreshHome();
  assert.equal(f.reloads,1);
});

function gesture() {
  const handlers = {};
  const style = {
    setProperty(key, value) { this[key] = value; },
    removeProperty(key) { delete this[key]; }
  };
  const state = {
    homeSpinner: { dataset: {}, parentElement: { style } },
    dashboardScreen: { addEventListener(type, fn) { handlers[type] = fn; } },
    homeVisible: () => true, refreshOwner: null, pullStart: null, popTimer: null,
    window: { scrollY: 0 }, document: { querySelector: () => null }, clearTimeout,
    refreshHome() { state.calls++; state.showRefreshIndicator('busy'); },
    calls: 0
  };
  runInNewContext(app.slice(app.indexOf('function showRefreshIndicator'), app.indexOf('const updateToast ='))
    + app.slice(app.indexOf('function cancelHomePull'), app.indexOf('function calendarChatCount')), state);
  return {
    state, offset: () => parseFloat(style['--home-pull'] || 0),
    send(type, y = 0, x = 0, count = 1) {
      handlers[type]({ target: { closest: () => null }, cancelable: true, preventDefault() {},
        touches: Array(count).fill({ clientY: y, clientX: x }) });
    }
  };
}

test('Home tracks the finger with resistance and releases into a single refresh', () => {
  const { state, send, offset } = gesture();
  send('touchstart');
  send('touchmove', 60);
  const first = offset();
  send('touchmove', 120);
  assert.ok(first > 40 && offset() > first && offset() < first * 2);
  send('touchmove', 600);
  assert.ok(offset() < 112);
  assert.equal(state.calls, 0);
  send('touchend');
  assert.equal(state.calls, 1);
  assert.equal(offset(), 0);
  assert.equal(state.homeSpinner.dataset.state, 'busy');
});

test('a short, reversed, horizontal, interrupted or multi-touch pull settles without refreshing', () => {
  for (const action of [['touchmove', 84], ['touchmove', -2], ['touchmove', 100, 150],
    ['touchcancel'], ['touchmove', 110, 0, 2]]) {
    const { state, send, offset } = gesture();
    send('touchstart');
    send('touchmove', 100);
    send(...action);
    send('touchend');
    assert.equal(state.calls, 0);
    assert.equal(offset(), 0);
  }
});
