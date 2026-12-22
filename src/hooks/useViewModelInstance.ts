// TODO: migrate createInstance/createInstanceByName/etc to async equivalents
/* eslint-disable @typescript-eslint/no-deprecated */
import { useMemo, useRef } from 'react';
import type { ViewModel, ViewModelInstance } from '../specs/ViewModel.nitro';
import type { RiveFile } from '../specs/RiveFile.nitro';
import type { RiveFileSchema } from '../core/TypedRiveFile';
import type {
  IsBaseSchema,
  TypedViewModelInstance,
} from '../core/TypedViewModelInstance';
import type { RiveViewRef } from '../index';
import { callDispose } from '../core/callDispose';
import { ArtboardByName } from '../specs/ArtboardBy';
import { useDisposableMemo } from './useDisposableMemo';
import { useViewModelInstanceAsync } from './useViewModelInstanceAsync';
import type { useRiveFile } from './useRiveFile';

/** Options for {@link useViewModelInstance} with any kind of source. */
interface UseViewModelInstanceBaseParams {
  /**
   * Whether to create the instance with the async APIs, off the JS thread.
   * While it's being created, the hook returns `isLoading: true` and an
   * `undefined` instance. It will be the default in the next major version.
   *
   * Keep it the same for the life of the component: it picks between two
   * hook implementations.
   */
  async?: boolean;
  /**
   * Whether to throw if the instance can't be had, for use with an error
   * boundary. With a source whose type isn't nullable, the result type then
   * has no `null` instance.
   */
  required?: boolean;
  /**
   * Called with each new instance before the hook returns it, so you can set
   * starting values before it's bound. Without `async: true` it runs during
   * render. Changing it doesn't create a new instance.
   */
  onInit?: (instance: ViewModelInstance) => void;
}

/** Options for {@link useViewModelInstance} with a Rive file. */
interface UseViewModelInstanceFileBaseParams
  extends UseViewModelInstanceBaseParams {
  /**
   * The name of the instance to copy, as set in the Rive editor. Leave it out
   * for the view model's default instance.
   */
  instanceName?: string;
}

/** Uses the view model of the file's default artboard. */
interface UseViewModelInstanceFileDefault
  extends UseViewModelInstanceFileBaseParams {
  /** Set `artboardName` or `viewModelName`, not both. */
  artboardName?: never;
  /** Set `artboardName` or `viewModelName`, not both. */
  viewModelName?: never;
}

/** Uses the view model of an artboard. */
interface UseViewModelInstanceFileByArtboard
  extends UseViewModelInstanceFileBaseParams {
  /** The name of the artboard whose view model to use. */
  artboardName: string;
  /** Set `artboardName` or `viewModelName`, not both. */
  viewModelName?: never;
}

/** Uses a view model by name, from anywhere in the file. */
interface UseViewModelInstanceFileByViewModelName
  extends UseViewModelInstanceFileBaseParams {
  /** Set `artboardName` or `viewModelName`, not both. */
  artboardName?: never;
  /**
   * The name of the view model to use. With a typed file, only the file's
   * view model names are accepted.
   */
  viewModelName: string;
}

/**
 * Options for {@link useViewModelInstance} with a Rive file: which view model
 * to use (the default artboard's, an artboard's, or one by name) and which of
 * its instances to copy.
 */
export type UseViewModelInstanceFileParams =
  | UseViewModelInstanceFileDefault
  | UseViewModelInstanceFileByArtboard
  | UseViewModelInstanceFileByViewModelName;

/**
 * Valid `viewModelName` values for a file with schema `S` — any string when
 * nothing is statically known about the file.
 */
type VMNameArg<S extends RiveFileSchema> =
  IsBaseSchema<S> extends true
    ? string
    : Extract<keyof S['viewModels'], string>;

/**
 * File params whose `viewModelName` is constrained to the file's schema.
 * Intersecting `N` with the valid names (instead of constraining `N` itself)
 * makes an invalid name a hard error inside this overload rather than a
 * constraint failure that would silently fall through to another overload.
 */
