import { createHash } from 'node:crypto';
import { array, choice, integer, invalid, matching, nullable, object, tagged, text } from './schema.ts';

const id = matching(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/);
const digest = matching(/^[a-f0-9]{64}$/);
const ids = array(id);
function relativePath(value: unknown, at: string): string {
  const path = text(value, at);
  if (/[\\:\x00-\x1f]/u.test(path) || path.split('/').some(part => !part || /[ .]$/u.test(part))) {
    invalid(at, 'expected a project-relative path');
  }
  return path;
}
const origin = object({ actor: id }, { runId: text });
const source = object({ path: relativePath }, { anchor: text });
const versionedSource = object({ path: relativePath, version: text });
const criterion = object({ id, text });
const featureStatus = choice('planned', 'in_progress', 'verification', 'changes_required', 'done', 'cancelled');
const bugStatus = choice('open', 'in_progress', 'verification', 'closed');
const blockerStatus = choice('open', 'closed');
const status = choice('planned', 'in_progress', 'verification', 'changes_required', 'done', 'cancelled', 'open', 'closed');
const check = choice('review', 'test');
const versionedAgents = object({ path: relativePath, version: text }, { anchor: text });
const waiver = object({ check, source: versionedAgents, reason: text });
const workState = object({ worktree: digest, requirements: digest });
const checkedState = object({ worktree: digest, requirements: digest, acceptance: digest });
const evidenceFields = {
  id, kind: choice('implementation', 'review', 'test'), result: choice('passed', 'failed', 'not_run'),
  origin, checked: checkedState, summary: text,
};
const evidenceOptional = { execution: object({ command: text, exitCode: integer, excerpt: text }) };
const evidence = object(evidenceFields, evidenceOptional);
const storedEvidence = object({ ...evidenceFields, revision: integer }, evidenceOptional);
const bugResolutions = {
  fixed: object({ kind: choice('fixed'), reason: text }),
  duplicate: object({ kind: choice('duplicate'), reason: text, duplicateOf: id }),
  unconfirmed: object({ kind: choice('unconfirmed'), reason: text }),
};
const bugResolution = tagged('kind', bugResolutions);
const blockerResolution = object({ kind: choice('cleared'), reason: text });
const resolution = tagged('kind', { ...bugResolutions, cleared: blockerResolution });
const reopening = tagged('kind', {
  criterion: object({ kind: choice('criterion'), criterionId: id, bugId: id, reason: text }),
  verification: object({ kind: choice('verification'), evidenceId: id, reason: text }),
  recurrence: object({ kind: choice('recurrence'), reason: text }),
});
const base = { id, title: text };
const common = { dependsOn: ids, evidenceIds: ids, continuationNote: text };
const feature = object({ ...base, type: choice('feature'), status: featureStatus,
  sources: array(source), acceptanceCriteria: array(criterion) }, common);
const bug = object({ ...base, type: choice('bug'), status: bugStatus, description: text },
  { ...common, featureId: id, resolution: bugResolution });
const blocker = object({ ...base, type: choice('blocker'), status: blockerStatus, description: text },
  { ...common, resolution: blockerResolution });
const item = tagged('type', { feature, bug, blocker });
const historyChange = object({ id }, { from: status, to: status, reopen: reopening, waivers: array(waiver),
  resolution, acceptance: digest, dependencies: object({ before: ids, after: ids }) });
const entry = object({ packetId: id, digest, origin, summary: text, changes: array(historyChange) });
const seedFields = { project: object({ goal: text, scope: text }), sources: array(versionedSource), items: array(item) };
const seedOptional = {
  decisions: array(object({ id, question: text })),
  scopeProposals: array(object({ id, summary: text })),
};
const seed = object(seedFields, seedOptional);
const snapshot = object({ ...seedFields, schemaVersion: choice(1), revision: integer,
  evidence: array(storedEvidence), history: array(entry) }, seedOptional);
const change = tagged('op', {
  add: object({ op: choice('add'), item: tagged('type', { bug, blocker }) }),
  update: object({ op: choice('update'), id }, {
    status, dependsOn: ids, continuationNote: nullable(text), description: text,
    evidence: array(evidence), resolution, reopen: reopening,
  }),
});
const packet = object({ id, expectedRevision: integer, origin, summary: text, changes: array(change) });
const trustedInput = object({}, {
  assessments: array(object({ id, current: workState }, { waivers: array(waiver) })),
  cancelFeatures: ids,
});

