# Anwyn

A tiny UI library of quiet, crafted effects for React. Published to npm as [`anwyn`](https://www.npmjs.com/package/anwyn); docs at [anwyn.surajpathak.com](https://anwyn.surajpathak.com).

## Layout

- `packages/anwyn`: the library. One entry per component (`src/<name>/index.tsx`) with its stylesheet beside it (`src/<name>/<name>.css`).
- `apps/docs`: the docs site. It uses the library's source directly, so edits reload live.

## Develop

```sh
npm install
npm run dev        # the docs site, at localhost:3000
npm run build      # the library, then the docs
npm run typecheck
```

## Add a component

1. Write it in `packages/anwyn/src/<name>/index.tsx`, starting with `"use client"` if it uses state or effects.
2. Put its styles in `packages/anwyn/src/<name>/<name>.css`. Prefix every class and keyframe `anwyn-`.
3. Add it as an entry in `packages/anwyn/tsup.config.ts`, and add `./<name>` and `./<name>.css` to `exports` in `packages/anwyn/package.json`.
4. Alias both in `apps/docs/next.config.ts` and `apps/docs/tsconfig.json`, and give it a docs page.

Every component works with no props, respects reduced motion, renders safely on the server, and is themable with CSS variables.

## Release

Bump the version in `packages/anwyn/package.json`, commit, then push a matching tag (`v0.2.0`). The release workflow stages it on npm; it goes live once you approve it on npmjs.com.

## Building on Windows

The library's devDependencies alias `rollup` to `@rollup/wasm-node`, the WebAssembly build. Windows Application Control blocks rollup's native binary on this machine, and the WebAssembly build has none to block.
