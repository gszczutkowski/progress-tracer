import assert from 'node:assert/strict';
import { test } from 'node:test';
import { applyDelta, checkedFor, initialSnapshot, unmetDependencies, validateSnapshot } from '../src/model.ts';
import type { Delta, Evidence, Item, TrustedUpdate } from '../src/model.ts';
import { assessment, blocker, bug, current, evidence, feature, impl, packet, scenario, seed, stage, verifying } from './fixture.ts';

const passing = () => [evidence('review'), evidence('test')];

test('feature completes after a correction round, with all checks on the new state', () => {
  const s = verifying();
  s.apply([stage('changes_required', 'F', [evidence('review', { result: 'failed' })])]);
  s.apply([stage('in_progress')]);
  assert.throws(() => s.apply([stage('verification')], assessment()), /missing implementation/);
  const newWork = { ...current, worktree: 'c'.repeat(64) };
  const proof = (kind: Evidence['kind']) => evidence(kind, { id: `${kind}-2` }, feature(), newWork);
  s.apply([stage('verification', 'F', [proof('implementation')])], assessment('F', newWork));
  const state = s.apply([stage('done', 'F', [proof('review'), proof('test')])], assessment('F', newWork));
  assert.equal(state.items[0]?.status, 'done');
  assert.equal(state.evidence.length, 5);
  assert.deepEqual(validateSnapshot(JSON.parse(JSON.stringify(state))), state);
  assert.deepEqual(state.history.map(h => h.changes[0]?.to),
    ['in_progress', 'verification', 'changes_required', 'in_progress', 'verification', 'done']);
});

test('invalid transitions and terminal cancellation are rejected', () => {
  const s = scenario();
  assert.throws(() => s.apply([stage('done')]), /not allowed: planned -> done/);
  assert.throws(() => s.apply([stage('verification')]), /not allowed/);
  s.apply([stage('in_progress')]);
  assert.throws(() => s.apply([stage('verification')]), /current work state required/);
  assert.throws(() => s.apply([stage('verification')], assessment()), /missing implementation/);
  const done = verifying();
  done.apply([stage('done', 'F', passing())], assessment());
  assert.throws(() => done.apply([stage('cancelled')], { cancelFeatures: ['F'] }), /not allowed: done -> cancelled/);
});

const negativeProofs: [string, () => Evidence[], RegExp, TrustedUpdate?][] = [
  ['missing review', () => [evidence('test')], /review evidence/],
  ['missing test', () => [evidence('review')], /test evidence/],
  ['failed review', () => [evidence('review', { result: 'failed' }), evidence('test')], /review evidence/],
  ['unexecuted test claiming an executed command', () => [evidence('review'), evidence('test', { result: 'not_run' })],
    /executed command/],
  ['failed test command followed by a different passing command', () => [evidence('review'),
    evidence('test', { id: 'first', result: 'failed', execution: { command: 'node checks', exitCode: 1, excerpt: 'failed' } }),
    evidence('test')], /test evidence/],
  ['successful label with nonzero exit code', () => [evidence('review'),
    evidence('test', { execution: { command: 'npm test', exitCode: 1, excerpt: 'failed' } })], /executed command/],
  ['stale review checked on another worktree', () => [evidence('review', {}, feature(),
    { ...current, worktree: 'd'.repeat(64) }), evidence('test')], /review evidence/],
  ['stale requirements on all checks', passing, /implementation evidence/,
    assessment('F', { ...current, requirements: 'e'.repeat(64) })],
  ['stale worktree on all checks even with same requirements', passing, /implementation evidence/,
    assessment('F', { ...current, worktree: 'f'.repeat(64) })],
  ['reviewer is also the implementer', () => [evidence('review', { origin: impl }), evidence('test')], /not independent/],
  ['distinct actor in the same run is not independent', () => [evidence('review', { origin: { ...impl, actor: 'other' } }),
    evidence('test')], /not independent/],
];

for (const [label, proofs, error, trusted] of negativeProofs) test(`cannot complete: ${label}`, () => {
  const s = verifying();
  assert.throws(() => s.apply([stage('done', 'F', proofs())], trusted ?? assessment()), error);
  assert.equal(s.state.items[0]?.status, 'verification');
  assert.equal(s.state.revision, 2);
});

test('not-run result is not a test pass even without command fields', () => {
  const { execution: _, ...notRun } = evidence('test', { result: 'not_run' });
  const s = verifying();
  assert.throws(() => s.apply([stage('done', 'F', [evidence('review'), notRun])], assessment()), /test evidence/);
});

