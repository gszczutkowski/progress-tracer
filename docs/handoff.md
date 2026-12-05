# Interrupted implementation handoff

This is a handoff, not a second project register or an accepted implementation verdict.

## Repository and scope

- Project: `E:/Repositories/progress-tracker`, branch `master`, no commits yet.
- Product requirements: read all of `docs/design.md`; its original content was preserved, with implementation-start decisions and technical section 17 appended.
- The user approved editorial-only source baseline updates by the main agent with a recorded justification, without separate approval; requirements/scope/criteria changes still require actual user approval tied to a specific proposal.
- Do not install, enable, or load this extension into Pi without separate consent for the exact local source/path. Do not change global skills/settings, commit, stash, reset, or clean.

## Stage status

- Reconnaissance: repository and installed docs inspected. Pi 1.8.0, pi-subagents 0.90.0, Node 24.21.0, npm 11.19.0. Child-detection and integration prototypes have NOT been executed.
- Stage 1 core: **accepted** after round 9, fresh independent review `passed` and executed independent tests `passed` on the same frozen source/tests/config state. See final acceptance below; earlier `not_verified` statements describe prior checkpoints.
- Stages 2 (Markdown/scope), 3 (Pi/subagent integration), 4 (reports/README/measurements): not started.
- No tracker register was initialized for this repository. No extension entry point or Pi package declaration exists yet.

## Files delivered

New: `.gitignore`, `package.json`, `package-lock.json`, `tsconfig.json`, `src/schema.ts`, `src/model.ts`, `src/repository.ts`, `test/fixture.ts`, `test/model.test.ts`, `test/repository.test.ts`.

Changed: existing untracked `docs/design.md`, append-only. Its original 30,045-byte prefix (after the main agent recorded the user decision) has Git blob hash `11923acb51bf3dbb5681458a9f3429670849c87f`, confirmed by worker. All delivered files remain untracked; there is no tracked diff to review, so inspect the actual files. Ignored local `node_modules/` and `.npm-cache/` remain.

## Verification evidence

Main agent reran after both coordinator failures:

- `npm --cache .npm-cache run typecheck`: exit 0.
- `npm --cache .npm-cache test`: exit 0, 36 passed / 0 failed / 0 skipped.
- `git diff --check`: exit 0, but does not check untracked source contents.

Worker also reported executed test coverage: 97.89% lines, 90.00% branches, 96.70% functions; this coverage command was not independently repeated by the main agent.

SHA-256 of tested source and tests:

```text
99b93945bf41323a3e55a718b886ec12fd5035e4bb882fc1fee469ee3e9b8176  src/schema.ts
df42e34a04aa231e7c8c45ebade77c751c4e0ab65641cc6ff133f5aa6b81d42c  src/model.ts
5f25decef71b538fa49bbe1f459523011ac4ddf389d84582ffd991b518bddc45  src/repository.ts
5e923c3b99b5b7328f657884a8ee1104144bed3312a6e05d00efbd58d2e13de3  test/fixture.ts
fd33f6ca56cb706c21428a32ac4e94342ac83ea1d70898a8bd41b355fbb3a15d  test/model.test.ts
3d22037a567cfc1926a77ec16b10820b66e56bf220589d1e01a47f224d794943  test/repository.test.ts
```

No independent reviewer/tester verdict exists. No mock Pi integration tests, live Pi loading, or real subagent execution through the proposed tracker were performed. Actual Pi subagents were used to build the core, which is not evidence that the tracker integration works.

## Blocking delegation failures

1. Coordinator `002b4c5e-171f-4bbe-a478-9b0111434483` failed exit 1: `Execution requires either { agent, task? } for one child or workflow (true, a script path, or a named workflow resource) for orchestration.`
2. Its worker `3e140f5e-c589-4cd4-9250-8eadd78b5449` completed implementation and its own checks.
3. After inspecting state, the main agent explicitly retried the same coordinator once via resume; revived run `791c2cec-def2-44a4-9e2b-15ed008ffc2c` failed exit 1: `Status target: run 3e140f5e-c589-4cd4-9250-8eadd78b5449 ... Async run not found. Provide id or dir.`
4. Retry allowance for this infrastructure failure is exhausted; no replacement coordinator or alternate CLI was launched. No implementation fix rounds or independent reviews/tests were completed.

