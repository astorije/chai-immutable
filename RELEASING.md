# Releasing

Publishing a GitHub release runs the
[Publish workflow](.github/workflows/publish.yml), which tests the package and
stages it on npm. The version only goes live once you approve it.

## Steps

1. Bump the version in a pull request, and merge it:

   ```sh
   npm version 3.0.0 --no-git-tag-version
   ```

   This updates `package.json` and `package-lock.json` without committing or
   tagging.

2. [Draft a new release](https://github.com/astorije/chai-immutable/releases/new)
   on GitHub:

   - Create a tag made of `v` and the version, such as `v3.0.0`, targeting
     `main`.
   - Write the release notes. "Generate release notes" gives a starting point.
   - For a version like `3.0.0-rc.1`, tick "Set as a pre-release". The workflow
     publishes it under the `next` dist-tag instead of `latest`.
   - Publish the release.

3. Once the workflow has passed, approve the version with 2FA in the "Staged
   Packages" tab on [npmjs.com](https://www.npmjs.com/), or with
   `npm stage approve <stage-id>`. **Nothing is published until then.**

## If something goes wrong

- **The workflow failed for a temporary reason**, like npm being down: re-run
  the failed jobs.
- **The tag is wrong, or the code needs a fix**: delete the GitHub release and
  its tag, fix the problem on `main`, and publish the release again.
- **The staged version is wrong**: reject it on npmjs.com, or with
  `npm stage reject <stage-id>`, then do the same as above.
- **The version is already live**: it can't be replaced, so release a new one.

## One-time setup on npmjs.com

In the package's settings:

1. Add a trusted publisher for GitHub Actions:

   - Organization or user: `astorije`
   - Repository: `chai-immutable`
   - Workflow filename: `publish.yml`
   - Environment name: `npm`
   - Allowed actions: do **not** allow `npm publish`, only `npm stage publish`.
     Otherwise, a modified workflow could publish without approval.

   Do this right before a release: npm removes a new configuration that hasn't
   been used for a successful publish within 2 days.

2. Under "Publishing access", select "Require two-factor authentication and
   disallow tokens".
