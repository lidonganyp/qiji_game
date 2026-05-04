# Client Baseline

Target: Cocos Creator 3.8.7 + oops-game-kit + WeChat mini game.

This directory now contains the official `oops-game-kit` Cocos project template
for Creator 3.8.7, plus the M0 Node-testable adapter code under `src/`.

M0 client checks:

- Keep Cocos Creator locked to 3.8.7.
- Open this directory as a Cocos project.
- Create a blank boot scene and main package.
- Verify WeChat DevTools build and real-device preview.
- Record package size and tool versions in `VERSION-LOCK.md`.

Current local adapters:

- `src/dev-api/localForgeAdapter.ts` is a Node-testable fake adapter for M0.
- `src/api/` is reserved for production-safe client adapters and must not import
  server cloud function fakes.
- `src/store/forgePrototypeVm.ts` is the Cocos-ready state layer for the M0
  forge prototype.
- Cocos scene code should call the ViewModel and display returned state. Do not
  implement reward randomization or asset writes in Cocos components.