test('failed implementation and altered criteria cannot enter verification', () => {
  const s = scenario();
  s.apply([stage('in_progress')]);
  assert.throws(() => s.apply([stage('verification', 'F', [evidence('implementation', { result: 'failed' })])],
    assessment()), /implementation evidence/);
  const changed = feature();
  changed.acceptanceCriteria[0]!.text = 'Changed requirement';
  assert.notEqual(checkedFor(changed, current).acceptance, checkedFor(feature(), current).acceptance);
  assert.throws(() => s.apply([stage('verification', 'F', [evidence('implementation', {}, changed)])], assessment()),
    /implementation evidence/);
});

test('only trusted applicable AGENTS rules can waive an explicit check', () => {
  const s = verifying();
  const waiver = { check: 'review' as const, source: { path: 'src/AGENTS.md', version: 'v1', anchor: 'Verification' },
    reason: 'Nested instructions replace review for this case.' };
  const op = stage('done', 'F', [evidence('test')]);
  assert.throws(() => applyDelta(s.state, { ...packet(2, [op]), approved: true }, assessment()), /unknown field/);
  assert.throws(() => applyDelta(s.state, { ...packet(2, [op]), changes: [{ ...op, waivers: [waiver] }] },
    assessment()), /unknown field/);
  assert.throws(() => s.apply([op], { assessments: [{ id: 'F', current,
    waivers: [{ ...waiver, source: { ...waiver.source, path: 'docs/spec.md' } }] }] }), /must cite AGENTS/);
  assert.throws(() => s.apply([stage('done')], { assessments: [{ id: 'F', current, waivers: [waiver] }] }), /test evidence/);
  s.apply([op], { assessments: [{ id: 'F', current, waivers: [waiver] }] });
  assert.deepEqual(validateSnapshot(s.state).history.at(-1)?.changes[0]?.waivers, [waiver]);
});

test('linked unrelated bug does not reopen done; criterion with a specific bug or invalidated required evidence can', () => {
  const s = verifying();
  s.apply([stage('done', 'F', passing())], assessment());
  s.apply([{ op: 'add', item: { ...bug(), featureId: 'F' } }]);
  assert.equal(s.state.items[0]?.status, 'done');
  assert.deepEqual(unmetDependencies(s.state, 'F'), []);
  assert.throws(() => s.apply([stage('changes_required')]), /reopening reason/);
  assert.throws(() => s.apply([{ op: 'update', id: 'F', status: 'changes_required',
    reopen: { kind: 'criterion', criterionId: 'wrong', bugId: 'B', reason: 'Unspecified criterion failed' } }]), /unmet criterion/);
  s.apply([{ op: 'update', id: 'F', status: 'changes_required',
    reopen: { kind: 'criterion', criterionId: 'C1', bugId: 'B', reason: 'The required behavior Y is absent' } }]);
  s.apply([stage('in_progress')]);
  assert.throws(() => s.apply([stage('verification')], assessment()), /missing implementation/);

  const r = verifying();
  r.apply([stage('done', 'F', passing())], assessment());
  const reopen = (evidenceId: string): Delta['changes'][number] => ({ op: 'update', id: 'F', status: 'changes_required',
    reopen: { kind: 'verification', evidenceId, reason: 'The regression assertions did not run' } });
  assert.throws(() => r.apply([reopen('missing')]), /evidence required/);
  r.apply([reopen('test')]);
  assert.equal(r.state.items[0]?.status, 'changes_required');
});

test('stored reopening must cite the proof used at the preceding completion', () => {
  const s = verifying();
  s.apply([stage('done', 'F', passing())], assessment());
  s.apply([{ op: 'update', id: 'F', status: 'changes_required',
    reopen: { kind: 'verification', evidenceId: 'test', reason: 'Assertions did not run' } }]);
  s.apply([stage('in_progress', 'F', [evidence('test', { id: 'later-test' })])]);
  assert.deepEqual(validateSnapshot(s.state), s.state);
  const damaged = structuredClone(s.state);
  const reopen = damaged.history[3]!.changes[0]!.reopen!;
  assert.equal(reopen.kind, 'verification');
  if (reopen.kind === 'verification') reopen.evidenceId = 'later-test';
  assert.throws(() => validateSnapshot(damaged), /evidence required for the completion/);
});

