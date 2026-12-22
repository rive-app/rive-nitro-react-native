# JSDoc style

How we write doc comments for the React Native runtime's public API. Doc
comments ship in `lib/typescript/` and show up when someone hovers over a name
in their editor, so write for a reader who sees only the name, the signature
and your comment.

It's the same style as the web and React runtimes (`@rive-app/canvas`,
`@rive-app/react-canvas`), so the runtimes read alike.

## What to document

Everything `src/index.tsx` exports: `RiveView` and its props, the methods on
`RiveViewRef`, every hook, and every exported type, class and enum. That
includes each field of a type, and each type a public signature uses even if
`index.tsx` doesn't export it by name, like a hook's result type.

Many public types are declared in the Nitro specs (`src/specs/*.nitro.ts`).
Document them there: the comment is what the reader sees, whatever native code
Nitrogen generates from the spec.

Non-exported helpers don't need doc comments. If one is tricky, a `//` comment
is enough. But a public field never gets a `//` comment: it doesn't reach the
hover or the `.d.ts`.

Doc comments say what the API does. TODOs and notes about known bugs go in a
`//` comment next to the code, never in the doc comment.

## The format

```ts
/**
 * One sentence on what this is or does.
 *
 * Any more detail: when to use it, what to watch out for.
 *
 * @param name - What it means, not what type it is.
 * @returns What comes back, when the type alone doesn't say.
 */
```

1. **Start with a summary.** One sentence, capitalized, ending in a period. Say
   what it is or does, not how it does it.
2. **Use one line when one line is enough:** `/** The name of the artboard. */`
3. **Leave a blank line** between the text and the tags.
4. **Never write `{Type}`.** TypeScript already knows the type, and a copy in
   the comment goes stale. Write `@param name`, not `@param {string} name`.
5. **`@param`: all or none.** If one parameter needs a note, list them all,
   even if some notes are short. Put ` - ` between the name and the note.
   Document an options object's fields on its type, not as `params.name`.
6. **`@returns` only when it adds something:** when it's `undefined` and why,
   or the shape of an object.
7. **Wrap at 80 columns.** Indent continuation lines of a tag by two spaces.
   A line holding only a URL can go past 80: link the exact section, and keep
   the indent and closing period.
8. **Put code in backticks:** names, values, file types. `fit`, `"Idle"`,
   `.riv`.

### Wording

- **Hooks and functions** start with a verb: "Loads a Rive file and ...".
- **Props and fields** are a noun phrase: "The name of the artboard to show."
- **Booleans** start with "Whether": "Whether to start playing when the view
  loads." Options can start with "When true, ...".
- **Say where it works.** If something applies only on iOS or Android, or only
  on the new (default) runtimes and not the legacy backends, say so in its own
  sentence: "iOS only. Android ignores it." Check the native code, not only the
  existing comment.
- **Say when it applies.** If a prop is read once and later changes are
  ignored, say so, and say what does react to changes.
- **Say what's `undefined` or `null` and when.** Hooks return nothing useful
  until the file or instance has loaded. Say what the reader should wait for.
- Use the names from the Rive editor and the
  [docs](https://rive.app/docs): artboard, state machine, view model, view
  model instance, data binding, Listeners, Rive Events.

## Tags

In this order, each starting on its own line:

| Tag | When |
| --- | --- |
| `@param` | See the format rules above. |
| `@returns` | See the format rules above. |
| `@throws` | When a function throws, or a promise rejects, for a reason the caller should handle. |
| `@defaultValue` | On props and option fields that have a default: `@defaultValue true`. Don't write "True by default." in the text. |
| `@example` | On the main entry points only (see below). |
| `@see` | A related API or a docs page, when it's not linked in the text. |
| `@experimental` | On its own, with no text after it. The description says what may change. |
| `@deprecated` | See below. |
| `@internal` | On things that are exported only for the runtime's own use. |

Don't use tags TypeScript makes redundant: `@type`, `@typedef`, `@property`,
`@function`, `@async`, `@private`. Don't use tags TSDoc doesn't know, like
`@note`: write the note in the text. Document each field where it's declared
instead of listing them with `@property`.

### Links

- Link other API with `{@link}`: `{@link useRive}`, `{@link RiveFile}`.
- A link only resolves if the name is in scope in that file: `index.tsx`
  exporting it isn't enough. Import it there
  (`import type { RiveFile } from './RiveFile.nitro'`), or the docs generator
  can't resolve the link. ESLint counts `{@link}` as a use, so an import that
  only docs use needs no lint exception.
- A link can't reach a member of a union type. Link the type and name the
  member in backticks.
- Don't add imports to a Nitro spec (`*.nitro.ts`) only for links: Nitrogen
  reads those files. Name the API in backticks there instead.
- Parameters can't be linked. Put them in backticks.
- Link docs pages with the full URL: `{@link https://rive.app/docs/...}`.

### Deprecations

Say what is deprecated, what to use instead, and where to read more:

```ts
/**
 * Gets a state machine input.
 *
 * @deprecated State machine inputs are deprecated and will be removed in a
 *   future major version. Use data binding instead. See
 *   {@link https://rive.app/docs/editor/data-binding/migration-guide#state-machine-inputs}.
 */
```

The same deprecation reads the same everywhere it appears, and the same as in
the web and React runtimes, so copy the wording from an existing comment.

Tag deprecated types too, not just methods. `@typescript-eslint/no-deprecated`
then flags the library's own uses of them: disable it on those lines, with a
reason, rather than leaving the tag off.

## Examples

Add `@example` to the main entry points only: `RiveView`, `useRive`,
`useRiveFile` and `useViewModelInstance`. Elsewhere, the summary and the
signature should be enough.

## Before and after

```ts
// Before
/**
 * Hook for interacting with number ViewModel instance properties.
 *
 * @param path - The path to the number property
 * @param viewModelInstance - The ViewModelInstance containing the number property to operate on
 * @returns An object with the number value, a setter function, and an error if the property is not found
 */

// After
/**
 * Reads and sets a number property of a view model instance, re-rendering
 * when its value changes.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"speed"` or `"car/speed"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The value, a setter, and an error if the property isn't found.
 */
```
