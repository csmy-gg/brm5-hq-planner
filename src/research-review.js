import {goalIds} from './engine.js';

// Temporary comparison only. Reuse planner goal traversal and never write to a profile.
export function reviewCosts(tasks, state, selected) {
  const paths = new Map();
  for (const id of new Set(selected)) {
    if (!tasks.some(t => t.id === id)) continue;
    for (const need of goalIds({goal: String(id)}, tasks)) {
      paths.set(need, (paths.get(need) || 0) + 1);
    }
  }
  const required = tasks.filter(t => paths.has(t.id));
  const pending = required.filter(t => state.status[t.id]?.state === 'todo');
  const cash = pending.reduce((total,t) => total + t.cost, 0);
  const resources = state.res.map((_,i) => pending.reduce((total,t) => total + t.res[i], 0));
  return {
    required, pending, cash, resources,
    shared: required.filter(t => paths.get(t.id) > 1),
    shortCash: Math.max(0, cash - Math.max(0, state.cash - state.reserve)),
    shortResources: resources.map((value,i) => Math.max(0, value - state.res[i]))
  };
}

export function orderResearch(items, order) {
  const compare = {
    name: (a,b) => a.name.localeCompare(b.name, 'en', {numeric:true}),
    cash: (a,b) => a.cost - b.cost,
    time: (a,b) => a.hours - b.hours,
    power: (a,b) => a.power - b.power
  }[order];
  return compare ? [...items].sort(compare) : items;
}
