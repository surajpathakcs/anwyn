# Changelog

What changed in each version, newest first. Anwyn follows [semantic versioning](https://semver.org). Until 1.0, a minor version (0.1 to 0.2) may change or remove something you use. When it does, it's listed first, under **Breaking**, with what to write instead. A patch version (0.1.0 to 0.1.1) never does.

## Unreleased

The first version for general use: 109 components for React 19.

- Every component is its own import, such as `anwyn/button`. The everyday ones share one stylesheet, `anwyn/styles.css`, and the larger and rarer ones bring their own.
- Set a brand once, from its colours to its text size, and every component follows.
- Light and dark, right to left, reduced motion and touch are built in.
- Free to use in anything you make, paid work included. From this version on, the licence no longer allows publishing Anwyn as a component library of your own: see LICENSE.
- Tested in Chromium, Firefox and WebKit.
- Sections and templates made with them can be copied into your project with the shadcn command.