Worker result was read directly from:
`C:/Users/grzeg/AppData/Local/Temp/pi-subagents-user-grzeg/nested-subagent-runs/002b4c5e-171f-4bbe-a478-9b0111434483/3e140f5e-c589-4cd4-9250-8eadd78b5449/output-0.log`.
Runtime artifacts are temporary; essential facts are captured here.

Effective role mapping checked with `subagent action:models`: coordinator/worker/reviewer `openai-codex/gpt-6.2-sol` high; tester `openai-codex/gpt-6.1-terra` high. The knowledge-base setup note has an outdated reviewer default; live mapping takes precedence. No model was changed.

## Known limitations and side effects

- Core receives trusted worktree/requirements fingerprints and evidence provenance; computing/authenticating those inputs belongs to subsequent integration. Passing core tests alone does not establish evidence authenticity.
- Write interruption was tested with injected failure before rename on Windows, not power loss, all filesystems, or adversarial concurrent directory replacement.
- Worker reported one npm log created outside the repo by an early npm invocation: `%LOCALAPPDATA%/npm-cache/_logs/2026-12-04T21_38_11_405Z-debug-0.log`. It was not deleted; no authorization to clean outside the project was inferred.

## Next step

Stage 1 core is accepted (see final acceptance). Next planned bounded stage is stage 2: Markdown sources and scope, based on the full design and the existing core. Stages 2–4 have not started; this acceptance does not claim integration or product completion. Preserve the accepted core hashes/evidence and do not duplicate its implementation. The core consumed 9/9 explicitly authorized fix rounds; no round 10 was performed or authorized.

## Continuation: operator-approved direct acceptance path

This section supersedes the earlier current-status statements; earlier run results remain historical evidence.

- Main agent read the entire design and verified all six original source/test hashes against the handoff. Status API confirmed resumed coordinator `791c2cec-def2-44a4-9e2b-15ed008ffc2c` is failed and terminal.
- Coordinator instructions contain `subagent({})`, which is not valid for the installed execution API; explicit `action: "guide"` is supported. The nested-run lookup failure's underlying cause has not been established. No global instruction/configuration was changed.
- Operator explicitly selected direct delegation by the main agent: fresh reviewer, then independent tester after passed review, with no replacement coordinator or duplicate worker.
- Fresh reviewer `d639a675-5d58-47e5-a3a1-d1890519ab54` (`openai-codex/gpt-6.2-sol:high`) returned `changes_required`: historical reopening could cite evidence not used at completion; bug recurrence lost the original closure reason; POSIX rename after open could cause a false unsafe-path error.
- Operator then explicitly approved main-agent targeted fixes, regression tests, fresh review and independent testing. Fix rounds used: **1/3**. No worker was launched.
- Changed `src/model.ts`, `src/repository.ts`, `test/model.test.ts`, `test/repository.test.ts`. Read validation reconstructs each feature's completion proof at its historical revision and round, respecting waivers; closure history stores the full resolution instead of just `closeKind`; reads retry up to three opens after a verified regular-file replacement without accepting hardlinks.
- Schema 1 is still pre-acceptance: closure history now requires `resolution` rather than `closeKind`. No existing project register was initialized or migrated; pre-fix serialized closure histories are not compatible with this corrected contract.
- Main-agent checks on the corrected state: `npm --cache .npm-cache run typecheck` exit 0; `npm --cache .npm-cache test` exit 0, **40/40 passed**, no skips. Earlier first attempt was 38/40 because Windows forbids renaming over an open file; regression harness now explicitly simulates the POSIX zero-link handle on Windows, while using real replacement and real hardlink checks. This is not a native POSIX filesystem execution.
- Original non-blocking create-vs-external-writer observation was not changed: external writers outside the lock protocol remain outside the stated cooperation assumptions.
- Stage 1 remains **not_verified**, awaiting fresh review of these fixes and then independent tests; stages 2–4 have not started.

SHA-256 after fix round 1 (superseded by round 2 below):

```text
a82089f33f9f168e9797a16f2c0b58d22ec5a2b0d92bf8ed2b2df5179dbec02c  src/model.ts
94cf35da08d6c08128e7e9e46fd6451a3b328ba8a001f4827a87d1ed8abcbb39  src/repository.ts
99b93945bf41323a3e55a718b886ec12fd5035e4bb882fc1fee469ee3e9b8176  src/schema.ts
5e923c3b99b5b7328f657884a8ee1104144bed3312a6e05d00efbd58d2e13de3  test/fixture.ts
f7ded70a8392e20bdd66b58805fa14f4f5d05d1abbd0c11cf8dc018540ea5d0c  test/model.test.ts
5a2d659b49e1c68acfc1981701a339948c2b91dcc5940c4db2b30e2f55819274  test/repository.test.ts
```

