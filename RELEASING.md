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
