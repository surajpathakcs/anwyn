# Working on Anwyn

Found a bug, or missing something you need? [Open an issue](https://github.com/surajpathakcs/anwyn/issues). A small example that shows the problem helps most.

Pull requests are welcome, and forking the repository to prepare one is fine. Your change comes under the same [licence](LICENSE) as the rest. That licence doesn't allow a fork to be published as a library of its own.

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
3. Add `./<name>` and `./<name>.css` to `exports` in `packages/anwyn/package.json`. The build and the docs find the folder by themselves.
4. Its styles go into `anwyn/styles.css`. If few sites will need it, add it to `extras` in `packages/anwyn/scripts/pieces.mjs` and `apps/docs/content/styles.ts` instead, so that it brings its own.
5. Give it a docs page, an example in `packages/anwyn/README.md`, and a place in `apps/docs/content/pieces.ts` and `groups.ts`.

Every component works with no props, respects reduced motion, renders safely on the server, and is themable with CSS variables.

## Release

Bump the version in `packages/anwyn/package.json`, commit, then push a matching tag (`v0.2.0`). The release workflow stages it on npm; it goes live once you approve it on npmjs.com.

## Building on Windows

The library's devDependencies alias `rollup` to `@rollup/wasm-node`, the WebAssembly build. Windows Application Control blocks rollup's native binary on this machine, and the WebAssembly build has none to block.
