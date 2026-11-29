# Giffy

Giffy turns a series of still images into an animated GIF, entirely in the browser. Flow: pick images, preview the GIF, share or save it through the Web Share API. Every option (speed, size, colors, order) is always visible and changes the preview instantly: there are no modes.

Stack: Vite, Vitest, TypeScript, React, Tailwind CSS, lucide icons, oxlint. Hosted on GitHub Pages. UI is mobile first.

## Commands

- `npm run check`: everything CI runs (lint, typecheck, knip, test, build). Run it before finishing any change.
- `npm run lint`, `npm run typecheck`, `npm run knip`, `npm test`, `npm run build`: the individual steps.
- `npm run dev`: dev server.

Do not edit the lockfile by hand. Dependencies are kept at their latest versions.

## Architecture

```
src/core/      pure TypeScript. No DOM, no React. Imports nothing from other src dirs.
src/platform/  browser APIs: decoding, canvas, the encoder worker, sharing. Imports core only.
src/ui/        React + Tailwind. Imports core, and platform through encoderClient, decode, share.
src/testing/   fakes for browser APIs and the test setup. Used by tests only.
```

Direction: `ui -> platform -> core`. This is enforced, not a convention:

- `tsconfig.core.json` has no DOM lib, so DOM types in core fail `typecheck`.
- `.oxlintrc.json` restricts imports and globals per layer. The UI reaches the worker only through `platform/encoderClient.ts`.
- `knip --production` fails on exports that only tests use, which keeps the public surface minimal.

How the pieces fit:

- The encoder runs in a Web Worker (`platform/encoder.worker.ts` is thin glue; the logic is `platform/encoder.ts`). The worker owns the decoded `ImageBitmap`s. The UI holds only ids and thumbnails.
- Messages between page and worker are defined once in `platform/workerProtocol.ts`, and are validated at runtime by `parseToWorker` / `parseFromWorker`.
- Only the newest encode request completes. Every `encode`, `add` and `remove` invalidates running jobs; the worker checks between frames. Do not add other cancellation mechanisms.
- `core/gif.ts` consumes frames lazily, so one frame's pixels are live at a time. `MAX_FRAMES` and the decode size cap bound memory.
- Control values arrive as strings from inputs and go through `parseSettings` (never throws; clamps and falls back to defaults).
- Sharing: `shareGif` uses `navigator.share` with a file, falls back to a download only when the browser cannot share files, and lets real share failures throw.

## Design system

- Black and white only. No grays, no border radius, no shadows. Tailwind's theme is reset to enforce this (`src/index.css`); never use `rounded-*` or `shadow-*`.
- Consistent sizing: spacing from the 8px grid (`2`, `4`, `6`), controls `h-12` (48px), borders 2px, icons 24px (48px for the main empty state), one font.
- State is shown by inversion (white on black = active/primary). Disabled = outline only.
- Minimal labels: icons and numbers. Full names exist only as `aria-label`s.
- Mobile first: single column, `max-w-md`, `min-h-dvh`, safe-area padding.

## Testing

- Tests assert observable behavior through public APIs. They may repeat a little production logic for isolation.
- GIF output is verified by decoding it with `omggif`, a different implementation from the encoder (`gifenc`).
- UI and platform tests fake only browser APIs (`createImageBitmap`, `OffscreenCanvas`, `Worker`, `navigator.share`, object URLs) in `src/testing/`. Do not mock our own modules.
- No type assertions (`as`) anywhere, including tests: `typescript/consistent-type-assertions` is set to `never`, with no exceptions. Parse or narrow at the boundary instead.

## Workflow

1. For any non-trivial change, make a plan first.
2. Check the plan against the design principles below, using one sub-agent per principle group. Each looks only for violations of its assigned principles. Groups: (a) abstractions, root causes, indirection; (b) public surface, dependency direction, compatibility; (c) strict upstream types, test independence.
3. Do not start implementation until the user explicitly approves the plan.
4. Finish with `npm run check` green.

# Design principles

Tier 1 (Principles): holds regardless of language, framework and architecture.

This document defines the design direction that every code change follows, in any language. Apply it when making an architectural decision, when planning a change, and when writing or reviewing code.

Technology-specific mechanisms that realize these principles live in Tier 2 guidelines. They do not restate the rules here.

## Solve problems with abstractions

- Do not solve a problem with more code. Design an abstraction, or use or extend an existing one, and encapsulate the complexity within it.
- When adding a feature, design an abstraction general enough to accommodate both the existing and the new use cases.

## Fix root causes

- When fixing a bug, fix the root cause, not just the symptom. When the cause is in a lower-level primitive, fix it there, even if that means more work.
- Ask: "Am I patching a symptom here, or fixing the root cause?"

## Keep tests independent of the implementation

- Tests are independent of the implementation. They may repeat some of the production code for better isolation.

## Do not preserve compatibility without a consumer

- Do not make an argument optional purely to preserve backward compatibility. An optional argument is optional because it is genuinely optional, not because changing call sites is inconvenient.
- Fix: update all call sites. When planning, refactor the codebase first so that the new API is easy to adopt.
- Scope: call sites that are changed and released together with the callee. A surface that an independently deployed consumer may still use cannot change in lockstep, so this section does not apply to it.

## Avoid unnecessary indirection

- Remove abstractions that no longer serve a purpose.
- Example: an extra layer of wrapping, or a factory function with no parameters or meaningful logic.

## Keep the public surface minimal

- Minimize what a module makes available to other modules (its exports or public names).
- Example: a name that is defined in module A but used only in module B.
- Example: re-exporting a function from another module for backward compatibility.
- Fix: relocate code aggressively to reduce the need for cross-module imports and to promote colocation.
- Fix: update all call sites to import directly from the original module.
- Signal: a module with few dependents may not be widely used, and is a candidate for deletion or refactoring. Count the dependents of each module to find such candidates.
- Illustrative: in TypeScript the public surface is a module's `export`s; in Python it is the names without a leading underscore.

## Respect the dependency direction

- When adding a feature, do not introduce imports that violate the intended module dependency graph.
- Illustrative: importing a UI-framework package (e.g. React) into a framework-agnostic core module.
- Fix: before implementing the feature, restructure the codebase so that the dependency graph remains clean, even if that means a broader refactor. When planning, treat a dependency violation as a blocker and refactor first.

## Make upstream types strict

- Make the most upstream types as strict as possible. The types of external input values are often the most upstream.
- Validate external input at the boundary. Do not assert a type for it; parse it into a precisely typed value once, so that downstream code can trust its types.
- Symptoms like the following are a sign to review the upstream types:
  - Type assertions: casts and other overrides of the type checker.
  - Optional fields with correlations: if the presence of one optional field is related to the presence of another, model the alternatives as a tagged (discriminated) union in which each variant's fields are required.
- Illustrative: in Python, `typing.cast` or `Any` applied to parsed JSON is the same symptom as a cast in TypeScript.