export type Item = ReturnType<typeof item>;
export type Evidence = ReturnType<typeof evidence>;
export type WorkState = ReturnType<typeof workState>;
export type Snapshot = ReturnType<typeof snapshot>;
export type Seed = ReturnType<typeof seed>;
export type Delta = ReturnType<typeof packet>;
export type TrustedUpdate = ReturnType<typeof trustedInput>;
export type Receipt = { revision: number; changedIds: string[] };
type StoredEvidence = ReturnType<typeof storedEvidence>;
type HistoryChange = ReturnType<typeof historyChange>;
type Waiver = ReturnType<typeof waiver>;
type Status = ReturnType<typeof status>;

export class RevisionConflict extends Error {}

function index<T>(values: readonly T[], key: (value: T) => string, at: string): Map<string, T> {
  const result = new Map<string, T>();
  for (const value of values) {
    const k = key(value);
    if (result.has(k)) invalid(at, `duplicate ${k}`);
    result.set(k, value);
  }
  return result;
}

function find<T>(items: ReadonlyMap<string, T>, key: string, at: string): T {
  return items.get(key) ?? invalid(at, `missing ID ${key}`);
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (value !== null && typeof value === 'object') {
    return `{${Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)
      .map(([k, v]) => `${JSON.stringify(k)}:${canonical(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function sameIds(a: readonly string[], b: readonly string[]): boolean {
  return canonical([...a].sort()) === canonical([...b].sort());
}

function fingerprint(value: unknown): string {
  return createHash('sha256').update(canonical(value)).digest('hex');
}

function acceptanceFor(item: Extract<Item, { type: 'feature' | 'bug' }>): string {
  return fingerprint(item.type === 'feature'
    ? [item.id, item.sources, item.acceptanceCriteria] : [item.id, item.description]);
}

export function checkedFor(item: Extract<Item, { type: 'feature' | 'bug' }>, work: WorkState) {
  return { ...workState(work, 'current'), acceptance: acceptanceFor(item) };
}

function initial(item: Item): Status {
  return item.type === 'feature' ? 'planned' : 'open';
}

const paths: Record<Item['type'], Partial<Record<Status, readonly Status[]>>> = {
  feature: {
    planned: ['in_progress', 'cancelled'], in_progress: ['verification', 'cancelled'],
    verification: ['done', 'changes_required', 'cancelled'], changes_required: ['in_progress', 'cancelled'],
    done: ['changes_required'],
  },
  bug: { open: ['in_progress', 'closed'], in_progress: ['verification', 'closed'],
    verification: ['in_progress', 'closed'], closed: ['open'] },
  blocker: { open: ['closed'] },
};

function transition(item: Item, from: Status, to: Status, reopen: HistoryChange['reopen']): void {
  if (!paths[item.type][from]?.includes(to)) invalid(item.id, `not allowed: ${from} -> ${to}`);
  if (from === 'done' ? (reopen?.kind !== 'criterion' && reopen?.kind !== 'verification')
    : from === 'closed' ? reopen?.kind !== 'recurrence' : reopen !== undefined) {
    invalid(item.id, 'invalid or missing reopening reason');
  }
}

function validateWaivers(waivers: Waiver[], at: string): void {
  index(waivers, w => w.check, at);
  for (const w of waivers) {
    if (w.source.path.split('/').at(-1) !== 'AGENTS.md') invalid(at, 'waiver must cite AGENTS.md');
  }
}

function validateExecution(e: StoredEvidence): void {
  if (e.execution && (e.result === 'not_run' || (e.result === 'passed' && e.execution.exitCode !== 0))) {
    invalid(e.id, 'inconsistent executed command result');
  }
}

function same(a: Evidence['checked'], b: Evidence['checked']): boolean {
  return a.worktree === b.worktree && a.requirements === b.requirements && a.acceptance === b.acceptance;
}

function completionProof(item: Extract<Item, { type: 'feature' | 'bug' }>, linked: StoredEvidence[],
  boundary: number, complete: boolean, waivers: Waiver[], current?: WorkState,
  historicalAcceptance?: string): StoredEvidence[] {
  const round = linked.filter(e => e.revision > boundary);
  const latest = (kind: Evidence['kind']) => round.findLast(e => e.kind === kind);
  const implementation = latest('implementation');
  if (!implementation) invalid(item.id, 'missing implementation evidence');
  const target = checkedFor(item, current ?? {
    worktree: implementation.checked.worktree, requirements: implementation.checked.requirements,
  });
  if (historicalAcceptance !== undefined) target.acceptance = historicalAcceptance;
  function requirePass(e: StoredEvidence | undefined, kind: Evidence['kind']): StoredEvidence {
    if (!e || e.result !== 'passed' || !same(e.checked, target)) {
      invalid(item.id, `${kind} evidence missing, unsuccessful or stale`);
    }
    return e;
  }
  const proof = [requirePass(implementation, 'implementation')];
  if (complete && !waivers.some(w => w.check === 'review')) {
    const review = requirePass(latest('review'), 'review');
    if (linked.some(e => e.kind === 'implementation' && (e.origin.actor === review.origin.actor ||
      (e.origin.runId !== undefined && e.origin.runId === review.origin.runId)))) {
      invalid(item.id, 'review is not independent of implementation');
    }
    proof.push(review);
  }
  if (complete && !waivers.some(w => w.check === 'test')) {
    requirePass(latest('test'), 'test');
    const tests = new Map<string | undefined, StoredEvidence>();
    for (const e of round) if (e.kind === 'test' && same(e.checked, target)) tests.set(e.execution?.command, e);
    for (const e of tests.values()) proof.push(requirePass(e, 'test'));
  }
  return proof;
}

function acyclic(items: ReadonlyMap<string, Item>, edges: (i: Item) => readonly string[], label: string): void {
  const degree = new Map<string, number>();
  const incoming = new Map<string, string[]>();
  for (const item of items.values()) {
    const links = edges(item);
    index(links, x => x, `${item.id}.${label}`);
    degree.set(item.id, links.length);
    for (const link of links) {
      find(items, link, `${item.id}.${label}`);
      if (!incoming.has(link)) incoming.set(link, []);
      incoming.get(link)!.push(item.id);
    }
  }
  const ready = [...degree].filter(([, count]) => count === 0).map(([id]) => id);
  for (let n = 0; n < ready.length; n++) {
    for (const dependent of incoming.get(ready[n]!) ?? []) {
      const remaining = degree.get(dependent)! - 1;
      degree.set(dependent, remaining);
      if (remaining === 0) ready.push(dependent);
    }
  }
  if (ready.length !== items.size) invalid(label, 'cycle');
}

function satisfied(type: Item['type'], status: Status, resolution?: HistoryChange['resolution']): boolean {
  return type === 'feature' ? status === 'done' : status === 'closed' &&
    (type === 'blocker' || resolution?.kind === 'fixed');
}

function unmet(item: Item, items: ReadonlyMap<string, Item>): string[] {
  const pending = [...item.dependsOn ?? []];
  const seen = new Set<string>();
  const result: string[] = [];
  for (let n = 0; n < pending.length; n++) {
    const id = pending[n]!;
    if (seen.has(id)) continue;
    seen.add(id);
    const preceding = find(items, id, item.id);
    if (!satisfied(preceding.type, preceding.status, preceding.type === 'feature' ? undefined : preceding.resolution)) result.push(id);
    for (const link of preceding.dependsOn ?? []) pending.push(link);
  }
  return result;
}

export function unmetDependencies(state: Snapshot, itemId: string): string[] {
  const items = index(state.items, i => i.id, 'items');
  return unmet(find(items, itemId, 'items'), items);
}

function boundary(change: HistoryChange): boolean {
  return change.to === 'changes_required' || (change.from === 'verification' && change.to === 'in_progress') ||
    (change.from === 'closed' && change.to === 'open');
}

function requireReopen(item: Item, reason: ReturnType<typeof reopening>, items: ReadonlyMap<string, Item>,
  proof: ReadonlySet<string> | undefined): void {
  if (reason.kind === 'criterion') {
    const bug = find(items, reason.bugId, item.id);
    if (item.type !== 'feature' || !item.acceptanceCriteria.some(c => c.id === reason.criterionId) ||
      bug.type !== 'bug' || bug.featureId !== item.id) invalid(item.id, 'reopening needs an unmet criterion and related bug');
  } else if (reason.kind === 'verification' && !proof?.has(reason.evidenceId)) {
    invalid(item.id, 'reopening must identify evidence required for the completion');
  }
}

function inspect(state: Snapshot) {
  if (state.revision !== state.history.length) invalid('revision', 'does not match history');
  const sources = index(state.sources, s => s.path, 'sources');
  index(state.decisions ?? [], d => d.id, 'decisions');
  index(state.scopeProposals ?? [], p => p.id, 'scopeProposals');
  index(state.history, h => h.packetId, 'history');
  const items = index(state.items, i => i.id, 'items');
  const evidence = index(state.evidence, e => e.id, 'evidence');
  const evidenceOrder = new Map(state.evidence.map((e, n) => [e.id, n]));
  for (const e of evidence.values()) validateExecution(e);
  acyclic(items, i => i.dependsOn ?? [], 'dependsOn');
  acyclic(items, i => i.type === 'bug' && i.resolution?.kind === 'duplicate' ? [i.resolution.duplicateOf] : [],
    'duplicateOf');

  const createdAt = new Map(state.history.flatMap((entry, n) => entry.changes
    .filter(c => c.from === undefined && c.to === 'open').map(c => [c.id, n + 1] as const)));
  const firstDependencies = new Map<string, string[]>();
  for (const entry of state.history) for (const c of entry.changes) {
    if (c.dependencies && !firstDependencies.has(c.id)) firstDependencies.set(c.id, c.dependencies.before);
  }
  const dependencyHistory = new Map([...items.values()].map(i => [i.id, [{ revision: 0,
    ids: createdAt.has(i.id) ? [] : firstDependencies.get(i.id) ?? i.dependsOn ?? [] }]]));
  const graphRevisions = new Set([0, ...createdAt.values()]);
  const completions: { id: string; revision: number }[] = [];
  const statusHistory = new Map<string, { revision: number; satisfied: boolean }[]>();
  const histories = new Map<string, { status: Status; boundary: number; waivers: Waiver[];
    resolution?: NonNullable<HistoryChange['resolution']>; proof?: Set<string>; completed?: boolean }>();
  const evidenceByRevision = state.history.map((entry, n) => {
    const changes = index(entry.changes, c => c.id, 'history.changes');
    if (!changes.size) invalid('history', 'empty packet');
    const evidenceAllowed = new Set<string>();
    for (const change of changes.values()) {
      const item = find(items, change.id, 'history.changes');
      const before = histories.get(item.id);
      const current = before ?? { status: initial(item), boundary: 0, waivers: [] };
      if (current.status === 'cancelled') invalid(item.id, 'cancelled item cannot be updated');
      if (change.dependencies) {
        const timeline = dependencyHistory.get(item.id)!;
        if (!sameIds(timeline.at(-1)!.ids, change.dependencies.before) ||
          sameIds(change.dependencies.before, change.dependencies.after)) invalid(item.id, 'invalid dependency change history');
        timeline.push({ revision: n + 1, ids: change.dependencies.after });
        graphRevisions.add(n + 1);
      }
      const creation = change.from === undefined && change.to !== undefined;
      if (!creation && (change.from !== undefined || (current.status !== 'done' && current.status !== 'closed'))) {
        evidenceAllowed.add(item.id);
      }
      if (change.from !== undefined) {
        if (change.from !== current.status || change.to === undefined) invalid(item.id, 'inconsistent transition history');
        transition(item, change.from, change.to, change.reopen);
        if (change.to === 'cancelled' && current.completed) invalid(item.id, 'cannot cancel a historical completion');
        if (change.to === 'done') current.completed = true;
        current.status = change.to;
      } else if (change.to !== undefined && (before || change.to !== initial(item) || item.type === 'feature')) {
        invalid(item.id, 'invalid item creation history');
      }
      if (change.reopen && change.from === undefined) invalid(item.id, 'unexpected reopening reason');
      if (change.to === 'closed') {
        if (!change.resolution || (change.resolution.kind === 'cleared') !== (item.type === 'blocker') ||
          (change.resolution.kind === 'fixed' && change.from !== 'verification')) invalid(item.id, 'invalid closure history');
        if (change.resolution.kind === 'duplicate') {
          const target = find(items, change.resolution.duplicateOf, item.id);
          if (target.type !== 'bug') invalid(item.id, 'duplicateOf must refer to a bug');
          if ((createdAt.get(target.id) ?? 0) > n + 1) invalid(item.id, 'duplicate target did not exist at this revision');
        }
        current.resolution = change.resolution;
      } else if (change.resolution) invalid(item.id, 'unexpected closure history');
      if (change.from === 'closed') {
        if (current.resolution?.kind !== 'fixed') invalid(item.id, 'recurrence requires a prior confirmed fix');
        delete current.resolution;
      }
      if (change.reopen?.kind === 'criterion' && (createdAt.get(change.reopen.bugId) ?? 0) > n + 1) {
        invalid(item.id, 'reopening bug did not exist at this revision');
      }
      if (change.reopen) requireReopen(item, change.reopen, items, current.proof);
      if (boundary(change)) current.boundary = n + 1;
      if (change.waivers) {
        if (!(change.to === 'done' || change.resolution?.kind === 'fixed')) {
          invalid(item.id, 'unexpected completion waivers');
        }
        validateWaivers(change.waivers, item.id);
      }
      if (change.to === 'done' || change.to === 'closed') current.waivers = change.waivers ?? [];
      const fixed = change.resolution?.kind === 'fixed';
      const verifying = change.to === 'verification';
      const needsAcceptance = item.type === 'bug' && (fixed || verifying);
      if (needsAcceptance ? change.acceptance === undefined : change.acceptance !== undefined) {
        invalid(item.id, 'acceptance fingerprint required only for bug verification or confirmed fix');
      }
      if (item.type !== 'blocker' && (verifying || change.to === 'done' || fixed)) {
        const linked = (item.evidenceIds ?? []).map(key => find(evidence, key, item.id))
          .filter(e => e.revision <= n + 1);
        const proof = completionProof(item, linked, current.boundary, !verifying, current.waivers,
          undefined, change.acceptance);
        if (!verifying) current.proof = new Set(proof.map(e => e.id));
      }
      if (change.to !== undefined) {
        if (!statusHistory.has(item.id)) statusHistory.set(item.id, []);
        statusHistory.get(item.id)!.push({ revision: n + 1,
          satisfied: satisfied(item.type, current.status, current.resolution) });
      }
      if (change.to === 'done' || fixed || change.resolution?.kind === 'cleared') {
        completions.push({ id: item.id, revision: n + 1 });
      }
      histories.set(item.id, current);
    }
    return evidenceAllowed;
  });
  const used = new Set<string>();
  const links = new Map<string, StoredEvidence[]>();
  const proofs = new Map<string, Set<string>>();
  for (const item of items.values()) {
    const at = item.id;
    const history = histories.get(at);
    if (item.status !== (history?.status ?? initial(item))) invalid(at, 'status does not match history');
    if (!sameIds(item.dependsOn ?? [], dependencyHistory.get(at)!.at(-1)!.ids)) {
      invalid(at, 'dependencies do not match history');
    }
    const linked = (item.evidenceIds ?? []).map(key => {
      const e = find(evidence, key, `${at}.evidenceIds`);
      if (used.has(key)) invalid(at, `reused evidence ${key}`);
      if (!evidenceByRevision[e.revision - 1]?.has(at)) invalid(key, 'invalid evidence revision');
      used.add(key);
      return e;
    });
    if (linked.some((e, n) => n > 0 && (linked[n - 1]!.revision > e.revision ||
      evidenceOrder.get(linked[n - 1]!.id)! > evidenceOrder.get(e.id)!))) invalid(at, 'evidence out of order');
    links.set(at, linked);
    if (item.type === 'feature') {
      if (!item.sources.length || !item.acceptanceCriteria.length) invalid(at, 'missing sources or acceptance criteria');
      index(item.sources, canonical, `${at}.sources`);
      index(item.acceptanceCriteria, c => c.id, `${at}.acceptanceCriteria`);
      for (const s of item.sources) find(sources, s.path, `${at}.sources`);
    } else {
      if ((item.status === 'closed') !== (item.resolution !== undefined)) invalid(at, 'resolution required only when closed');
      if (canonical(item.resolution) !== canonical(history?.resolution)) invalid(at, 'resolution does not match history');
      if (item.type === 'bug') {
        if (item.featureId && find(items, item.featureId, at).type !== 'feature') invalid(at, 'featureId must refer to a feature');
        if (item.resolution?.kind === 'duplicate' && find(items, item.resolution.duplicateOf, at).type !== 'bug') {
          invalid(at, 'duplicateOf must refer to a bug');
        }
      }
    }
    const complete = item.status === 'done' || (item.type === 'bug' && item.resolution?.kind === 'fixed');
    if (complete || item.status === 'verification') {
      const proof = completionProof(item, linked, history?.boundary ?? 0, complete, history?.waivers ?? []);
      proofs.set(at, new Set(proof.map(e => e.id)));
    }
  }
  if (used.size !== evidence.size) invalid('evidence', 'unlinked evidence');
  const dependenciesAt = (id: string, revision: number) => dependencyHistory.get(id)!.findLast(d => d.revision <= revision)!.ids;
  for (const revision of graphRevisions) {
    const graph = new Map([...items.values()].filter(i => (createdAt.get(i.id) ?? 0) <= revision)
      .map(i => [i.id, { ...i, dependsOn: dependenciesAt(i.id, revision) }]));
    acyclic(graph, i => i.dependsOn ?? [], 'historical dependsOn');
  }
  for (const { id, revision } of completions) {
    const pending = [...dependenciesAt(id, revision)];
    const seen = new Set<string>();
    const blocked: string[] = [];
    for (let n = 0; n < pending.length; n++) {
      const predecessor = pending[n]!;
      if (seen.has(predecessor)) continue;
      seen.add(predecessor);
      if (!statusHistory.get(predecessor)?.findLast(s => s.revision <= revision)?.satisfied) blocked.push(predecessor);
      pending.push(...dependenciesAt(predecessor, revision));
    }
    if (blocked.length) invalid(id, `unsatisfied dependencies: ${blocked.join(', ')}`);
  }
  return { items, histories, links, proofs };
}

export function validateSnapshot(input: unknown): Snapshot {
  const state = snapshot(input, 'state');
  inspect(state);
  return state;
}

export function initialSnapshot(input: unknown): Snapshot {
  return validateSnapshot({ ...seed(input, 'seed'), schemaVersion: 1, revision: 0, evidence: [], history: [] });
}

export function applyDelta(input: unknown, delta: unknown, trusted: TrustedUpdate = {}) {
  const state = snapshot(input, 'state');
  const previous = inspect(state);
  const update = packet(delta, 'delta');
  const hash = fingerprint(update);
  const processed = state.history.findIndex(h => h.packetId === update.id);
  if (processed !== -1) {
    const entry = state.history[processed]!;
    if (entry.digest !== hash) invalid('delta.id', 'packet ID reused with a different payload');
    return { state, receipt: { revision: processed + 1, changedIds: entry.changes.map(c => c.id) }, replay: true };
  }
  if (update.expectedRevision !== state.revision) {
    throw new RevisionConflict(`expected revision ${update.expectedRevision}, found ${state.revision}`);
  }
  const context = trustedInput(trusted, 'trusted');
  const assessments = index(context.assessments ?? [], a => a.id, 'trusted.assessments');
  const cancels = new Set(context.cancelFeatures);
  const operations = index(update.changes, c => c.op === 'add' ? c.item.id : c.id, 'delta.changes');
  if (!operations.size) invalid('delta.changes', 'empty packet');
  const items = new Map(previous.items);
  const history: HistoryChange[] = [];
  const revision = state.revision + 1;
  const gates = new Map<string, { current: WorkState; complete: boolean; waivers: Waiver[] }>();
  for (const [id, op] of operations) {
    if (op.op === 'add') {
      if (items.has(id)) invalid(id, 'item already exists');
      if (op.item.status !== 'open' || op.item.evidenceIds !== undefined) invalid(id, 'new issues start open without evidence');
      items.set(id, op.item);
      history.push({ id, to: 'open', ...(op.item.dependsOn?.length
        ? { dependencies: { before: [], after: op.item.dependsOn } } : {}) });
      continue;
    }
    const before = find(previous.items, id, 'delta.changes');
    const to = op.status ?? before.status;
    const moving = before.status !== to;
    const event: HistoryChange = { id };
    if (moving) {
      transition(before, before.status, to, op.reopen);
      event.from = before.status;
      event.to = to;
      if (op.reopen) event.reopen = op.reopen;
      if (to === 'cancelled' && !cancels.has(id)) invalid(id, 'cancellation requires trusted scope authorization');
    } else if (op.reopen || op.resolution) invalid(id, 'reopening or resolution requires a transition');
    if (before.status === 'cancelled' || (!moving && (before.status === 'done' || before.status === 'closed') &&
      (op.evidence || op.description))) invalid(id, 'terminal item cannot replace its verified work');
    const next = { ...before, status: to } as Item;
    if (op.dependsOn !== undefined) {
      next.dependsOn = op.dependsOn;
      if (!sameIds(before.dependsOn ?? [], op.dependsOn)) {
        event.dependencies = { before: before.dependsOn ?? [], after: op.dependsOn };
      }
    }
    if (op.continuationNote === null) delete next.continuationNote;
    else if (op.continuationNote !== undefined) next.continuationNote = op.continuationNote;
    if (op.description !== undefined) {
      if (next.type === 'feature') invalid(id, 'feature requirements are not editable by a delta');
      next.description = op.description;
    }
    if ((to === 'closed' && moving) !== (op.resolution !== undefined)) invalid(id, 'resolution required only when closing');
    if (op.resolution) event.resolution = op.resolution;
    const fixed = op.resolution?.kind === 'fixed';
    if (next.type !== 'feature') {
      if (next.type === 'bug' && op.resolution && op.resolution.kind !== 'cleared') next.resolution = op.resolution;
      else if (next.type === 'blocker' && op.resolution?.kind === 'cleared') next.resolution = op.resolution;
      else if (op.resolution) invalid(id, 'wrong resolution type');
      if (to !== 'closed') delete next.resolution;
    }
    if (fixed && before.status !== 'verification') invalid(id, 'fixed bug must pass through verification');
    if (next.type === 'bug' && moving && (to === 'verification' || fixed)) event.acceptance = acceptanceFor(next);
    if (before.type === 'bug' && before.status === 'closed' && moving && before.resolution?.kind !== 'fixed') {
      invalid(id, 'recurrence requires a prior confirmed fix');
    }
    if (op.evidence?.length) {
      next.evidenceIds = [...before.evidenceIds ?? [], ...op.evidence.map(e => e.id)];
      state.evidence.push(...op.evidence.map(e => ({ ...e, revision })));
    }
    if (canonical(before) === canonical(next)) invalid(id, 'empty item update');
    if (moving && (to === 'verification' || to === 'done' || fixed)) {
      const complete = to !== 'verification';
      const assessment = find(assessments, id, 'trusted.assessments (current work state required)');
      const waivers = assessment.waivers ?? [];
      if (waivers.length) {
        if (!complete) invalid(id, 'waivers apply only to completion');
        validateWaivers(waivers, id);
        event.waivers = waivers;
      }
      gates.set(id, { current: assessment.current, complete, waivers });
    }
    items.set(id, next);
    history.push(event);
  }
  state.items = [...items.values()];
  state.revision = revision;
  state.history.push({ packetId: update.id, digest: hash, origin: update.origin, summary: update.summary, changes: history });
  for (const c of history) if (c.reopen) requireReopen(find(items, c.id, 'items'), c.reopen, items, previous.proofs.get(c.id));
  const parsed = snapshot(state, 'state');
  const candidate = inspect(parsed);
  for (const [id, gate] of gates) {
    const i = find(candidate.items, id, 'items');
    if (i.type === 'blocker') invalid(id, 'invalid verification stage');
    completionProof(i, find(candidate.links, id, 'evidence'), candidate.histories.get(id)?.boundary ?? 0,
      gate.complete, gate.waivers, gate.current);
  }
  return { state: parsed, receipt: { revision, changedIds: [...operations.keys()] }, replay: false };
}
