import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

test('a second finger during scrolling blocks pinch without blocking later single touches', async () => {
  const window = new EventTarget();
  const document = Object.assign(new EventTarget(), {
    documentElement: { clientWidth: 390 }, querySelectorAll: () => []
  });
  runInNewContext(await readFile(new URL('../form-fields.js', import.meta.url), 'utf8'), {
    window, document, matchMedia: () => ({ matches: true })
  });
  function blocked(type, fingers, cancelable = true) {
    const event = new Event(type, { cancelable });
    Object.assign(event, { touches: Array.from({length: fingers}), targetTouches: [{}] });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  }
  assert.equal(blocked('touchstart', 1), false);
  assert.equal(blocked('touchmove', 1), false);
  assert.equal(blocked('touchstart', 2), true);
  assert.equal(blocked('touchmove', 2), true);
  assert.equal(blocked('touchmove', 2, false), false);
  assert.equal(blocked('gesturestart', 2), true);
  assert.equal(blocked('gesturechange', 2), true);
  assert.equal(blocked('touchmove', 1), false);
  assert.equal(blocked('touchstart', 1), false);
  assert.equal(blocked('wheel', 0), false);
});