test('stored reopening excludes waived checks and evidence from a previous round', () => {
  const s = verifying();
  s.apply([stage('changes_required', 'F', [evidence('test', { id: 'old-test' })])]);
  s.apply([stage('in_progress')]);
  s.apply([stage('verification', 'F', [evidence('implementation', { id: 'new-impl' }), evidence('review')])], assessment());
  s.apply([stage('done', 'F', [evidence('test')])], { assessments: [{ id: 'F', current,
    waivers: [{ check: 'review', source: { path: 'AGENTS.md', version: 'v1' }, reason: 'Review waived by project rules' }] }] });
  s.apply([{ op: 'update', id: 'F', status: 'changes_required',
    reopen: { kind: 'verification', evidenceId: 'test', reason: 'Assertions did not run' } }]);
  for (const evidenceId of ['old-test', 'review']) {
    const damaged = structuredClone(s.state);
    const reopen = damaged.history.at(-1)!.changes[0]!.reopen!;
    if (reopen.kind === 'verification') reopen.evidenceId = evidenceId;
    assert.throws(() => validateSnapshot(damaged), /evidence required for the completion/);
  }
});

test('bug fix requires verification and current checks, then can reopen on a confirmed recurrence', () => {
  const s = scenario([bug()]);
  const closed = { op: 'update', id: 'B', status: 'closed', resolution: { kind: 'fixed', reason: 'Fixed' } } as const;
  assert.throws(() => s.apply([closed]), /pass through verification/);
  s.apply([stage('in_progress', 'B')]);
  s.apply([stage('verification', 'B', [evidence('implementation', {}, bug())])], assessment('B'));
  s.apply([stage('in_progress', 'B')]);
  assert.throws(() => s.apply([stage('verification', 'B')], assessment('B')), /missing implementation/);
  s.apply([stage('verification', 'B', [evidence('implementation', { id: 'fix-2' }, bug())])], assessment('B'));
  assert.throws(() => s.apply([closed], assessment('B')), /review evidence/);
  s.apply([{ ...closed, evidence: [evidence('review', {}, bug()), evidence('test', {}, bug())] }], assessment('B'));
  assert.throws(() => s.apply([stage('open', 'B')]), /reopening reason/);
  s.apply([{ op: 'update', id: 'B', status: 'open', reopen: { kind: 'recurrence', reason: 'X again returns Y on retest' } }]);
  assert.equal(s.state.items[0]?.status, 'open');
  assert.ok(!('resolution' in s.state.items[0]!));
  assert.deepEqual(validateSnapshot(s.state).history.at(-2)?.changes[0]?.resolution, closed.resolution);
  const damaged = structuredClone(s.state);
  delete damaged.history.at(-2)!.changes[0]!.resolution;
  assert.throws(() => validateSnapshot(damaged), /invalid closure history/);
});

for (const subject of [feature(), bug()]) test(`historical verification needs contemporaneous implementation: ${subject.type}`, () => {
  const s = scenario([subject]);
  s.apply([stage('in_progress', subject.id)]);
  s.apply([stage('verification', subject.id, [evidence('implementation', {}, subject)])], assessment(subject.id));
  const checks = [evidence('review', {}, subject), evidence('test', {}, subject)];
  s.apply([subject.type === 'feature' ? stage('done', subject.id, checks) : {
    op: 'update', id: subject.id, status: 'closed', resolution: { kind: 'fixed', reason: 'Corrected X' }, evidence: checks,
  }], assessment(subject.id));
  const damaged = structuredClone(s.state);
  damaged.evidence[0]!.revision = 3;
  assert.throws(() => validateSnapshot(damaged), /missing implementation/);
  if (subject.type === 'bug') {
    const missingFingerprint = structuredClone(s.state);
    delete missingFingerprint.history[1]!.changes[0]!.acceptance;
    assert.throws(() => validateSnapshot(missingFingerprint), /acceptance fingerprint/);
  }
});

test('criterion reopening can cite a baseline or same-packet bug but not a future bug', () => {
  for (const baseline of [false, true]) {
    const related = { ...bug(), featureId: 'F' };
    const s = scenario(baseline ? [feature(), related] : [feature()]);
    s.apply([stage('in_progress')]);
    s.apply([stage('verification', 'F', [evidence('implementation')])], assessment());
    s.apply([stage('done', 'F', passing())], assessment());
    s.apply([{ op: 'update', id: 'F', status: 'changes_required',
      reopen: { kind: 'criterion', criterionId: 'C1', bugId: 'B', reason: 'Behavior differs from requirement' } },
    ...baseline ? [] : [{ op: 'add' as const, item: related }]]);
    s.apply([{ op: 'add', item: { ...bug('C'), featureId: 'F' } }]);
    assert.deepEqual(validateSnapshot(s.state), s.state);
    const damaged = structuredClone(s.state);
    const reopen = damaged.history[3]!.changes[0]!.reopen!;
    if (reopen.kind === 'criterion') reopen.bugId = 'C';
    assert.throws(() => validateSnapshot(damaged), /bug did not exist/);
  }
});

