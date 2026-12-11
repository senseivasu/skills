---
name: batch-update-conclusion
description: >-
  ALWAYS use this skill when the user says the code phrase "wrap it up". You can also use it when the user asks to conclude a batch update, finalize a release, or finish a version bump. It handles pre-release checks and builds, web/Android version bumps, changelogs and app documentation, Capacitor sync, Graphify updates, pushing to GitHub with tags, and deploying to Firebase.
---

# Batch Update Conclusion

Follow these steps precisely to conclude a batch update process across the user's projects.

## Step 1: Prompt the User for Tasks
1. First, use the `ask_question` tool with `is_multi_select: true` to ask the user which steps they want to perform for this batch update.
2. Provide the following options:
   - `Pre-Release Checks & Build`
   - `Version Bump`
   - `Changelogs & Documentation`
   - `Capacitor Sync`
   - `Install on Connected External Devices`
   - `Graphify Diagrams Update`
   - `Version Control (Git Commit, Tag, Push)`
   - `Firebase Deployment`
3. Wait for the user's selection and ONLY execute the steps corresponding to their chosen options below.
4. **Parallel Subagent Execution**: To speed up execution, run independent steps concurrently using subagents (e.g., **Version Bump + Changelogs** in one subagent and **Graphify Diagrams Update** in another; similarly, **Install on Connected External Devices** and **Firebase Deployment** can run in parallel once the fresh build and Capacitor sync are complete).

## Step 2: Pre-Release Checks & Build (If Selected)
1. Detect the project's package manager from lockfiles (`pnpm-lock.yaml` -> `pnpm`, `yarn.lock` -> `yarn`, otherwise `npm`).
2. Check `package.json` scripts and run the available verification and build steps:
   - `lint` (if defined)
   - `test` (if defined)
   - `build` (if defined)
3. If any check or build fails, stop and report the failure to the user before proceeding with version bumps, tags, or deployment.

## Step 3: Version Bump (If Selected)
1. Confirm the target version `X.Y.Z` if it has not already been specified.
2. If `package.json` exists in the workspace root, update its `"version"` field to `"X.Y.Z"`.
3. If `android/app/build.gradle` exists in the workspace:
   - Locate `versionCode` and increment its integer value by 1.
   - Locate `versionName` and update it to `"X.Y.Z"`.
4. Ensure all modified files are saved.

## Step 4: Changelogs & Documentation (If Selected)
1. Review the recent uncommitted changes and recent commits to summarize what is included in this release.
2. Update the `CHANGELOG.md` file in the project root following the 'Keep a Changelog' format (add a new version header with Added, Changed, Fixed, etc.).
3. **Ask the user**: "Are there any in-app changelog files or other app documentation files that need to be updated for this release?"
4. Wait for the user's response and update the specified files accordingly.

## Step 5: Capacitor Sync (If Selected)
1. Check if `capacitor.config.json` or `capacitor.config.ts` exists in the workspace. If not, skip this step and note that Capacitor is not configured.
2. Ensure a fresh production web build has been generated (run the `build` script if Step 2 was not selected).
3. Run `npx cap sync android` (`npx.cmd` on Windows PowerShell) and verify it succeeds.

## Step 6: Install on Connected External Devices (If Selected)
1. Check that `android/` exists in the workspace; ensure a fresh web build and `npx cap sync android` have completed first.
2. Check connected ADB devices via `adb devices -l` (filter for online `device` state, ignoring `offline`/`unauthorized`):
   - If **0** online devices are found, report that no ADB devices are connected and skip without failing other steps.
   - If **1** online device is found, target it automatically.
   - If **multiple** online devices are found, call `ask_question` (`is_multi_select: true`) listing each device's model/serial so the user can choose which device(s) to install on.
3. Build the Debug APK from `android/` (`./gradlew assembleDebug` on macOS/Linux, `.\gradlew.bat assembleDebug` on Windows).
4. For each selected device `<serial>`:
   - Install the APK: `adb -s <serial> install -r android/app/build/outputs/apk/debug/app-debug.apk`
   - Read `applicationId` from `android/app/build.gradle` (or `appId` from `capacitor.config.json`) and auto-launch the app:
     `adb -s <serial> shell monkey -p <applicationId> -c android.intent.category.LAUNCHER 1`

## Step 7: Graphify Diagrams Update (If Selected)
1. Check if `graphify-out/` exists in the current workspace. If not, skip this step and note that no Graphify knowledge graph was found.
2. Run `graphify update .` using the configured tool path or Python module to incrementally update the graph knowledge base with recent code changes.
3. If `graphify update .` is missing or fails, use the instructions in the `graphify` skill to perform an AST extraction and cluster update.
4. Ensure the newly updated `graphify-out/` diagrams and files are saved so they can be included in the version control commit.

## Step 8: Version Control (Git) (If Selected)
1. Ensure all modified files (changelogs, documentation, package/Android build files, graphify diagrams) are saved.
2. Run `git status` and review untracked or scratch files so unintended files are not committed.
3. Check that the tag `vX.Y.Z` does not already exist (`git tag -l "vX.Y.Z"`). If it already exists, stop and ask the user how to proceed.
4. Detect the current branch (`git branch --show-current`).
5. Stage the intended changed files (`git add` the relevant files, or `git add .` only after confirming `git status` is clean of unwanted scratch files).
6. Commit the changes using the format `chore: release vX.Y.Z` (replacing `X.Y.Z` with the new version):
   `git commit -m "chore: release vX.Y.Z"`
7. Create a Git tag for the new version:
   `git tag vX.Y.Z`
8. Push the commit and the tag to `origin` on the current branch:
   `git push origin <current-branch>`
   `git push origin vX.Y.Z`

## Step 9: Firebase Deployment (If Selected)
1. If deploying Hosting and a fresh `build` was not already run in Step 2 or Step 5, run the project's `build` script first so stale assets are not deployed.
2. **Ask the user**: "What `firebase deploy` command should be run for this project? (e.g., `firebase deploy --only hosting`, or reply 'skip' to skip Firebase deployment)"
3. If the user provides a command, execute it and ensure it completes successfully.

## Step 10: Finalization
1. Inform the user that the batch update is complete.
2. Provide a quick summary of the tasks that were successfully completed.
