import type { RiveFile } from '../specs/RiveFile.nitro';

/**
 * The names in a `.riv` file, as types, so TypeScript can check artboard,
 * state machine, view model and property names. Generate one for a file with
 * `npx rive-gen-types path/to/file.riv`.
 *
 * Don't write a schema as `RiveFileSchema & { … }`: the base's index
 * signatures make every artboard, view model and enum name valid.
 */
export interface RiveFileSchema {
  /**
   * The version of the schema format. It goes up with each breaking change,
   * so a `.riv.d.ts` from an older generator is reported as out of date
   * instead of checking the wrong names.
   */
  schemaVersion: 1;
  /** The names of the file's artboards, as a union. */
  artboards: string;
  /** The name of the file's default artboard. */
  defaultArtboard: string;
  /** Each artboard's state machine names, as a union, keyed by artboard. */
  stateMachines: Record<string, string>;
  /** Each enum's values, as a union, keyed by enum name. */
  enums: Record<string, string>;
  /**
   * Each view model's properties, keyed by view model name. Each property's
   * kind is keyed by its name: `"number"`, `"enum:Status"` and so on.
   */
  viewModels: Record<string, Record<string, string>>;
  /**
   * The assets the app must supply as `referencedAssets`, keyed by unique
   * name (`"Inter-594377"`), with their kind: `"image"`, `"font"` or
   * `"audio"`.
   */
  referencedAssets: Record<string, string>;
}

/**
 * The type of a `.riv` import that has a generated schema: a Metro asset
 * that carries the schema as a type. You get it when you
 * `import asset from './file.riv'` and `file.riv.d.ts` was generated with
 * `npx rive-gen-types`.
 *
 * Pass it to `useRiveFile` or `RiveFileFactory.fromSource`, and TypeScript
 * picks up the schema.
 */
// An outdated schema resolves to an object keyed by the fix, so the message
// shows up in the compiler error at the use site; `skipLibCheck` hides the
// schema's own mismatch inside the `.d.ts`.
export type RiveFileSource<T = RiveFileSchema> = [T] extends [RiveFileSchema]
  ? SchemaBranded<T>
  : {
      readonly 'This .riv.d.ts is out of date: regenerate it with npx rive-gen-types': true;
    };

/**
 * A Metro asset carrying schema `T` as a type. The `__riveSchema` field never
 * exists at runtime.
 */
export type SchemaBranded<T> = number & { readonly __riveSchema?: T };

/**
 * Gets the schema from a {@link RiveFileSource}, a {@link TypedRiveFile}, or
 * a {@link RiveFileSchema} itself.
 *
 * @example
 * ```ts
 * import rewardsRiv from './rewards.riv';
 * type Schema = SchemaOf<typeof rewardsRiv>;
 * ```
 */
export type SchemaOf<T> = T extends {
  readonly __riveSchema?: infer S extends RiveFileSchema;
}
  ? S
  : T extends { readonly __schema?: infer S extends RiveFileSchema }
    ? S
    : T extends RiveFileSchema
      ? T
      : never;

/**
 * A {@link RiveFile} that carries its schema as a type, so names you pass with
 * it are checked. The `__schema` field never exists at runtime.
 *
 * `T` is a schema or a {@link RiveFileSource} (`typeof myRiv`). Get one from
 * `useRiveFile` or `RiveFileFactory.fromSource` with a typed import, or name
 * the schema yourself: `RiveFileFactory.fromURL<MySchema>(...)`.
 */
export type TypedRiveFile<
  T extends RiveFileSchema | RiveFileSource = RiveFileSchema,
> = RiveFile & {
  readonly __schema?: SchemaOf<T>;
};