test('historical fixes retain valid proof after recurrence and description changes', () => {
  const s = scenario([bug()]);
  s.apply([stage('in_progress', 'B')]);
  s.apply([stage('verification', 'B', [evidence('implementation', {}, bug())])], assessment('B'));
  s.apply([{ op: 'update', id: 'B', status: 'closed', resolution: { kind: 'fixed', reason: 'Corrected X' },
    evidence: [evidence('review', {}, bug()), evidence('test', {}, bug())] }], assessment('B'));
  s.apply([{ op: 'update', id: 'B', status: 'open', description: 'Given X2, returns Y instead of Z.',
    reopen: { kind: 'recurrence', reason: 'New reproducer for the same failure' } }]);
  assert.deepEqual(validateSnapshot(s.state), s.state);
  for (const kind of ['implementation', 'review', 'test']) {
    const damaged = structuredClone(s.state);
    const proof = damaged.evidence.find(e => e.kind === kind)!;
    proof.result = 'failed';
    if (proof.execution) proof.execution.exitCode = 1;
    assert.throws(() => validateSnapshot(damaged), /evidence missing, unsuccessful or stale/);
  }
  const damaged = structuredClone(s.state);
  delete damaged.history[2]!.changes[0]!.acceptance;
  assert.throws(() => validateSnapshot(damaged), /acceptance fingerprint/);
  s.apply([stage('in_progress', 'B')]);
  const changed = s.state.items[0]!;
  assert.equal(changed.type, 'bug');
  if (changed.type !== 'bug') assert.fail('expected bug');
  s.apply([stage('verification', 'B', [evidence('implementation', { id: 'impl-2' }, changed)])], assessment('B'));
  s.apply([{ op: 'update', id: 'B', status: 'closed', resolution: { kind: 'fixed', reason: 'Corrected X2' },
    evidence: [evidence('test', { id: 'test-2' }, changed)] }], { assessments: [{ id: 'B', current,
      waivers: [{ check: 'review', source: { path: 'AGENTS.md', version: 'v2' }, reason: 'Review waived by rule' }] }] });
  s.apply([{ op: 'update', id: 'B', status: 'open', reopen: { kind: 'recurrence', reason: 'X2 failed again' } }]);
  assert.deepEqual(validateSnapshot(s.state), s.state);
  const staleRound = structuredClone(s.state);
  const latest = staleRound.evidence.find(e => e.id === 'test-2')!;
  latest.result = 'failed';
  latest.execution!.exitCode = 1;
  assert.throws(() => validateSnapshot(staleRound), /test evidence/);
});

test('historically completed feature cannot be cancelled after reopening', () => {
  const s = verifying();
  s.apply([stage('done', 'F', passing())], assessment());
  s.apply([{ op: 'update', id: 'F', status: 'changes_required',
    reopen: { kind: 'verification', evidenceId: 'test', reason: 'Assertions did not run' } }]);
  assert.throws(() => s.apply([stage('cancelled')], { cancelFeatures: ['F'] }), /historical completion/);
  const damaged = structuredClone(s.state);
  damaged.revision++;
  damaged.items[0]!.status = 'cancelled';
  damaged.history.push({ ...damaged.history[0]!, packetId: 'forged-cancel',
    changes: [{ id: 'F', from: 'changes_required', to: 'cancelled' }] });
  assert.throws(() => validateSnapshot(damaged), /historical completion/);
});