type UseViewModelInstanceFileParamsFor<
  S extends RiveFileSchema,
  N extends string,
> =
  | UseViewModelInstanceFileDefault
  | UseViewModelInstanceFileByArtboard
  | (Omit<UseViewModelInstanceFileByViewModelName, 'viewModelName'> & {
      viewModelName: N & VMNameArg<S>;
    });

/** Options for {@link useViewModelInstance} with a view model. */
export interface UseViewModelInstanceViewModelParams
  extends UseViewModelInstanceBaseParams {
  /**
   * The name of the instance to copy, as set in the Rive editor. Leave it out
   * for the view model's default instance.
   */
  name?: string;
  /**
   * Whether to create a blank instance, with every property at its type's
   * default, instead of copying one. Ignored when `name` is set.
   */
  useNew?: boolean;
}

/** Options for {@link useViewModelInstance} with a view's ref. */
export type UseViewModelInstanceRefParams = UseViewModelInstanceBaseParams;

type ViewModelSource = ViewModel | RiveFile | RiveViewRef;

function isRiveViewRef(
  source: ViewModelSource | null | undefined
): source is RiveViewRef {
  return source != null && 'getViewModelInstance' in source;
}

function isRiveFile(
  source: ViewModelSource | null | undefined
): source is RiveFile {
  return source != null && 'defaultArtboardViewModel' in source;
}

type CreateInstanceResult = {
  instance: ViewModelInstance | null | undefined;
  needsDispose: boolean;
  error?: string;
};

function createInstance(
  source: ViewModelSource | null | undefined,
  instanceName: string | undefined,
  artboardName: string | undefined,
  viewModelName: string | undefined,
  useNew: boolean
): CreateInstanceResult {
  if (!source) {
    return { instance: undefined, needsDispose: false };
  }

  if (isRiveViewRef(source)) {
    const vmi = source.getViewModelInstance();
    return { instance: vmi ?? null, needsDispose: false };
  }

  if (isRiveFile(source)) {
    let viewModel: ViewModel | undefined;
    if (viewModelName) {
      viewModel = source.viewModelByName(viewModelName);
      if (!viewModel) {
        return {
          instance: null,
          needsDispose: false,
          error: `ViewModel '${viewModelName}' not found`,
        };
      }
    } else {
      viewModel = source.defaultArtboardViewModel(
        artboardName ? ArtboardByName(artboardName) : undefined
      );
      if (!viewModel) {
        if (artboardName) {
          return {
            instance: null,
            needsDispose: false,
            error: `Artboard '${artboardName}' not found or has no ViewModel`,
          };
        }
        return { instance: null, needsDispose: false };
      }
    }
    let vmi: ViewModelInstance | undefined;
    if (instanceName) {
      try {
        vmi = viewModel.createInstanceByName(instanceName);
      } catch (e) {
        console.warn(`createInstanceByName('${instanceName}') failed:`, e);
      }
    } else {
      vmi = viewModel.createDefaultInstance();
    }
    if (!vmi && instanceName) {
      return {
        instance: null,
        needsDispose: false,
        error: `ViewModel instance '${instanceName}' not found`,
      };
    }
    return { instance: vmi ?? null, needsDispose: true };
  }

  // ViewModel source
  let vmi: ViewModelInstance | undefined;
  if (instanceName) {
    try {
      vmi = source.createInstanceByName(instanceName);
    } catch (e) {
      console.warn(`createInstanceByName('${instanceName}') failed:`, e);
    }
    if (!vmi) {
      return {
        instance: null,
        needsDispose: false,
        error: `ViewModel instance '${instanceName}' not found`,
      };
    }
  } else if (useNew) {
    vmi = source.createInstance();
  } else {
    vmi = source.createDefaultInstance();
  }
  return { instance: vmi ?? null, needsDispose: true };
}

