import assert from 'node:assert/strict';
import test from 'node:test';
import {withGuestSaveLock} from '../src/guest-save-lock.js';

const key = 'fixture-guest-hq';

function modelGuestLocks() {
  let held = false;
  return {
    get held() { return held; },
    async request(name, options, callback) {
      if (held) return callback(null);
      held = true;
      try {
        return await callback({name, mode: options.mode});
      } finally {
        held = false;
      }
    },
  };
}

test('guest save requests the workspace lock exclusively without queuing', async () => {
  const saved = {revision: 'fictional'};
  let writes = 0;
  const locks = {
    async request(name, options, callback) {
      assert.equal(name, key + ':save');
      assert.deepEqual(options, {mode: 'exclusive', ifAvailable: true});
      return callback({name, mode: options.mode});
    },
  };
  const result = await withGuestSaveLock(key, () => { writes++; return saved; }, locks);
  assert.equal(result, saved);
  assert.equal(writes, 1);
});

test('guest save does not write when the browser returns a contended lock', async () => {
  const locks = {request: async (_name, _options, callback) => callback(null)};
  const write = () => assert.fail('contended lock must not write');
  await assert.rejects(withGuestSaveLock(key, write, locks), /Another tab is saving this HQ/);
});

test('guest save fails closed when Web Locks is absent or rejects the request', async () => {
  const rejection = Error('access denied');
  const write = () => assert.fail('unavailable lock must not write');
  for (const locks of [null, {}, {request: async () => { throw rejection; }}]) {
    await assert.rejects(withGuestSaveLock(key, write, locks), /cannot safely coordinate guest saves/);
  }
});

test('guest save preserves callback failures and the modeled lock is released', async () => {
  const locks = modelGuestLocks();
  const writeFailure = Error('guest storage full');
  const write = () => { throw writeFailure; };
  await assert.rejects(withGuestSaveLock(key, write, locks), error => error === writeFailure);
  assert.equal(locks.held, false);
  assert.equal(await withGuestSaveLock(key, () => 'saved', locks), 'saved');
});

test('a guest save cannot run its callback while a modeled writer holds the lock', async () => {
  const locks = modelGuestLocks();
  const writes = [];
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  const first = withGuestSaveLock(key, async () => {
    writes.push('first entered');
    await hold;
    writes.push('first exited');
  }, locks);
  try {
    assert.equal(locks.held, true);
    await assert.rejects(withGuestSaveLock(key, () => writes.push('rejected'), locks), /Another tab/);
    assert.deepEqual(writes, ['first entered']);
  } finally {
    release();
    await first;
  }
  await withGuestSaveLock(key, () => writes.push('second entered'), locks);
  assert.deepEqual(writes, ['first entered', 'first exited', 'second entered']);
});

test('write and contention failures leave the browser callback fulfilled', async () => {
  const failed = Error('write rejected');
  for (const lock of [null, {name: key + ':save'}]) {
    const locks = {
      async request(_name, _options, callback) {
        let failure;
        await assert.doesNotReject(async () => { failure = await callback(lock); });
        return failure;
        // Return a second outcome from the same pure failure callback for caller verification.
        return callback(lock);
      },
    };
    await assert.rejects(withGuestSaveLock(key, async () => { throw failed; }, locks),
      error => lock ? error === failed : /Another tab/.test(error.message));
  }
});