for (const subject of [feature(), bug(), blocker('L')]) test(`read validates dependencies at the latest completion: ${subject.type}`, () => {
  const s = scenario([subject, blocker('K'), blocker('Q')]);
  if (subject.type !== 'blocker') {
    s.apply([stage('in_progress', subject.id)]);
    s.apply([stage('verification', subject.id, [evidence('implementation', {}, subject)])], assessment(subject.id));
    const checks = [evidence('review', {}, subject), evidence('test', {}, subject)];
    s.apply([subject.type === 'feature' ? stage('done', subject.id, checks) : {
      op: 'update', id: subject.id, status: 'closed', resolution: { kind: 'fixed', reason: 'Corrected X' }, evidence: checks,
    }], assessment(subject.id));
  } else {
    s.apply([{ op: 'update', id: subject.id, status: 'closed', resolution: { kind: 'cleared', reason: 'Access granted' } }]);
  }
  const damaged = structuredClone(s.state);
  damaged.items[0]!.dependsOn = ['K'];
  assert.throws(() => validateSnapshot(damaged), /unsatisfied dependencies: K/);
  s.apply([{ op: 'update', id: 'Q', continuationNote: 'Unrelated follow-up' }]);
  const afterUnrelated = structuredClone(s.state);
  afterUnrelated.items[0]!.dependsOn = ['K'];
  assert.throws(() => validateSnapshot(afterUnrelated), /unsatisfied dependencies: K/);
  s.apply([{ op: 'update', id: 'K', continuationNote: 'Still waiting for access' }]);
  const afterPredecessorNote = structuredClone(s.state);
  afterPredecessorNote.items[0]!.dependsOn = ['K'];
  assert.throws(() => validateSnapshot(afterPredecessorNote), /unsatisfied dependencies: K/);
  assert.throws(() => applyDelta(afterPredecessorNote, packet(afterPredecessorNote.revision,
    [{ op: 'update', id: 'Q', continuationNote: 'Another unrelated update' }])), /unsatisfied dependencies: K/);
  s.apply([{ op: 'update', id: subject.id, continuationNote: 'Still accepted' }]);
  const afterOwnNote = structuredClone(s.state);
  afterOwnNote.items[0]!.dependsOn = ['K'];
  assert.throws(() => validateSnapshot(afterOwnNote), /unsatisfied dependencies: K/);
  s.apply([{ op: 'update', id: subject.id, dependsOn: ['K'] }]);
  assert.deepEqual(unmetDependencies(s.state, subject.id), ['K']);
  assert.deepEqual(validateSnapshot(s.state), s.state);
});

test('a later update to a transitive predecessor can legitimately block an old completion', () => {
  const s = scenario([{ ...feature(), dependsOn: ['K'] }, blocker('K'), blocker('L'), blocker('Q')]);
  s.apply([{ op: 'update', id: 'K', status: 'closed', resolution: { kind: 'cleared', reason: 'Access granted' } }]);
  s.apply([stage('in_progress')]);
  s.apply([stage('verification', 'F', [evidence('implementation')])], assessment());
  s.apply([stage('done', 'F', passing())], assessment());
  s.apply([{ op: 'update', id: 'K', dependsOn: ['L'] }]);
  s.apply([{ op: 'update', id: 'L', dependsOn: ['Q'] }]);
  assert.deepEqual(unmetDependencies(s.state, 'F'), ['L', 'Q']);
  assert.deepEqual(validateSnapshot(s.state), s.state);
});

test('a later predecessor update cannot hide unmet sibling or known transitive edges', () => {
  const s = scenario([feature(), blocker('K'), blocker('L')]);
  s.apply([{ op: 'update', id: 'K', status: 'closed', resolution: { kind: 'cleared', reason: 'Access granted' } }]);
  s.apply([stage('in_progress')]);
  s.apply([stage('verification', 'F', [evidence('implementation')])], assessment());
  s.apply([stage('done', 'F', passing())], assessment());
  s.apply([{ op: 'update', id: 'L', continuationNote: 'Still open' }]);
  const transitive = structuredClone(s.state);
  transitive.items[0]!.dependsOn = ['K'];
  transitive.items[1]!.dependsOn = ['L'];
  assert.throws(() => validateSnapshot(transitive), /unsatisfied dependencies: L/);
  s.apply([{ op: 'update', id: 'K', dependsOn: ['L'] }]);
  const sibling = structuredClone(s.state);
  sibling.items[0]!.dependsOn = ['K', 'L'];
  assert.throws(() => validateSnapshot(sibling), /unsatisfied dependencies: L/);
  const valid = structuredClone(s.state);
  valid.items[0]!.dependsOn = ['K'];
  assert.deepEqual(validateSnapshot(valid), valid);
});

test('a prerequisite fixed before completion may legitimately recur afterwards', () => {
  const s = scenario([{ ...feature(), dependsOn: ['B'] }, bug()]);
  s.apply([stage('in_progress', 'B')]);
  s.apply([stage('verification', 'B', [evidence('implementation', { id: 'bug-impl' }, bug())])], assessment('B'));
  s.apply([{ op: 'update', id: 'B', status: 'closed', resolution: { kind: 'fixed', reason: 'Corrected X' },
    evidence: [evidence('review', { id: 'bug-review' }, bug()), evidence('test', { id: 'bug-test' }, bug())] }], assessment('B'));
  s.apply([stage('in_progress')]);
  s.apply([stage('verification', 'F', [evidence('implementation')])], assessment());
  s.apply([stage('done', 'F', passing())], assessment());
  s.apply([{ op: 'update', id: 'B', status: 'open', reopen: { kind: 'recurrence', reason: 'X failed again' } }]);
  assert.deepEqual(unmetDependencies(s.state, 'F'), ['B']);
  assert.deepEqual(validateSnapshot(s.state), s.state);
});