/**
 * What {@link useViewModelInstance} returns: the instance, `undefined` while
 * it's being created or the source loads, or `null` if there's none. `error`
 * says why, when a view model, artboard or instance you named wasn't found.
 */
export type UseViewModelInstanceResult =
  | {
      /** The instance. */
      instance: ViewModelInstance;
      /** Whether the instance is still being created. */
      isLoading: false;
      /** Why there's no instance. */
      error: null;
    }
  | {
      /** `null`, because the instance couldn't be had. */
      instance: null;
      /** Whether the instance is still being created. */
      isLoading: false;
      /** Why there's no instance. */
      error: Error;
    }
  | {
      /** `null`, because the source is `null` or has no view model. */
      instance: null;
      /** Whether the instance is still being created. */
      isLoading: false;
      /** Why there's no instance. */
      error: null;
    }
  | {
      /** `undefined` while the instance is being created. */
      instance: undefined;
      /** Whether the instance is still being created. */
      isLoading: true;
      /** Why there's no instance. */
      error: null;
    };

/**
 * What {@link useViewModelInstance} returns with `required: true`. There's no
 * `null` case: the hook throws instead.
 */
export type UseViewModelInstanceRequiredResult =
  | {
      /** The instance. */
      instance: ViewModelInstance;
      /** Whether the instance is still being created. */
      isLoading: false;
      /** Why there's no instance. */
      error: null;
    }
  | {
      /** `undefined` while the instance is being created. */
      instance: undefined;
      /** Whether the instance is still being created. */
      isLoading: true;
      /** Why there's no instance. */
      error: null;
    };

/**
 * {@link UseViewModelInstanceResult} for a Rive file. The instance is typed
 * when the file has a generated schema and `viewModelName` names one of its
 * view models.
 */
type UseViewModelInstanceFileResult<
  S extends RiveFileSchema,
  N extends string,
> =
  IsBaseSchema<S> extends true
    ? UseViewModelInstanceResult
    : N extends Extract<keyof S['viewModels'], string>
      ?
          | {
              /** The instance. */
              instance: TypedViewModelInstance<S, N>;
              /** Whether the instance is still being created. */
              isLoading: false;
              /** Why there's no instance. */
              error: null;
            }
          | {
              /** `null`, because the instance couldn't be had. */
              instance: null;
              /** Whether the instance is still being created. */
              isLoading: false;
              /** Why there's no instance. */
              error: Error;
            }
          | {
              /** `null`, because the source is `null` or has no view model. */
              instance: null;
              /** Whether the instance is still being created. */
              isLoading: false;
              /** Why there's no instance. */
              error: null;
            }
          | {
              /** `undefined` while the instance is being created. */
              instance: undefined;
              /** Whether the instance is still being created. */
              isLoading: true;
              /** Why there's no instance. */
              error: null;
            }
      : UseViewModelInstanceResult;

/**
 * {@link UseViewModelInstanceRequiredResult} for a Rive file, typed like
 * {@link UseViewModelInstanceFileResult}.
 */
type UseViewModelInstanceFileRequiredResult<
  S extends RiveFileSchema,
  N extends string,
> =
  IsBaseSchema<S> extends true
    ? UseViewModelInstanceRequiredResult
    : N extends Extract<keyof S['viewModels'], string>
      ?
          | {
              /** The instance. */
              instance: TypedViewModelInstance<S, N>;
              /** Whether the instance is still being created. */
              isLoading: false;
              /** Why there's no instance. */
              error: null;
            }
          | {
              /** `undefined` while the instance is being created. */
              instance: undefined;
              /** Whether the instance is still being created. */
              isLoading: true;
              /** Why there's no instance. */
              error: null;
            }
      : UseViewModelInstanceRequiredResult;