### Fix round 2 — pending fresh review

- Fresh review `a9649eab-0bb4-4575-b8c3-084bdc5e01f7` returned `changes_required`: historical confirmed bug fixes were not revalidated after recurrence; two consecutive atomic replacements still triggered a false unsafe-path error when the open handle differed from the initial lstat.
- Main agent continued targeted corrections within the same approved core scope; fix rounds used: **2/3**. No duplicate implementation, coordinator or worker was launched.
- `src/model.ts` now validates every historical `fixed` using evidence up to the closure revision, the round boundary and recorded waivers. Closure history records the then-current acceptance fingerprint so a later valid bug-description change does not invalidate historical proof. This adds required `acceptance` to pre-acceptance schema-1 history entries for confirmed fixes only; no initialized register exists to migrate.
- `src/repository.ts` retries a zero-link regular handle when the current path is a different single-link regular file, regardless of the initial lstat identity. The existing three-open limit and hardlink rejection remain.
- Regressions cover corrupted historical implementation/review/test outcomes, description changes, repeated recurrence/fix rounds, waived review, missing historical acceptance, and two replacements with both valid and hardlinked targets.
- Main-agent checks: typecheck exit 0; tests **43/43 passed**, exit 0, no skips. POSIX zero-link behavior is still simulated on Windows, not natively executed on POSIX. Stage 1 remains **not_verified** until fresh review and independent testing pass on this state. Stages 2–4 remain unstarted.

SHA-256 after fix round 2 (superseded by round 3 below):

```text
dfaa5eb41589196ea9ec8a7d2956da47fe58a7503f3334a9c59bfb61ecb42f6a  src/model.ts
1a145c909567c3f96dd42293e3969b3455194cd03ddee09b3b8ca2a47a5f9a0b  src/repository.ts
99b93945bf41323a3e55a718b886ec12fd5035e4bb882fc1fee469ee3e9b8176  src/schema.ts
5e923c3b99b5b7328f657884a8ee1104144bed3312a6e05d00efbd58d2e13de3  test/fixture.ts
64c3e5b3fa7d2490db16c8d72f73964e57cbbd9c27a0f7e02fc506b1377589ad  test/model.test.ts
6834af15755c9aaff293bac54982899b2bb4d87267848ba83b5e24ec345de0e1  test/repository.test.ts
```

### Fix round 3 — review changes_required; fix allowance exhausted

- Fresh review `1af82af8-0a58-4b3b-8b32-d01804bac8df` returned `changes_required`: historical verification could lack contemporaneous implementation evidence; historical criterion reopening could cite a bug created in a later revision. It confirmed the round-2 fixes in static analysis.
- Main agent corrected these two cases in `src/model.ts` and `test/model.test.ts`. Fix rounds used: **3/3**. Do not start a fourth fix round or replacement feature to evade the limit; report any further blockers to the operator.
- Each historical transition to `verification` now checks implementation proof limited to that revision and round. Bug verification, like confirmed fix closure, records the then-current acceptance fingerprint to preserve valid history after later description edits. Schema 1 remains pre-acceptance, with no initialized register to migrate.
- Historical criterion reopening rejects a bug whose creation revision is later than the reopening packet; baseline and same-packet bugs remain valid. Regressions cover both item types with delayed implementation evidence, a missing bug-verification fingerprint, and baseline/same-packet/future related bugs.
- Main-agent checks: typecheck exit 0; tests **46/46 passed**, exit 0, no skips. Independent tester has not run. Stage 1 remains **not_verified** pending fresh passed review and then tests on this exact state; stages 2–4 remain unstarted. POSIX behavior is still simulated on Windows, not natively verified.

SHA-256 after round 3 (superseded by round 4 below):

```text
92b1a89a8f3f23ef627d67c5eb41d2891d48f99505b9c3854c544eebe828a804  src/model.ts
1a145c909567c3f96dd42293e3969b3455194cd03ddee09b3b8ca2a47a5f9a0b  src/repository.ts
99b93945bf41323a3e55a718b886ec12fd5035e4bb882fc1fee469ee3e9b8176  src/schema.ts
5e923c3b99b5b7328f657884a8ee1104144bed3312a6e05d00efbd58d2e13de3  test/fixture.ts
1232ce61704716ed6ca1436362ee5afc8d8f32e27fcaca8aecf1b51edc5572af  test/model.test.ts
6834af15755c9aaff293bac54982899b2bb4d87267848ba83b5e24ec345de0e1  test/repository.test.ts
```

