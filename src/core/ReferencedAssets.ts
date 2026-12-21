import type {
  ResolvedReferencedAsset,
  RiveAssetType,
} from '../specs/RiveFile.nitro';
import type { RiveImage } from '../specs/RiveImage.nitro';
import type { RiveFileSchema } from './TypedRiveFile';

// parsePossibleSources (useRiveFile.ts) also accepts `{ fileName, path }` as a
// source, which this type doesn't allow.
/** Where to load a referenced asset from. */
export type ReferencedAssetSource = {
  /** A Metro asset (`require('./font.ttf')`), or `{ uri }` with a URL. */
  source: number | { uri: string };
  /**
   * The kind of asset. Set it: without it the new runtimes guess from the
   * file, log a deprecation warning, and may stop guessing in a future
   * version. See {@link RiveAssetType}.
   */
  type?: RiveAssetType;
};

/** A referenced asset: where to load it from, or an image already loaded. */
export type ReferencedAsset = ReferencedAssetSource | RiveImage;

/**
 * The assets a Rive file references but doesn't embed, keyed by each asset's
 * unique name, like `"Inter-594377"`. Pass it as `referencedAssets` when you
 * load the file.
 */
export interface ReferencedAssets {
  [assetName: string]: ReferencedAsset;
}

/**
 * {@link ReferencedAssets} with each source resolved, as `RiveFileFactory`
 * takes them.
 */
export type ResolvedReferencedAssets = {
  [assetName: string]: ResolvedReferencedAsset;
};

type SchemaAssetKeys<S extends RiveFileSchema> = Extract<
  keyof S['referencedAssets'],
  string
>;

/** Error-message literal: a `never` value would reject entries without saying why. */
type NoReferencedAssets = Record<
  string,
  'this .riv file has no referenced (out-of-band) assets'
>;

/** Untyped when the schema is unknown, rejecting when the file has no referenced assets. */
type ForSchemaAssets<S extends RiveFileSchema, Untyped, Typed> =
  string extends SchemaAssetKeys<S>
    ? Untyped
    : [SchemaAssetKeys<S>] extends [never]
      ? NoReferencedAssets
      : Typed;

/**
 * {@link ReferencedAssets} checked against a generated schema: each key must
 * be the unique name of one of the file's referenced assets, and its `type`
 * must match that asset's kind. A `RiveImage` is only accepted for an image
 * asset. Without a schema, it's plain {@link ReferencedAssets}.
 */
export type TypedReferencedAssets<S extends RiveFileSchema> = ForSchemaAssets<
  S,
  ReferencedAssets,
  {
    [K in SchemaAssetKeys<S>]?: S['referencedAssets'][K] extends 'image'
      ? (ReferencedAssetSource & { type?: 'image' }) | RiveImage
      : ReferencedAssetSource & {
          type?: S['referencedAssets'][K] & RiveAssetType;
        };
  }
>;

/**
 * {@link TypedReferencedAssets} with each source resolved, as
 * `RiveFileFactory.fromSource` takes them.
 */
export type TypedResolvedReferencedAssets<S extends RiveFileSchema> =
  ForSchemaAssets<
    S,
    ResolvedReferencedAssets,
    {
      [K in SchemaAssetKeys<S>]?: S['referencedAssets'][K] extends 'image'
        ? ResolvedReferencedAsset & { type?: 'image' }
        : Omit<ResolvedReferencedAsset, 'image' | 'type'> & {
            type?: S['referencedAssets'][K] & RiveAssetType;
          };
    }
  >;
