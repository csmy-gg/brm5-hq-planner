// All repaired guest writers on this origin use the same lock as their HQ key.
// Browser storage has no atomic compare-and-swap. Fail closed if there is no lock.
export async function withGuestSaveLock(key, write, locks = globalThis.navigator?.locks) {
  const unavailable = 'This browser cannot safely coordinate guest saves. Your edits are still here. Open the planner in a browser with Web Locks support.';
  if (typeof locks?.request !== 'function') throw Error(unavailable);
  let invoked = false;
  try {
    return await locks.request(key + ':save', {mode: 'exclusive', ifAvailable: true}, lock => {
      invoked = true;
      if (!lock) throw Error('Another tab is saving this HQ. Your edits are still here. Review any newer progress, then try again.');
      return write();
    });
  } catch (error) {
    if (invoked) throw error;
    throw Error(unavailable);
  }
}