### Outcome after round 3 — historical blocker, operator subsequently extended allowance

- Fresh independent reviewer `4c004293-7311-4f7e-accb-7fbf5dd36487` (`openai-codex/gpt-6.2-sol:high`) returned **changes_required**, confirming the intended round-3 fixes but finding two additional stored-history validation blockers.
- High: a fabricated extra passing test linked to a note-only packet after `done` is accepted on read. With the same command/work state it replaces the completion test in current proof, while historical completion proof excludes the new test; neither test can then support reopening. Read validation must reject evidence assigned to revisions where a valid delta could not add it, especially unchanged terminal `done`/`closed` updates. References: `src/model.ts:327–331`, `344–352`, `368–372`, `478`.
- Medium: a historical `duplicate` closure can point to a bug created later. Closing B as duplicate of baseline A in rev1, adding C in rev2, then changing both history and B's `duplicateOf` to C passes read validation. Historical duplicate targets need existence/type validation at the closure revision; baseline and same-packet targets remain allowed. References: `src/model.ts:299–310`, `361–365`.
- These are reviewer static-analysis findings, not executed reproductions. Main agent read the full report and reconfirmed all six final SHA-256 values above; no source/tests/config changed after review.
- **No fourth fix round was started. No tester was launched.** Latest main-agent regression remains 46/46 and typecheck exit 0, not independent test acceptance. Implementation exists but is not accepted; stage 1 is **blocked / not_verified**, fix rounds **3/3**, stages 2–4 unstarted.
- At this point work stopped awaiting operator decision; no extra round was inferred. No commits, stashes, resets, cleanup, installation, extension loading or global configuration changes were performed.

### Fix round 4 — explicitly extended allowance, pending fresh review

- Operator replied `zezwalam na 3 dodatkowe` to the request for further rounds after 3/3. This explicitly extends the allowance to **six total rounds**, not a reset: **4/6 used**, two remaining. The direct main-agent fix -> fresh independent review -> independent tester path remains in force; no replacement coordinator or duplicate worker.
- Main agent verified the six round-3 source/test hashes before changes and added regressions first. The five focused regression cases failed with missing expected exceptions before the fix (the cancelled fixture was subsequently clarified to assign the forged evidence to a post-cancellation update, not the valid cancellation transition).
- `src/model.ts` now records which item updates at each historical revision were allowed to add evidence, excluding issue creation, all already-cancelled updates, and unchanged `done`/`closed` updates. Linked evidence must point to an eligible update; valid reopening and completion transitions remain eligible.
- Historical duplicate closures validate target type and creation revision; baseline and same-packet bug targets remain allowed, later-created targets are rejected.
- Changed only `src/model.ts`, `test/model.test.ts` and this handoff. New regressions cover done/closed/cancelled/creation evidence origins, valid reopening using the original completion test, and baseline/same-packet/future duplicate targets.
- Main-agent checks: `npm --cache .npm-cache run typecheck` exit 0; `npm --cache .npm-cache test` exit 0, **51/51 passed**, no skips. Stage 1 remains **not_verified** until fresh review and then independent tests pass against this state; stages 2–4 unstarted. No native POSIX checks or integration loading performed.

SHA-256 after round 4 (superseded by round 5 below):

```text
a70811f573256a04e31caca6ef53721a8c135a815f8957582d6666c3fbdbc749  src/model.ts
1a145c909567c3f96dd42293e3969b3455194cd03ddee09b3b8ca2a47a5f9a0b  src/repository.ts
99b93945bf41323a3e55a718b886ec12fd5035e4bb882fc1fee469ee3e9b8176  src/schema.ts
5e923c3b99b5b7328f657884a8ee1104144bed3312a6e05d00efbd58d2e13de3  test/fixture.ts
7792730b03d5b6548a3ecd4fd6f85a048d9594f2e48d2abbfee91935e023a71c  test/model.test.ts
6834af15755c9aaff293bac54982899b2bb4d87267848ba83b5e24ec345de0e1  test/repository.test.ts
```

### Fix round 5 — pending fresh review

