# Versioning and GitHub Packages

- Package: `@gszczutkowski/progress-tracker`
- Repository: `https://github.com/gszczutkowski/progress-tracer`
- Registry: `https://npm.pkg.github.com`

This publishes the implemented **core library**, not a loadable Pi extension.
The remaining product stages described in `handoff.md` are not implemented.

## Release policy

Every PR merged into `main` triggers `.github/workflows/release.yml`, including
squash/rebase merges and PRs from forks. Closed unmerged PRs are skipped. The
privileged `pull_request_target` job checks out only the merged commit, never
an unmerged PR head. Direct pushes and pushes of Git tags do not release.

Versions are `0.1.N`, where N is this workflow's GitHub `run_number`. The first
run normally produces `0.1.1`. Numbers can have gaps after skipped/failed runs;
rerunning a run keeps its version. Do not delete/recreate the workflow or reuse
its version range. Before changing the minor/major version, update all `0.1.`
references in the workflow and the baseline in both npm manifests together.

The repository manifests hold the development baseline `0.1.0`. CI updates
both manifests in its workspace, builds JavaScript and declarations, packs the
package, smoke-tests the build, publishes the `.tgz`, then tags the source as
`v0.1.N`. No version-bump commit or bot push to `main` is needed. The tagged
source therefore retains the development baseline; the published manifest has
the actual release version.

There is no global concurrency group: GitHub's pending-run replacement must not
silently drop releases when multiple PRs merge quickly. Each run has a distinct
version. Concurrent publication can move npm's `latest` tag out of numerical
order; install an explicit version when reproducibility matters.

Rerunning a partially successful run skips an already published version and
retries the Git tag push. Published versions are immutable. If a release fails,
fix the cause and rerun that run; a later merge does not retry it automatically.
No package is published when tests, typechecking, packing, or the smoke test fail.

## GitHub setup

1. Push the project and workflow to `gszczutkowski/progress-tracer` and use
   `main` as the target branch. Local remote/branch configuration is not changed
   by this implementation.
2. In repository **Settings → Actions → General**, enable GitHub Actions and
   allow the workflow to request write permissions for contents and packages.
   Organization policies, if any, must also permit these permissions.
3. Ensure repository rules allow the workflow token to create `v*` tags. No
   bypass of main-branch protection is needed because main is not modified.
4. Merge a PR into `main`; inspect **Actions → Release npm package** and confirm
   a versioned package under the repository/account **Packages** and a `v0.1.N`
   Git tag. A GitHub Release page/attachment is not created.
5. If the package already exists, grant this repository Actions write access
   in its package settings. New GitHub Packages are private by default; change
   visibility only if you intend to share the package publicly.

Publication uses the job-scoped `GITHUB_TOKEN`; no npmjs account or `NPM_TOKEN`
secret is needed. The workflow does not publish to npmjs.com.

## Local verification

```sh
npm ci --cache .npm-cache
npm run typecheck
npm test
npm pack --cache .npm-cache
node --input-type=module -e "import { Registry } from './dist/index.js'; if (typeof Registry !== 'function') process.exit(1)"
```

`npm pack` builds `dist/` and produces a scoped-name `.tgz`. The package allowlist
includes only `dist/` plus npm's mandatory metadata (and root README/license if
added), not tests, working registers, caches, or internal docs.

## Installing a released version

Configure your npm user settings for the scope (never commit a real token):

```ini
@gszczutkowski:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NODE_AUTH_TOKEN}
```

Provide a GitHub token with `read:packages` and access to the package, then run:

```sh
npm install @gszczutkowski/progress-tracker@0.1.1
```

Use the version actually listed in GitHub Packages; authentication may also be
required for public packages on this registry. Installation/integration into Pi
is outside this release change.