test('a later valid completion cannot conceal an impossible earlier completion', () => {
  const s = scenario([feature(), blocker('K')]);
  s.apply([stage('in_progress')]);
  s.apply([stage('verification', 'F', [evidence('implementation')])], assessment());
  s.apply([stage('done', 'F', passing())], assessment());
  s.apply([{ op: 'update', id: 'F', status: 'changes_required',
    reopen: { kind: 'verification', evidenceId: 'test', reason: 'Assertions did not run' } }]);
  s.apply([{ op: 'update', id: 'K', status: 'closed', resolution: { kind: 'cleared', reason: 'Access granted' } }]);
  s.apply([stage('in_progress')]);
  s.apply([stage('verification', 'F', [evidence('implementation', { id: 'impl-2' })])], assessment());
  s.apply([stage('done', 'F', [evidence('review', { id: 'review-2' }), evidence('test', { id: 'test-2' })])], assessment());
  const damaged = structuredClone(s.state);
  damaged.items[0]!.dependsOn = ['K'];
  assert.throws(() => validateSnapshot(damaged), /unsatisfied dependencies: K/);
});

test('history records actual dependency changes, not notes or reordering', () => {
  const s = scenario([feature(), blocker('K'), blocker('L')]);
  s.apply([{ op: 'update', id: 'F', dependsOn: ['K', 'L'] }]);
  assert.deepEqual(s.state.history.at(-1)!.changes[0]!.dependencies, { before: [], after: ['K', 'L'] });
  s.apply([{ op: 'update', id: 'F', continuationNote: 'Continue later', dependsOn: ['L', 'K'] }]);
  assert.equal(s.state.history.at(-1)!.changes[0]!.dependencies, undefined);
  s.apply([{ op: 'add', item: { ...bug(), dependsOn: ['F'] } }]);
  assert.deepEqual(s.state.history.at(-1)!.changes[0]!.dependencies, { before: [], after: ['F'] });
  s.apply([{ op: 'update', id: 'F', dependsOn: [] }]);
  assert.deepEqual(s.state.history.at(-1)!.changes[0]!.dependencies, { before: ['L', 'K'], after: [] });
  assert.deepEqual(validateSnapshot(s.state), s.state);
  const brokenChain = structuredClone(s.state);
  brokenChain.history.at(-1)!.changes[0]!.dependencies!.before = [];
  assert.throws(() => validateSnapshot(brokenChain), /invalid dependency change history/);
  const brokenSnapshot = structuredClone(s.state);
  brokenSnapshot.items[0]!.dependsOn = ['K'];
  assert.throws(() => validateSnapshot(brokenSnapshot), /dependencies do not match history/);
});

test('removing a historical dependency cycle later does not make its history valid', () => {
  const s = scenario([feature(), blocker('K')]);
  s.apply([{ op: 'update', id: 'F', dependsOn: ['K'] }]);
  s.apply([{ op: 'update', id: 'K', continuationNote: 'First note' }]);
  s.apply([{ op: 'update', id: 'K', continuationNote: 'Second note' }]);
  const damaged = structuredClone(s.state);
  damaged.history[1]!.changes[0]!.dependencies = { before: [], after: ['F'] };
  damaged.history[2]!.changes[0]!.dependencies = { before: ['F'], after: [] };
  assert.throws(() => validateSnapshot(damaged), /historical dependsOn: cycle/);
});

test('same-revision evidence links cannot reorder the final failing test', () => {
  const s = verifying();
  s.apply([{ op: 'update', id: 'F', evidence: [evidence('review'), evidence('test', { id: 'test-pass' }),
    evidence('test', { id: 'test-fail', result: 'failed', execution: { command: 'npm test', exitCode: 1, excerpt: 'failed' } })] }]);
  assert.throws(() => s.apply([stage('done')], assessment()), /test evidence/);
  const damaged = structuredClone(s.state);
  damaged.items[0]!.evidenceIds = ['implementation', 'review', 'test-fail', 'test-pass'];
  assert.throws(() => validateSnapshot(damaged), /evidence out of order/);
  assert.throws(() => applyDelta(damaged, packet(damaged.revision, [stage('done')]), assessment()), /evidence out of order/);
});

