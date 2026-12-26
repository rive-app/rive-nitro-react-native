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
export type RiveFileInput = number | { uri: string } | string | ArrayBuffer;

function isUriInput(
  input: RiveFileInput | undefined
): input is { uri: string } {
  return input != null && typeof input === 'object' && 'uri' in input;
}

export type UseRiveFileOptions = {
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

export type UseRiveFileResult =
  | { riveFile: RiveFile; isLoading: false; error: null }
  | { riveFile: null; isLoading: false; error: Error }
  | { riveFile: undefined; isLoading: true; error: null };

/**
 * Result of {@link useRiveFile}: typed when the input is a generated
 * RiveFileSource, the plain untyped result otherwise.
 */
type UseRiveFileResultFor<T extends RiveFileSchema> = RiveFileSchema extends T
  ? UseRiveFileResult
  :
      | { riveFile: TypedRiveFile<T>; isLoading: false; error: null }
      | { riveFile: null; isLoading: false; error: Error }
      | { riveFile: undefined; isLoading: true; error: null };

// Single generic signature (not a typed + untyped overload pair): an invalid
// referencedAssets key or type on a schema-typed asset must be a hard error
// here — with separate overloads it would silently fall through to the
// untyped one, because a RiveFileSource is assignable to the plain number input.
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
  // After the input changes, `result` keeps the disposed file until the next one loads.
  const liveFile = useRef<RiveFile | null>(null);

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
        liveFile.current = currentFile;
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
      liveFile.current = null;
      if (currentFile) {
        callDispose(currentFile);
      }
    };
  }, [inputKind, inputValue]);

  const { riveFile } = result;
  useEffect(() => {
    if (initialReferencedAssets.current !== referencedAssets) {
      if (riveFile && riveFile === liveFile.current && referencedAssets) {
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