- Fresh reviewer `d28136e1-8a5c-4478-a84e-7d82a982fd0c` returned `changes_required`, confirming both round-4 fixes but finding two more blockers: cancelling a historically completed feature after reopening; accepting unsatisfied dependencies at a completion in the latest snapshot revision.
- Main agent continued within the explicitly extended allowance: **5/6 used**, one round remains. Changed `src/model.ts`, `test/model.test.ts` and this handoff only; no worker/coordinator or next stage launched.
- History replay records whether a feature ever reached `done` and rejects later cancellation even after reopening. Both delta application and snapshot reads use that same validation.
- Dependency checks for latest-packet `done`, `fixed` and `cleared` transitions now live in shared snapshot validation instead of a separate delta-only loop. Older completions are not checked against the current graph: a later revision may legitimately add a new blocker.
- New regressions cover reopened-feature cancellation through both delta and damaged snapshot, latest completion with an unmet blocker for feature/bug/blocker, and a valid later dependency update for all three types. Focused pre-fix checks exposed missing expected exceptions for feature/bug and cancellation; the blocker fixture initially had a duplicate ID and was corrected before the final suite.
- Main-agent checks: typecheck exit 0; tests **55/55 passed**, exit 0, no skips. Stage 1 remains **not_verified** pending fresh review then independent tester on the same state. Stages 2–4 remain unstarted; native POSIX behavior is still unverified.
- Reviewer also noted a non-blocking read/write discrepancy for evidence-free updates after cancellation. That was not changed in this focused blocker fix; extra evidence after cancellation is already rejected.

SHA-256 after round 5 (superseded by round 6 below):

```text
30dcf91471344ad24935f8170efe4e019c4a3d0b1e7959bc0712b31004aac18b  src/model.ts
1a145c909567c3f96dd42293e3969b3455194cd03ddee09b3b8ca2a47a5f9a0b  src/repository.ts
99b93945bf41323a3e55a718b886ec12fd5035e4bb882fc1fee469ee3e9b8176  src/schema.ts
5e923c3b99b5b7328f657884a8ee1104144bed3312a6e05d00efbd58d2e13de3  test/fixture.ts
f100fc0af52d64c1620063d8070b1863932dde201bf106f0d6372d91f5abb179  test/model.test.ts
6834af15755c9aaff293bac54982899b2bb4d87267848ba83b5e24ec345de0e1  test/repository.test.ts
```

### Fix round 6 — review changes_required; extended allowance exhausted

- Fresh reviewer `be478c02-0b29-49e5-881c-71dfb39c569d` returned `changes_required`, confirming both round-5 fixes but finding two more blockers: same-revision evidence links could reorder the final failing test; an unrelated later packet disabled the dependency check on older completions.
- Main agent addressed both in `src/model.ts` and `test/model.test.ts`. **6/6 rounds used**, none remaining. No round 7, replacement feature, coordinator or worker is authorized by the current allowance.
- Evidence-link order must now agree with the canonical `state.evidence` order as well as nondecreasing revision order. A reversed pair of passed/failed results from the same command/revision is rejected on read and before a later completion delta.
- History replay records last update and last completion revisions. Completion dependency checks also apply to older completions when neither the completed item nor any current direct/transitive predecessor has been updated since completion. Unrelated later packets no longer skip the check. Later related updates still allow legitimate re-blocking; this is conservative validation using the compact history, not reconstruction of a full historical graph.
- Regressions cover swapped evidence IDs in one revision; unrelated later updates for feature/bug/blocker; legal later dependency changes; and legal updates to direct/transitive predecessors. Focused pre-fix run: four expected failures and one passing positive case.
- Main-agent checks: typecheck exit 0; tests **57/57 passed**, exit 0, no skips. Stage 1 remains **not_verified** pending fresh review then independent tester on the same state. Stages 2–4 unstarted. Native POSIX behavior is still unverified; evidence-free cancelled-history discrepancy remains a recorded non-blocking observation.

SHA-256 after round 6 (superseded by round 7 below):

```text
0a3dcdf5e68430fcb377d83d537961d3caeba6e0a939c1016252353d0af63079  src/model.ts
1a145c909567c3f96dd42293e3969b3455194cd03ddee09b3b8ca2a47a5f9a0b  src/repository.ts
99b93945bf41323a3e55a718b886ec12fd5035e4bb882fc1fee469ee3e9b8176  src/schema.ts
5e923c3b99b5b7328f657884a8ee1104144bed3312a6e05d00efbd58d2e13de3  test/fixture.ts
4a15359a5774d7016515a9fac9cba6e2c647dbac5f37b4b591d80716399c18f3  test/model.test.ts
6834af15755c9aaff293bac54982899b2bb4d87267848ba83b5e24ec345de0e1  test/repository.test.ts
```

