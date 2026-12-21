import { NitroModules } from 'react-native-nitro-modules';
import type { RiveFileFactory as RiveFileFactoryInternal } from '../specs/RiveFile.nitro';
import type {
  RiveFileSchema,
  TypedRiveFile,
  SchemaBranded,
} from './TypedRiveFile';

import { Image } from 'react-native';
import type { useRiveFile } from '../hooks/useRiveFile';
import type {
  ResolvedReferencedAssets,
  TypedResolvedReferencedAssets,
} from './ReferencedAssets';

const RiveFileInternal =
  NitroModules.createHybridObject<RiveFileFactoryInternal>('RiveFileFactory');

let _warnedLoadCdnUnsupported = false;

/**
 * `loadCdn` is ignored — the runtime file-load API
 * has no CDN asset resolution. Warn once (per JS runtime) when a caller
 * *explicitly* opts into `loadCdn: true` there, so they know CDN-referenced
 * assets must be supplied via `referencedAssets` instead. Callers that don't
 * pass `loadCdn` (the common case) are not warned.
 */
function warnLoadCdnUnsupportedOnExperimental(
  loadCdn: boolean | undefined
): void {
  if (
    loadCdn === true &&
    !_warnedLoadCdnUnsupported &&
    RiveFileInternal.backend === 'experimental'
  ) {
    _warnedLoadCdnUnsupported = true;
    console.warn(
      '[Rive] `loadCdn: true` is not supported on the new runtime and is ignored. ' +
        'CDN-referenced assets (fonts/images) are not fetched automatically — supply them ' +
        'via the `referencedAssets` option instead.'
    );
  }
}

/**
 * Loads Rive files from a URL, a bundled resource, a Metro asset or bytes.
 *
 * In a component, {@link useRiveFile} loads the file and disposes it for you.
 * A file from these functions is yours to dispose with `dispose()` when you're
 * done with it.
 *
 * Each function takes `referencedAssets`, the assets the file references but
 * doesn't embed, keyed by unique name, and `loadCdn`, whether to fetch assets
 * hosted on Rive's CDN. `loadCdn` defaults to `true`, and only the legacy
 * backends use it: the new runtimes ignore it, and warn once if you pass
 * `true`. Supply those assets with `referencedAssets` instead.
 */
export namespace RiveFileFactory {
  /**
   * Which runtime is in use: `"experimental"` for the new runtime, `"legacy"`
   * for the legacy backends.
   *
   * @internal
   */
  // For internal testing during the rollout. It will be removed with the
  // legacy runtime.
  export function getBackend(): 'legacy' | 'experimental' {
    return RiveFileInternal.backend as 'legacy' | 'experimental';
  }

  /**
   * Loads a Rive file from a URL.
   *
   * @param url - The `http` or `https` URL of the `.riv` file.
   * @param referencedAssets - The file's referenced assets, keyed by unique
   *   name.
   * @param loadCdn - Whether to fetch assets hosted on Rive's CDN. Legacy
   *   backends only. Defaults to `true`.
   */
  export async function fromURL<T extends RiveFileSchema = RiveFileSchema>(
    url: string,
    referencedAssets: ResolvedReferencedAssets | undefined,
    loadCdn?: boolean
  ): Promise<TypedRiveFile<T>> {
    warnLoadCdnUnsupportedOnExperimental(loadCdn);
    return RiveFileInternal.fromURL(
      url,
      loadCdn ?? true,
      referencedAssets ? { data: referencedAssets } : undefined
    ) as Promise<TypedRiveFile<T>>;
  }

  /**
   * Loads a Rive file from the device.
   *
   * @param fileURL - The `file://` URL of the `.riv` file.
   * @param referencedAssets - The file's referenced assets, keyed by unique
   *   name.
   * @param loadCdn - Whether to fetch assets hosted on Rive's CDN. Legacy
   *   backends only. Defaults to `true`.
   */
  export async function fromFileURL<T extends RiveFileSchema = RiveFileSchema>(
    fileURL: string,
    referencedAssets: ResolvedReferencedAssets | undefined = undefined,
    loadCdn?: boolean
  ): Promise<TypedRiveFile<T>> {
    warnLoadCdnUnsupportedOnExperimental(loadCdn);
    return RiveFileInternal.fromFileURL(
      fileURL,
      loadCdn ?? true,
      referencedAssets ? { data: referencedAssets } : undefined
    ) as Promise<TypedRiveFile<T>>;
  }