test('blockage is separate from stage and prevents completion until cleared', () => {
  const s = scenario([{ ...feature(), dependsOn: ['K'] }, blocker()]);
  s.apply([stage('in_progress')]);
  assert.equal(s.state.items[0]?.status, 'in_progress');
  assert.deepEqual(unmetDependencies(s.state, 'F'), ['K']);
  s.apply([stage('verification', 'F', [evidence('implementation')])], assessment());
  assert.throws(() => s.apply([stage('done', 'F', passing())], assessment()), /unsatisfied dependencies: K/);
  assert.throws(() => s.apply([stage('closed', 'K')]), /resolution required/);
  s.apply([stage('done', 'F', passing()), { op: 'update', id: 'K', status: 'closed',
    resolution: { kind: 'cleared', reason: 'Access granted' } }], assessment());
  assert.equal(s.state.items[0]?.status, 'done');
  assert.deepEqual(unmetDependencies(s.state, 'F'), []);
});

for (const predecessor of ['cancelled', 'duplicate', 'unconfirmed'] as const) test(`dependency ${predecessor} does not count`, () => {
  const s = scenario([{ ...feature(), dependsOn: ['P'] }, predecessor === 'cancelled' ? feature('P') : bug('P'), bug('B')]);
  if (predecessor === 'cancelled') {
    assert.throws(() => s.apply([stage('cancelled', 'P')]), /trusted scope authorization/);
    s.apply([stage('cancelled', 'P')], { cancelFeatures: ['P'] });
  } else {
    s.apply([{ op: 'update', id: 'P', status: 'closed', resolution: predecessor === 'duplicate'
      ? { kind: 'duplicate', reason: 'Same behavior as B', duplicateOf: 'B' }
      : { kind: 'unconfirmed', reason: 'Not reproducible' } }]);
  }
  s.apply([stage('in_progress')]);
  s.apply([stage('verification', 'F', [evidence('implementation')])], assessment());
  assert.deepEqual(unmetDependencies(s.state, 'F'), ['P']);
  assert.throws(() => s.apply([stage('done', 'F', passing())], assessment()), /unsatisfied dependencies: P/);
});

test('invalid graph and missing references are rejected in final delta and stored state', () => {
  const s = scenario([feature(), blocker(), bug()]);
  assert.throws(() => s.apply([{ op: 'update', id: 'F', dependsOn: ['K'] },
    { op: 'update', id: 'K', dependsOn: ['F'] }]), /cycle/);
  assert.throws(() => s.apply([{ op: 'update', id: 'F', dependsOn: ['missing'] }]), /missing ID/);
  assert.throws(() => s.apply([{ op: 'add', item: { ...bug('new'), featureId: 'K' } }]), /must refer to a feature/);
  assert.throws(() => initialSnapshot(seed({ ...feature(), dependsOn: ['F'] })), /cycle/);
  assert.throws(() => initialSnapshot(seed({ ...feature(), sources: [{ path: '../outside.md' }] })), /project-relative/);
  const damaged = structuredClone(s.state);
  damaged.items[0]!.evidenceIds = ['missing'];
  assert.throws(() => validateSnapshot(damaged), /missing ID/);
  assert.throws(() => s.apply([{ op: 'update', id: 'B', status: 'closed',
    resolution: { kind: 'duplicate', duplicateOf: 'B', reason: 'self' } }]), /cycle/);
});