/**
 * Gets a view model instance from a Rive file, a view model, or a view's ref,
 * to bind to a view and to read and set its properties.
 *
 * - From a file, it copies an instance of the default artboard's view model,
 *   an artboard's (`artboardName`), or one by name (`viewModelName`).
 * - From a view model, it copies an instance, or creates a blank one with
 *   `useNew`.
 * - From a view's ref, it returns the instance bound to the view.
 *
 * The hook disposes the instances it creates when the component unmounts or
 * the options change. It doesn't dispose an instance from a view.
 *
 * Pass `async: true` to create the instance off the JS thread. The instance
 * isn't there on the first render then, so check the result. Without
 * `async: true`, which is deprecated, the instance is created during render
 * with blocking APIs. `async: true` becomes the default in the next major
 * version.
 *
 * A `null` source gives `{ instance: null, isLoading: false }`, and an
 * `undefined` source keeps the hook loading. That matches {@link useRiveFile}
 * (`undefined` while loading, `null` on error) and `useRive` (`undefined`
 * until the view is ready, `null` on failure). This hook can't tell why its
 * source is missing, so check the other hook's `error`.
 *
 * @param source - The Rive file, view model or view ref to get an instance
 *   from.
 * @param params - Which instance to get, and how.
 * @returns The instance, whether it's still loading, and an error.
 * @example
 * ```tsx
 * const { riveFile, error: fileError } = useRiveFile(require('./hero.riv'));
 * const { instance, isLoading, error } = useViewModelInstance(riveFile, {
 *   async: true,
 *   onInit: (vmi) => vmi.numberProperty('count')?.set(initialCount),
 * });
 *
 * if (fileError || error) return <ErrorScreen error={fileError ?? error} />;
 * if (isLoading || !instance || !riveFile) return <ActivityIndicator />;
 * return <RiveView file={riveFile} dataBind={instance} style={{ flex: 1 }} />;
 * ```
 * @example
 * Other sources and options:
 * ```tsx
 * useViewModelInstance(riveFile, { async: true, instanceName: 'Dark' });
 * useViewModelInstance(riveFile, { async: true, viewModelName: 'Settings' });
 * useViewModelInstance(riveFile, { async: true, artboardName: 'Main' });
 * useViewModelInstance(viewModel, { async: true, useNew: true });
 * useViewModelInstance(riveViewRef, { async: true });
 * ```
 * @example
 * With `required: true` the hook throws instead of returning `null`, for an
 * error boundary. The instance is still `undefined` while it loads. The
 * narrower result type only applies when the source's type isn't nullable.
 * ```tsx
 * const { instance, isLoading } = useViewModelInstance(riveFile, {
 *   async: true,
 *   required: true,
 * });
 * ```
 */
// RiveFile overloads — schema-aware. When the file carries a generated schema
// and `viewModelName` names one of its ViewModels, the instance is typed;
// files without a generated schema (base RiveFileSchema) degrade to the
// untyped result. An invalid `viewModelName` on a schema-typed file is a hard
// error — it must not silently fall through to an untyped overload.
export function useViewModelInstance<
  S extends RiveFileSchema = RiveFileSchema,
  N extends string = string,
>(
  source: RiveFile & { readonly __schema?: S },
  params: UseViewModelInstanceFileParamsFor<S, N> & {
    async: true;
    required: true;
  }
): UseViewModelInstanceFileRequiredResult<S, N>;
/**
 * Gets a view model instance from a Rive file, creating it off the JS thread.
 * With a typed file and a `viewModelName`, the instance is typed.
 */
export function useViewModelInstance<
  S extends RiveFileSchema = RiveFileSchema,
  N extends string = string,
>(
  source: (RiveFile & { readonly __schema?: S }) | null | undefined,
  params: UseViewModelInstanceFileParamsFor<S, N> & { async: true }
): UseViewModelInstanceFileResult<S, N>;
/**
 * Gets a view model instance, creating it during render.
 *
 * @deprecated Pass `async: true`. Without it, the instance is created during
 *   render with blocking APIs. `async: true` becomes the default in the next
 *   major version. If your options object's `async` widened to `boolean`,
 *   write `{ ...params, async: true }` at the call site.
 */