### Final outcome after round 6 — blocked pending operator decision

- Fresh independent reviewer `896c7739-c1e7-437d-8b2c-d8d2162a921e` (`openai-codex/gpt-6.2-sol:high`) returned **changes_required**, confirming the evidence-order and unrelated-packet fixes but finding one remaining high-severity dependency-history blocker.
- Reproducer from static review: F completes without dependencies at rev3; rev4 adds only a continuation note to K, which has always remained open. Changing only F.dependsOn to ['K'] in the snapshot is accepted because K's later note sets the generic `updated` flag and skips the whole completion dependency check. F was not updated, so this direct edge would have existed at completion while K was open. A subsequent valid delta can persist the invalid snapshot. References: `src/model.ts:348–349`, `393–409`.
- Suggested targeted correction: distinguish generic updates from status/resolution changes; validate known historical dependency edges against predecessor status/resolution if unchanged since completion, and skip only downstream edges whose history cannot be established rather than skipping the entire item. This is a review proposal, not an implemented or tested fix.
- The evidence-free post-cancellation history discrepancy remains non-blocking according to review; it cannot add evidence or restore the item's status.
- Main agent read the full review and reconfirmed all six final SHA-256 values above. No source/tests/config changed after review. Findings are static analysis, not executed reproductions.
- **No seventh fix round or tester was launched.** Stage 1: **blocked / not_verified**. Fix rounds: **6/6**, including the three explicitly authorized additional rounds. Latest main-agent checks remain **57/57 tests**, typecheck exit 0; independent test acceptance is absent. Stages 2–4 remain unstarted; native POSIX behavior is unverified.
- Work stopped here awaiting operator decision; no extra round was inferred. No installation/loading, global settings changes, commits, stashes, resets or cleanup were performed.

### Fix round 7 — second explicit allowance extension; pending fresh review

- Operator replied `zezwalam na kolejne 3` after the round-6 blocker, explicitly extending the allowance to **nine total rounds**. **7/9 used**, two remaining; no counter reset. Direct main-agent fixes -> fresh reviewer -> independent tester remain authorized; no duplicate implementation or stage 2.
- Main agent verified the six round-6 hashes before editing. Changed `src/model.ts`, `test/model.test.ts` and this handoff only.
- Shared `satisfied` predicate defines fulfilled dependency status/resolution. History replay records the fulfilled state at each status transition. For a known historical edge, completion validation checks the predecessor's recorded state at completion even if that predecessor later received notes, changed dependencies or recurred. A later update skips only that node's unknown outgoing edges, not its known incoming edges or siblings.
- Regressions cover predecessor notes for feature/bug/blocker, refusal to persist an invalid snapshot via a valid delta, independent sibling and known transitive edges, legitimate later graph changes, and a prerequisite fixed at completion but recurring afterwards. Focused pre-fix run: four expected failures, one positive pass.
- Main-agent checks: typecheck exit 0; tests **59/59 passed**, exit 0, no skips. Stage 1 remains **not_verified** awaiting fresh review and independent tests. Stages 2–4 unstarted. No native POSIX checks or integration loading; evidence-free cancelled-history discrepancy remains a non-blocking observation.

SHA-256 after round 7 (superseded by round 8 below):

```text
29e61a698508dbbcc63569496dfd0ab34631dafd2bfcba9926078331cfd42b60  src/model.ts
1a145c909567c3f96dd42293e3969b3455194cd03ddee09b3b8ca2a47a5f9a0b  src/repository.ts
99b93945bf41323a3e55a718b886ec12fd5035e4bb882fc1fee469ee3e9b8176  src/schema.ts
5e923c3b99b5b7328f657884a8ee1104144bed3312a6e05d00efbd58d2e13de3  test/fixture.ts
8cdbee2669ccffdeb01eef1917ff3a9b9ab08b0beef9e3833ee4166c2cbba1fa  test/model.test.ts
6834af15755c9aaff293bac54982899b2bb4d87267848ba83b5e24ec345de0e1  test/repository.test.ts
```

### Fix round 8 — pending fresh review

