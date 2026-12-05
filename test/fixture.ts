import { applyDelta, checkedFor, initialSnapshot } from '../src/model.ts';
import type { Delta, Evidence, Item, Seed, Snapshot, TrustedUpdate, WorkState } from '../src/model.ts';

export const impl = { actor: 'writer', runId: 'run-impl' };
export const current = { worktree: 'a'.repeat(64), requirements: 'b'.repeat(64) };
export const feature = (id = 'F'): Extract<Item, { type: 'feature' }> => ({
  id, type: 'feature', status: 'planned', title: 'Deliver a feature',
  sources: [{ path: 'docs/spec.md', anchor: 'behavior' }],
  acceptanceCriteria: [{ id: 'C1', text: 'Behavior matches the spec' }],
});
export const bug = (id = 'B'): Extract<Item, { type: 'bug' }> => ({
  id, type: 'bug', status: 'open', title: 'Bug', description: 'Given X, returns Y instead of Z.',
});
export const blocker = (id = 'K'): Extract<Item, { type: 'blocker' }> => ({
  id, type: 'blocker', status: 'open', title: 'Missing permission', description: 'Wait for access to be granted.',
});
export const seed = (...items: Item[]): Seed => ({ project: { goal: 'Deliver a feature', scope: 'Behavior' },
  sources: [{ path: 'docs/spec.md', version: 'v1' }], items });
export const packet = (revision: number, changes: Delta['changes'], id = `p-${revision}`): Delta => ({
  id, expectedRevision: revision, origin: { actor: 'lead' }, summary: 'Apply assessed changes', changes,
});
export const stage = (status: Item['status'], id = 'F', evidence?: Evidence[]): Delta['changes'][number] => ({
  op: 'update', id, status, ...(evidence ? { evidence } : {}),
});
export const assessment = (id = 'F', work = current): TrustedUpdate => ({ assessments: [{ id, current: work }] });

export function evidence(kind: Evidence['kind'], extras: Partial<Evidence> = {},
  item: Extract<Item, { type: 'feature' | 'bug' }> = feature(), work: WorkState = current): Evidence {
  return { id: kind, kind, result: 'passed', origin: kind === 'implementation' ? impl : { actor: `actor-${kind}` },
    summary: 'Result', checked: checkedFor(item, work),
    ...(kind === 'test' ? { execution: { command: 'npm test', exitCode: 0, excerpt: '1 passed' } } : {}), ...extras };
}

export function scenario(items: Item[] = [feature()]) {
  let state = initialSnapshot(seed(...items));
  return {
    get state(): Snapshot { return state; },
    apply(changes: Delta['changes'], trusted?: TrustedUpdate) {
      state = applyDelta(state, packet(state.revision, changes), trusted).state;
      return state;
    },
  };
}

export function verifying() {
  const s = scenario();
  s.apply([stage('in_progress')]);
  s.apply([stage('verification', 'F', [evidence('implementation')])], assessment());
  return s;
}