export function useViewModelInstance<
  S extends RiveFileSchema = RiveFileSchema,
  N extends string = string,
>(
  source: RiveFile & { readonly __schema?: S },
  params: UseViewModelInstanceFileParamsFor<S, N> & { required: true }
): UseViewModelInstanceFileRequiredResult<S, N>;
/**
 * Gets a view model instance, creating it during render.
 *
 * @deprecated Pass `async: true`. Without it, the instance is created during
 *   render with blocking APIs. `async: true` becomes the default in the next
 *   major version. If your options object's `async` widened to `boolean`,
 *   write `{ ...params, async: true }` at the call site.
 */
export function useViewModelInstance<
  S extends RiveFileSchema = RiveFileSchema,
  N extends string = string,
>(
  source: (RiveFile & { readonly __schema?: S }) | null | undefined,
  params?: UseViewModelInstanceFileParamsFor<S, N>
): UseViewModelInstanceFileResult<S, N>;

// ViewModel overloads
/**
 * Gets a view model instance from a view model, creating it off the JS
 * thread. Throws instead of returning `null`.
 */
export function useViewModelInstance(
  source: ViewModel,
  params: UseViewModelInstanceViewModelParams & { async: true; required: true }
): UseViewModelInstanceRequiredResult;
/**
 * Gets a view model instance from a view model, creating it off the JS
 * thread.
 */
export function useViewModelInstance(
  source: ViewModel | null | undefined,
  params: UseViewModelInstanceViewModelParams & { async: true }
): UseViewModelInstanceResult;
/**
 * Gets a view model instance, creating it during render.
 *
 * @deprecated Pass `async: true`. Without it, the instance is created during
 *   render with blocking APIs. `async: true` becomes the default in the next
 *   major version. If your options object's `async` widened to `boolean`,
 *   write `{ ...params, async: true }` at the call site.
 */
export function useViewModelInstance(
  source: ViewModel,
  params: UseViewModelInstanceViewModelParams & { required: true }
): UseViewModelInstanceRequiredResult;
/**
 * Gets a view model instance, creating it during render.
 *
 * @deprecated Pass `async: true`. Without it, the instance is created during
 *   render with blocking APIs. `async: true` becomes the default in the next
 *   major version. If your options object's `async` widened to `boolean`,
 *   write `{ ...params, async: true }` at the call site.
 */
export function useViewModelInstance(
  source: ViewModel | null | undefined,
  params?: UseViewModelInstanceViewModelParams
): UseViewModelInstanceResult;

// RiveViewRef overloads
/**
 * Gets the view model instance bound to a view, waiting until the view has
 * bound one. Throws instead of returning `null`.
 */
export function useViewModelInstance(
  source: RiveViewRef,
  params: UseViewModelInstanceRefParams & { async: true; required: true }
): UseViewModelInstanceRequiredResult;
/**
 * Gets the view model instance bound to a view, waiting until the view has
 * bound one.
 */
export function useViewModelInstance(
  source: RiveViewRef | null | undefined,
  params: UseViewModelInstanceRefParams & { async: true }
): UseViewModelInstanceResult;
/**
 * Gets a view model instance, creating it during render.
 *
 * @deprecated Pass `async: true`. Without it, the instance is created during
 *   render with blocking APIs. `async: true` becomes the default in the next
 *   major version. If your options object's `async` widened to `boolean`,
 *   write `{ ...params, async: true }` at the call site.
 */
export function useViewModelInstance(
  source: RiveViewRef,
  params: UseViewModelInstanceRefParams & { required: true }
): UseViewModelInstanceRequiredResult;
/**
 * Gets a view model instance, creating it during render.
 *
 * @deprecated Pass `async: true`. Without it, the instance is created during
 *   render with blocking APIs. `async: true` becomes the default in the next
 *   major version. If your options object's `async` widened to `boolean`,
 *   write `{ ...params, async: true }` at the call site.
 */
