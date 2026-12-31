// All repaired guest writers on this origin use the same lock as their HQ key.
// Browser storage has no atomic compare-and-swap. Fail closed if there is no lock.
export async function withGuestSaveLock(key, write, locks) {
  const unavailable = 'This browser cannot safely coordinate guest saves. Your edits are still here. Open the planner in a browser with Web Locks support.';
  let result;
  try {
    if (locks === undefined) locks = globalThis.navigator?.locks;
    if (typeof locks?.request !== 'function') throw Error(unavailable);
    result = await locks.request(key + ':save', {mode: 'exclusive', ifAvailable: true}, async lock => {
      if (!lock) return {error: Error('Another tab is saving this HQ. Your edits are still here. Review any newer progress, then try again.')};
      // Report write failures after leaving the Web Locks callback. Firefox can
      // report exceptions from that callback even when its caller handles them.
      try {
        return {value: await write()};
      } catch (error) {
        return {error};
      }
    });
  } catch {
    throw Error(unavailable);
  }
  if ('error' in result) throw result.error;
  return result.value;
}
