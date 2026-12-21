import { useState, useEffect, useMemo, useRef } from 'react';
import { Image } from 'react-native';
import { RiveFileFactory } from '../core/RiveFile';
import { callDispose } from '../core/callDispose';
import { useRetainedEffect } from './useRetainedEffect';
import type {
  RiveFile,
  ResolvedReferencedAsset,
} from '../specs/RiveFile.nitro';
import type { RiveImage } from '../specs/RiveImage.nitro';
import type {
  ReferencedAsset,
  ReferencedAssets,
  ResolvedReferencedAssets,
  TypedReferencedAssets,
} from '../core/ReferencedAssets';
import type {
  RiveFileSchema,
  TypedRiveFile,
  SchemaBranded,
} from '../core/TypedRiveFile';

export type { ReferencedAssets, ResolvedReferencedAssets };
/**
 * Where to load a Rive file from:
 *
 * - A Metro asset: `require('./hero.riv')`.
 * - `{ uri }`, with an `http`, `https` or `file://` URL.
 * - A string: an `http` or `https` URL, or the name of a file bundled with
 *   the app (see `RiveFileFactory.fromResource`).
 * - An `ArrayBuffer` with the file's bytes.
 */
export type RiveFileInput =
  | number
  | {
      /** An `http`, `https` or `file://` URL. */
      uri: string;
    }
  | string
  | ArrayBuffer;

function isUriInput(
  input: RiveFileInput | undefined
): input is { uri: string } {
  return input != null && typeof input === 'object' && 'uri' in input;
}

/** Options for {@link useRiveFile}. */
export type UseRiveFileOptions = {
  /**
   * The assets the file references but doesn't embed, keyed by unique name.
   * Read when the file loads. On the legacy backends, later changes are
   * applied to the loaded file; the new runtimes ignore them.
   */
  referencedAssets?: ReferencedAssets;
};

function isRiveImage(value: ReferencedAsset): value is RiveImage {
  return (
    value !== null &&
    typeof value === 'object' &&
    '__type' in value &&
    value.__type === 'HybridObject<RiveImage>'
  );
}

function parsePossibleSources(asset: ReferencedAsset): ResolvedReferencedAsset {
  if (isRiveImage(asset)) {
    return { image: asset };
  }

  const { source, type } = asset;

  if (typeof source === 'number') {
    const resolvedAsset = Image.resolveAssetSource(source);
    if (resolvedAsset && resolvedAsset.uri) {
      return { sourceAssetId: resolvedAsset.uri, type };
    } else {
      throw new Error('Invalid asset source provided.');
    }
  }

  const uri = (source as any).uri;
  if (typeof source === 'object' && uri) {
    return { sourceUrl: uri, type };
  }

  const fileName = (source as any).fileName;
  const path = (source as any).path;

  if (typeof source === 'object' && fileName) {
    const result: ResolvedReferencedAsset = { sourceAsset: fileName, type };

    if (path) {
      result.path = path;
    }

    return result;
  }

  throw new Error('Invalid source provided.');
}

function transformFilesHandledMapping(
  mapping?: ReferencedAssets
): ResolvedReferencedAssets | undefined {
  const transformedMapping: ResolvedReferencedAssets = {};
  if (mapping === undefined) {
    return undefined;
  }

  Object.entries(mapping).forEach(([key, asset]) => {
    transformedMapping[key] = parsePossibleSources(asset);
  });

  return transformedMapping;
}

/**
 * What {@link useRiveFile} returns: the file once it's loaded, or the error if
 * it failed. Check `isLoading` and `error`, or that `riveFile` is set, before
 * using the file.
 */
export type UseRiveFileResult =
  | {
      /** The loaded file. */
      riveFile: RiveFile;
      /** Whether the file is still loading. */
      isLoading: false;
      /** Why the file failed to load. */
      error: null;
    }
  | {
      /** `null`, because the file failed to load. */
      riveFile: null;
      /** Whether the file is still loading. */
      isLoading: false;
      /** Why the file failed to load. */
      error: Error;
    }
  | {
      /** `undefined` while the file loads. */
      riveFile: undefined;
      /** Whether the file is still loading. */
      isLoading: true;
      /** Why the file failed to load. */
      error: null;
    };

/**
 * Result of {@link useRiveFile}: typed when the input is a generated
 * RiveFileSource, the plain untyped result otherwise.
 */
type UseRiveFileResultFor<T extends RiveFileSchema> = RiveFileSchema extends T
  ? UseRiveFileResult
  :
      | {
          /** The loaded file. */
          riveFile: TypedRiveFile<T>;
          /** Whether the file is still loading. */
          isLoading: false;
          /** Why the file failed to load. */
          error: null;
        }
      | {
          /** `null`, because the file failed to load. */
          riveFile: null;
          /** Whether the file is still loading. */
          isLoading: false;
          /** Why the file failed to load. */
          error: Error;
        }
      | {
          /** `undefined` while the file loads. */
          riveFile: undefined;
          /** Whether the file is still loading. */
          isLoading: true;
          /** Why the file failed to load. */
          error: null;
        };