- Fresh reviewer `9d060fdf-e34b-497b-92a8-9ebb63bf8710` returned `changes_required`: notes on the completed item itself still skipped dependency validation; checking only the latest completion let a later valid completion conceal an impossible earlier one. It confirmed the round-7 predecessor-status correction.
- Main agent addressed the missing history information rather than adding another update heuristic. Compact history now records `dependencies: { before, after }` only for actual edge-set changes, including dependencies on new issues. Notes and pure ID reordering do not create an edge-change record. This pre-acceptance schema-1 refinement needs no initialized-register migration; old dependency-edit histories without these deltas are not claimed compatible.
- Dependency timelines reconstruct each historical graph from per-item changes (not full snapshots). Validation checks change-chain continuity, final snapshot agreement, historical reference existence/cycles, and **every** `done`/`fixed`/`cleared` against dependency/status state at its own revision. Removed generic `updated` skipping and last-completion-only tracking; legal later dependency changes and recurrences remain valid.
- Changed `src/model.ts`, `test/model.test.ts` and this handoff only. Regressions distinguish own notes from real dependency changes for feature/bug/blocker, test a second completion hiding the first, assert dependency delta recording/chain/final consistency, and reject a historical cycle later removed. Four focused cases failed as expected before the fix.
- Main-agent checks: typecheck exit 0; tests **62/62 passed**, exit 0, no skips. **8/9 rounds used**, one remaining. Stage 1 remains **not_verified** until fresh review and independent testing pass on the same final state. Stages 2–4 remain unstarted; native POSIX behavior is unverified. The evidence-free cancelled-history observation remains non-blocking and unchanged.

SHA-256 after round 8 (superseded by round 9 below):

```text
43ce3d4d5c494ca4553aec2e470baa9c6f911f8b071141632ae44f3f42df1dc8  src/model.ts
1a145c909567c3f96dd42293e3969b3455194cd03ddee09b3b8ca2a47a5f9a0b  src/repository.ts
99b93945bf41323a3e55a718b886ec12fd5035e4bb882fc1fee469ee3e9b8176  src/schema.ts
5e923c3b99b5b7328f657884a8ee1104144bed3312a6e05d00efbd58d2e13de3  test/fixture.ts
c58de33e5cb102d108943d5e7277cfc7a0e3712a655b704aa0216cf2dc2c552a  test/model.test.ts
6834af15755c9aaff293bac54982899b2bb4d87267848ba83b5e24ec345de0e1  test/repository.test.ts
```

### Fix round 9 — review and independent testing passed; allowance exhausted

- Fresh reviewer `e216f901-f28a-4f63-b87e-8165ec042b9c` returned `changes_required`, confirming the round-8 fixes but finding that dependency mutations after cancellation were accepted on read although forbidden on write. These could remove a transitive unmet predecessor.
- Main agent added the shared history-replay guard before applying any update to an already cancelled item. This fixes both the dependency blocker and the previously recorded evidence-free post-cancellation discrepancy, without restricting a valid transition into cancellation.
- Removed redundant graph-cycle checks at completion-only revisions: graph checks remain at baseline, creation and edge-change revisions; every completion's dependency satisfaction is still checked separately.
- Changed `src/model.ts`, `test/model.test.ts` and this handoff only. Two new focused regressions failed before the fix: forged note-only and dependency-removal updates after cancellation. Both are now rejected on read and before a later legitimate delta; the original transitive unmet list remains intact. Existing forbidden-evidence regression now expects the earlier cancellation guard for that case.
- Main-agent checks: typecheck exit 0; tests **64/64 passed**, exit 0, no skips. **9/9 rounds used**, none remaining. Stage 1 remains **not_verified** until fresh review and independent testing pass on the same state. No round 10, replacement implementation, or stage 2 is authorized; native POSIX behavior is still unverified.

Current SHA-256:

```text
a2dff55c69a9503334ea8bd1ce6c8172210d723732228b0f922e27c54d6f299c  src/model.ts
1a145c909567c3f96dd42293e3969b3455194cd03ddee09b3b8ca2a47a5f9a0b  src/repository.ts
99b93945bf41323a3e55a718b886ec12fd5035e4bb882fc1fee469ee3e9b8176  src/schema.ts
5e923c3b99b5b7328f657884a8ee1104144bed3312a6e05d00efbd58d2e13de3  test/fixture.ts
b0b46167bf108f775b28404f7e66484ca76b88f6054318c4a7d3acff6a4a4ebf  test/model.test.ts
6834af15755c9aaff293bac54982899b2bb4d87267848ba83b5e24ec345de0e1  test/repository.test.ts
```