export function useViewModelInstance(
  source: RiveViewRef | null | undefined,
  params?: UseViewModelInstanceRefParams
): UseViewModelInstanceResult;

// Implementation
export function useViewModelInstance(
  source: ViewModelSource | null | undefined,
  params?:
    | UseViewModelInstanceFileParams
    | UseViewModelInstanceViewModelParams
    | UseViewModelInstanceRefParams
): UseViewModelInstanceResult {
  const isAsync = params?.async ?? false;
  // The flag selects between two hook implementations (different hook
  // orders), so it must stay constant for the lifetime of the component —
  // documented on the param. React's own failure for a flip is the cryptic
  // "Rendered more hooks than during the previous render"; explain first.
  const initialAsyncRef = useRef(isAsync);
  if (initialAsyncRef.current !== isAsync) {
    console.error(
      'useViewModelInstance: the `async` param changed between renders ' +
        `(${String(initialAsyncRef.current)} → ${String(isAsync)}). It selects ` +
        'between two hook implementations, so it must stay constant for the ' +
        'lifetime of the component; remount (e.g. change `key`) to switch modes.'
    );
    initialAsyncRef.current = isAsync;
  }
  if (isAsync) {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useViewModelInstanceAsync(
      source as RiveFile | null | undefined,
      params as UseViewModelInstanceFileParams
    );
  }
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useViewModelInstanceSync(source, params);
}

function useViewModelInstanceSync(
  source: ViewModelSource | null | undefined,
  params?:
    | UseViewModelInstanceFileParams
    | UseViewModelInstanceViewModelParams
    | UseViewModelInstanceRefParams
): UseViewModelInstanceResult {
  const fileInstanceName = (params as { instanceName?: string } | undefined)
    ?.instanceName;
  const viewModelInstanceName = (params as { name?: string } | undefined)?.name;
  const instanceName = fileInstanceName ?? viewModelInstanceName;
  const artboardName = (params as UseViewModelInstanceFileParams | undefined)
    ?.artboardName;
  const viewModelName = (params as UseViewModelInstanceFileParams | undefined)
    ?.viewModelName;
  const useNew =
    (params as UseViewModelInstanceViewModelParams | undefined)?.useNew ??
    false;
  const required = params?.required ?? false;
  const onInit = params?.onInit;

  const onInitRef = useRef(onInit);
  onInitRef.current = onInit;

  const result = useDisposableMemo(
    () => {
      const created = createInstance(
        source,
        instanceName,
        artboardName,
        viewModelName,
        useNew
      );
      if (created.instance && onInitRef.current) {
        onInitRef.current(created.instance);
      }
      return created;
    },
    (r) => {
      if (r.needsDispose && r.instance) {
        callDispose(r.instance);
      }
    },
    [source, instanceName, artboardName, viewModelName, useNew]
  );

  const error = useMemo(
    () => (result.error ? new Error(result.error) : null),
    [result.error]
  );

  if (result.instance === undefined && source === null) {
    // Source resolved to absent/failed rather than pending (`useRiveFile`
    // returns null on load error, undefined while loading) — settle to a
    // terminal null instead of reporting isLoading forever, mirroring the
    // async path.
    if (required) {
      throw new Error(
        'useViewModelInstance: source is null — the file or view failed to ' +
          "resolve upstream (if it comes from useRiveFile or useRive, check that hook's error)."
      );
    }
    return { instance: null, isLoading: false, error: null };
  }

  if (required && result.instance === null) {
    throw new Error(
      result.error
        ? `useViewModelInstance: ${result.error}`
        : 'useViewModelInstance: Failed to get ViewModelInstance. ' +
          'Ensure the source has a valid ViewModel and instance available.'
    );
  }

  if (result.instance) {
    return { instance: result.instance, isLoading: false, error: null };
  }
  if (result.instance === undefined) {
    // Source not resolved yet (e.g. the file is still loading).
    return { instance: undefined, isLoading: true, error: null };
  }
  return { instance: null, isLoading: false, error };
}