// Single generic signature (not a typed + untyped overload pair): an invalid
// referencedAssets key or type on a schema-typed asset must be a hard error
// here — with separate overloads it would silently fall through to the
// untyped one, because a RiveFileSource is assignable to the plain number input.
// When the input changes, the old file is disposed but `riveFile` still holds
// it, with `isLoading` false, until the new one loads.
/**
 * Loads a Rive file, and disposes it when the component unmounts or the input
 * changes. A new input loads the new file.
 *
 * With a `.riv` import typed by a generated schema, the returned file is typed
 * too, and `referencedAssets` only accepts the file's asset names.
 *
 * @param input - Where to load the file from. See {@link RiveFileInput}.
 *   `undefined` gives an error result, not a loading one.
 * @param options - The file's referenced assets.
 * @returns The file, `undefined` while it loads, or `null` with an error if
 *   it failed.
 * @example
 * ```tsx
 * const { riveFile, error } = useRiveFile(require('./hero.riv'));
 *
 * if (error) return <Text>{error.message}</Text>;
 * if (!riveFile) return <ActivityIndicator />;
 * return <RiveView file={riveFile} style={{ flex: 1 }} />;
 * ```
 */
export function useRiveFile<T extends RiveFileSchema = RiveFileSchema>(
  input: SchemaBranded<T> | Exclude<RiveFileInput, number> | undefined,
  options?: { referencedAssets?: TypedReferencedAssets<T> }
): UseRiveFileResultFor<T>;
export function useRiveFile(
  input: RiveFileInput | undefined,
  options: UseRiveFileOptions = {}
): UseRiveFileResult {
  const [result, setResult] = useState<UseRiveFileResult>({
    riveFile: undefined,
    isLoading: true,
    error: null,
  });
  const referencedAssets = useMemo(
    () => transformFilesHandledMapping(options.referencedAssets),
    [options.referencedAssets]
  );
  const initialReferencedAssets = useRef(referencedAssets);

  const inputKind = isUriInput(input) ? 'uri' : 'primitive';
  const inputValue = isUriInput(input) ? input.uri : input;

  useRetainedEffect(() => {
    let currentFile: RiveFile | null = null;
    let cancelled = false;

    const loadRiveFile = async () => {
      try {
        const currentInput =
          inputKind === 'uri'
            ? { uri: inputValue as string }
            : (inputValue as Exclude<RiveFileInput, { uri: string }>);

        if (currentInput == null) {
          setResult({
            riveFile: null,
            isLoading: false,
            error: new Error('No Rive file input provided.'),
          });
          return;
        }
        if (typeof currentInput === 'string') {
          if (
            currentInput.startsWith('http://') ||
            currentInput.startsWith('https://')
          ) {
            currentFile = await RiveFileFactory.fromURL(
              currentInput,
              initialReferencedAssets.current
            );
          } else {
            currentFile = await RiveFileFactory.fromResource(
              currentInput,
              initialReferencedAssets.current
            );
          }
        } else if (typeof currentInput === 'number' || 'uri' in currentInput) {
          currentFile = await RiveFileFactory.fromSource(
            currentInput,
            initialReferencedAssets.current
          );
        } else if (currentInput instanceof ArrayBuffer) {
          currentFile = await RiveFileFactory.fromBytes(
            currentInput,
            initialReferencedAssets.current
          );
        }

        if (cancelled) {
          if (currentFile) callDispose(currentFile);
          return;
        }
        setResult({ riveFile: currentFile!, isLoading: false, error: null });
      } catch (err) {
        if (cancelled) return;
        console.error(err);
        setResult({
          riveFile: null,
          isLoading: false,
          error:
            err instanceof Error ? err : new Error('Failed to load Rive file'),
        });
      }
    };

    loadRiveFile();

    return () => {
      cancelled = true;
      if (currentFile) {
        callDispose(currentFile);
      }
    };
  }, [inputKind, inputValue]);

  const { riveFile } = result;
  useEffect(() => {
    if (initialReferencedAssets.current !== referencedAssets) {
      if (riveFile && referencedAssets) {
        riveFile.updateReferencedAssets({ data: referencedAssets });
        initialReferencedAssets.current = referencedAssets;
      }
    }
  }, [referencedAssets, riveFile]);

  return {
    riveFile: result.riveFile,
    isLoading: result.isLoading,
    error: result.error,
  } as UseRiveFileResult;
}