  /**
   * Loads a Rive file bundled with the app.
   *
   * @param resource - The file's name without `.riv`: a file in the main
   *   bundle on iOS, a raw resource (`res/raw`) on Android.
   * @param referencedAssets - The file's referenced assets, keyed by unique
   *   name.
   * @param loadCdn - Whether to fetch assets hosted on Rive's CDN. Legacy
   *   backends only. Defaults to `true`.
   */
  export async function fromResource<T extends RiveFileSchema = RiveFileSchema>(
    resource: string,
    referencedAssets: ResolvedReferencedAssets | undefined,
    loadCdn?: boolean
  ): Promise<TypedRiveFile<T>> {
    warnLoadCdnUnsupportedOnExperimental(loadCdn);
    return RiveFileInternal.fromResource(
      resource,
      loadCdn ?? true,
      referencedAssets ? { data: referencedAssets } : undefined
    ) as Promise<TypedRiveFile<T>>;
  }

  /**
   * Loads a Rive file from its bytes.
   *
   * @param bytes - The contents of the `.riv` file.
   * @param referencedAssets - The file's referenced assets, keyed by unique
   *   name.
   * @param loadCdn - Whether to fetch assets hosted on Rive's CDN. Legacy
   *   backends only. Defaults to `true`.
   */
  export async function fromBytes<T extends RiveFileSchema = RiveFileSchema>(
    bytes: ArrayBuffer,
    referencedAssets: ResolvedReferencedAssets | undefined,
    loadCdn?: boolean
  ): Promise<TypedRiveFile<T>> {
    warnLoadCdnUnsupportedOnExperimental(loadCdn);
    return RiveFileInternal.fromBytes(
      bytes,
      loadCdn ?? true,
      referencedAssets ? { data: referencedAssets } : undefined
    ) as Promise<TypedRiveFile<T>>;
  }

  // Single generic signature for the same reason as useRiveFile: with a
  // typed + untyped overload pair, a bad key on a typed asset falls through to
  // the untyped overload instead of erroring.
  // The try/catch below doesn't catch load failures: the promises are returned
  // without `await`, so a rejection skips the catch and its message prefix.
  /**
   * Loads a Rive file from a Metro asset (`require('./file.riv')`) or a URI.
   * Picks the right loader for the URL it resolves to: a server URL, a
   * `file://` URL, or a resource name.
   *
   * To `require()` `.riv` files, add `riv` to Metro's asset extensions in
   * `metro.config.js`:
   *
   * ```js
   * config.resolver.assetExts = [...config.resolver.assetExts, 'riv'];
   * ```
   *
   * @param source - A Metro asset, or `{ uri }` with an `http`, `https` or
   *   `file://` URL.
   * @param typedReferencedAssets - The file's referenced assets, keyed by
   *   unique name.
   * @param loadCdn - Whether to fetch assets hosted on Rive's CDN. Legacy
   *   backends only. Defaults to `true`.
   * @throws If `source` doesn't resolve to a URL.
   * @example
   * ```ts
   * const file = await RiveFileFactory.fromSource(require('./hero.riv'), undefined);
   * const remote = await RiveFileFactory.fromSource(
   *   { uri: 'https://example.com/hero.riv' },
   *   undefined
   * );
   * ```
   */
  export async function fromSource<T extends RiveFileSchema = RiveFileSchema>(
    source: SchemaBranded<T> | { uri: string },
    typedReferencedAssets: TypedResolvedReferencedAssets<T> | undefined,
    loadCdn?: boolean
  ): Promise<TypedRiveFile<T>> {
    const referencedAssets = typedReferencedAssets as
      | ResolvedReferencedAssets
      | undefined;
    const assetID = typeof source === 'number' ? source : null;
    const sourceURI = typeof source === 'object' ? source.uri : null;

    const assetURI = assetID
      ? Image.resolveAssetSource(assetID)?.uri
      : sourceURI;

    if (!assetURI) {
      throw new Error(
        `Invalid source: could not resolve asset ${source}. Ensure 'riv' is in metro.config.js assetExts.`
      );
    }

    try {
      // handle http address and dev server
      if (assetURI.match(/https?:\/\//)) {
        return RiveFileFactory.fromURL<T>(assetURI, referencedAssets, loadCdn);
      }

      // handle iOS bundled asset
      if (assetURI.match(/file:\/\//)) {
        return RiveFileFactory.fromFileURL<T>(
          assetURI,
          referencedAssets,
          loadCdn
        );
      }

      // handle Android bundled asset or resource name uri
      return RiveFileFactory.fromResource<T>(
        assetURI,
        referencedAssets,
        loadCdn
      );
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to load Rive file from source: ${errorMessage}`);
    }
  }
}
