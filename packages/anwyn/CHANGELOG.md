# Changelog

What changed in each version, newest first. Anwyn follows [semantic versioning](https://semver.org). Until 1.0, a minor version (0.1 to 0.2) may change or remove something you use. When it does, it's listed first, under **Breaking**, with what to write instead. A patch version (0.1.0 to 0.1.1) never does.

## Unreleased

The first version for general use: 109 components for React 19.

- Every component is its own import, `anwyn/button`, with its own stylesheet, `anwyn/button.css`. You ship only what you use.
- Set a brand once, from its colours to its text size, and every component follows.
- Light and dark, right to left, reduced motion and touch are built in.
- Tested in Chromium, Firefox and WebKit.
- Can also be copied into your project with the shadcn command.