### Independent review passed — checkpoint before tester

- Fresh independent reviewer `b3c7fcd6-c89d-4256-a9e0-556cf1b2bce8` returned **passed**, with no required fixes, after reviewing the entire stage-1 core and the round-9 correction. Model `openai-codex/gpt-6.2-sol:high`; static review only, no test execution or independent hash calculation.
- It confirmed rejection of every post-cancellation update, preservation of a valid cancellation transition, cycle checks at baseline/creation/edge changes, and dependency checks for every historical completion. Non-blocking performance observation: `Registry.update()` validates input history twice under the lock; no performance failure was measured for MVP scale.
- Main agent reconfirmed all six round-9 source/test hashes above before tester dispatch. Live model mapping still selects tester `openai-codex/gpt-6.1-terra:high`, different from original worker/reviewer `gpt-6.2-sol` and main fixer `gpt-6.1-sol`; no override changed.
- Source/tests/config/design remain frozen. Node `v24.21.0`. Additional frozen SHA-256 values:

```text
6138b0772544d70ba17d480f9788ad50240dbaaa17bf064475c7c995f9261f3a  package.json
52081414e1bc6b074bec21eafdfab71baa37bf0137cd2a75d55e7630b45fd655  package-lock.json
c0a20e758a0eee2be1ae40b8ab82ff1e9c4c173f9513948d8154febebfca73d0  tsconfig.json
478ae322a9534f184bf1cf518c91ec6397cf322c8cdb3a6f946737d71f8a513f  .gitignore
cf661e7745a90c28aad625449ae42f3d38ea69c7cfb3d1af08a6b96310feae67  docs/design.md
```

- At this checkpoint stage 1 remained **not_verified** pending independent executed tests. No stage 2, code changes or further fix round started.

## Final acceptance — stage 1 core accepted

- Fresh independent review **passed**: `b3c7fcd6-c89d-4256-a9e0-556cf1b2bce8`, `openai-codex/gpt-6.2-sol:high`, full stage-1 scope; no required fixes.
- Independent tester **passed**: `40292af0-f4bd-4787-b33f-bdfe67bd2b34`, configured `openai-codex/gpt-6.1-terra:high`, different from the original worker/reviewer and main fixer. Commands executed in this repo on Node `v24.21.0`, npm `11.19.0`:
  - `npm --cache .npm-cache run typecheck`: exit 0.
  - `npm --cache .npm-cache test`: exit 0, **64/64 passed**, zero skipped.
  - `node --experimental-test-coverage --test "test/*.test.ts"`: exit 0, **64/64 passed**; reported aggregate coverage 98.76% lines, 93.36% branches, 98.15% functions (includes the command's full reported scope, not a separate source-only claim).
  - Exploratory inline Node assertions: exit 0, successful retry after a failed result of the same test command, plus transitive cleared blockers.
- Tester covered state transitions, completion guards and review independence, stale fingerprints, trusted waivers, historical evidence/reopening/dependencies, cycles, revision/lock contention, replay and conflicting IDs, no overwrite/data reset, write failure before rename, junctions and hardlinks. No defects requiring correction were found.
- Tester independently compared all 11 frozen source/test/config/design SHA-256 values before and after execution: identical and matching the values above. Main agent read the full report and reconfirmed all 11 hashes after tester completion. No reviewed/tested files mutated; only this handoff was updated after acceptance.
- Test side effects: repo-local test scratch was cleaned by tests; main verified zero `.progress-test-*` remnants. npm may write ignored `.npm-cache/` logs/cache. Tester's final compound inspection command exited 2 solely because `ls` found no scratch matches; this was not a failing test, and main's explicit scratch count completed with exit 0.
- Main-agent acceptance decision: **stage 1 complete / accepted** within the §17 core boundary, implementation delivered, current independent review passed, and independent executed tests passed against the same final state. Fix rounds used: **9/9** under the two explicit operator extensions. No round 10 or replacement implementation was started.
- Remaining limitations: POSIX zero-link behavior is simulated on Windows, not natively verified; no power-loss or arbitrary-filesystem guarantees; core trusts caller-supplied fingerprints/provenance; duplicate input-history validation is an unmeasured non-blocking performance observation. None is claimed resolved by this acceptance.
- Stages 2–4 remain **not started**. No Pi integration/loading/installation or global configuration changes were performed. Stage-1 acceptance is not MVP/product completion.