for (const terminal of ['done', 'closed', 'cancelled', 'created'] as const) test(`stored evidence cannot originate in a forbidden ${terminal} update`, () => {
  const subject = terminal === 'closed' || terminal === 'created' ? bug() : feature();
  const s = scenario(terminal === 'created' ? [] : [subject]);
  if (terminal === 'created') {
    s.apply([{ op: 'add', item: bug() }]);
  } else if (terminal === 'cancelled') {
    s.apply([stage('cancelled')], { cancelFeatures: ['F'] });
  } else {
    s.apply([stage('in_progress', subject.id)]);
    s.apply([stage('verification', subject.id, [evidence('implementation', {}, subject)])], assessment(subject.id));
    const checks = [evidence('review', {}, subject), evidence('test', {}, subject)];
    s.apply([terminal === 'done' ? stage('done', subject.id, checks) : {
      op: 'update', id: subject.id, status: 'closed', resolution: { kind: 'fixed', reason: 'Corrected X' }, evidence: checks,
    }], assessment(subject.id));
    s.apply([{ op: 'update', id: subject.id, continuationNote: 'Retain the accepted result' }]);
    assert.throws(() => s.apply([{ op: 'update', id: subject.id,
      evidence: [evidence('test', { id: 'later-test' }, subject)] }]), /terminal item/);
    if (terminal === 'done') {
      const good = structuredClone(s.state);
      assert.doesNotThrow(() => applyDelta(good, packet(good.revision, [{ op: 'update', id: 'F', status: 'changes_required',
        reopen: { kind: 'verification', evidenceId: 'test', reason: 'Assertions did not run' } }])));
    }
  }
  const damaged = structuredClone(s.state);
  if (terminal === 'cancelled') {
    damaged.revision++;
    damaged.history.push({ ...damaged.history[0]!, packetId: 'forged-note', changes: [{ id: subject.id }] });
  }
  damaged.items[0]!.evidenceIds = [...damaged.items[0]!.evidenceIds ?? [], 'later-test'];
  damaged.evidence.push({ ...evidence('test', { id: 'later-test' }, subject), revision: damaged.revision });
  assert.throws(() => validateSnapshot(damaged), terminal === 'cancelled'
    ? /cancelled item cannot be updated/ : /invalid evidence revision/);
});

for (const mutation of ['note', 'dependencies'] as const) test(`cancelled history cannot accept a later ${mutation} update`, () => {
  const s = scenario([{ ...feature('G'), dependsOn: ['F'] }, feature(), blocker('K')]);
  s.apply([{ op: 'update', id: 'F', dependsOn: ['K'] }]);
  s.apply([stage('cancelled')], { cancelFeatures: ['F'] });
  s.apply([{ op: 'update', id: 'K', continuationNote: 'Still waiting' }]);
  assert.deepEqual(unmetDependencies(s.state, 'G'), ['F', 'K']);
  assert.throws(() => s.apply([{ op: 'update', id: 'F', dependsOn: [] }]), /terminal item/);
  const damaged = structuredClone(s.state);
  damaged.history.at(-1)!.changes.push({ id: 'F', ...(mutation === 'dependencies'
    ? { dependencies: { before: ['K'], after: [] } } : {}) });
  if (mutation === 'dependencies') damaged.items[1]!.dependsOn = [];
  assert.throws(() => validateSnapshot(damaged), /cancelled item cannot be updated/);
  assert.throws(() => applyDelta(damaged, packet(damaged.revision,
    [{ op: 'update', id: 'K', continuationNote: 'Follow-up' }])), /cancelled item cannot be updated/);
});

test('duplicate closure can cite baseline and same-packet bugs but not a future bug', () => {
  for (const baseline of [false, true]) {
    const s = scenario(baseline ? [bug('B'), bug('A')] : [bug('B')]);
    s.apply([{ op: 'update', id: 'B', status: 'closed',
      resolution: { kind: 'duplicate', duplicateOf: 'A', reason: 'Same failure as A' } },
    ...baseline ? [] : [{ op: 'add' as const, item: bug('A') }]]);
    s.apply([{ op: 'add', item: bug('C') }]);
    assert.deepEqual(validateSnapshot(s.state), s.state);
    const damaged = structuredClone(s.state);
    const closed = damaged.items[0]!;
    if (closed.type !== 'bug' || closed.resolution?.kind !== 'duplicate') assert.fail('expected duplicate bug');
    closed.resolution.duplicateOf = 'C';
    const historical = damaged.history[0]!.changes[0]!.resolution!;
    if (historical.kind !== 'duplicate') assert.fail('expected duplicate closure');
    historical.duplicateOf = 'C';
    assert.throws(() => validateSnapshot(damaged), /duplicate target did not exist/);
  }
});

test('validate on read rejects inconsistent state, evidence and revision', () => {
  const s = verifying();
  s.apply([stage('done', 'F', passing())], assessment());
  assert.throws(() => validateSnapshot({ ...s.state, revision: 1 }), /match history/);
  assert.throws(() => validateSnapshot({ ...s.state,
    evidence: s.state.evidence.filter(e => e.id !== 'test') }), /missing ID/);
  const damaged = structuredClone(s.state);
  damaged.evidence[2]!.checked.worktree = '0'.repeat(64);
  assert.throws(() => validateSnapshot(damaged), /test evidence/);
  assert.throws(() => validateSnapshot({ ...s.state, statusReport: 'derived' }), /unknown field/);
});
