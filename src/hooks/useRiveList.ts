import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ViewModelInstance,
  ViewModelListProperty,
} from '../specs/ViewModel.nitro';
import type { UseRiveListResult } from '../types';
import { useDisposableMemo } from './useDisposableMemo';

// All operations go through the async native API: on the new runtime the
// sync accessors would block the JS thread on the command queue.
/**
 * Reads and changes a list property of a view model instance, re-rendering
 * when its length changes.
 *
 * On the new runtimes, `length` only updates after changes made through
 * this hook. Changes made by the state machine, or elsewhere, don't show up
 * until you next change the list through the hook.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"items"` or `"cart/items"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The list's length, functions to read and change it, and an error
 *   if the property isn't found.
 */
export function useRiveList(
  path: string,
  viewModelInstance?: ViewModelInstance | null
): UseRiveListResult {
  const [error, setError] = useState<Error | null>(null);
  const [length, setLength] = useState(0);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    setError(null);
  }, [path, viewModelInstance]);

  // Cleared when the property is disposed; calling into a disposed list
  // crashes release builds (#407), so the operations read it from here.
  const liveRef = useRef<ViewModelListProperty | undefined>(undefined);
  const property = useDisposableMemo(
    () => {
      if (!viewModelInstance) return undefined;
      return viewModelInstance.listProperty(path);
    },
    (p) => p?.dispose(),
    [viewModelInstance, path],
    liveRef
  );

  useEffect(() => {
    if (viewModelInstance && !property) {
      setError(
        new Error(`List property "${path}" not found in the ViewModel instance`)
      );
    }
  }, [viewModelInstance, property, path]);

  useEffect(() => {
    if (!property) return;

    const removeListener = property.addListener(() => {
      setRevision((r) => r + 1);
    });

    return () => {
      // Only the unsubscribe function is safe here: the property may already
      // be disposed.
      removeListener();
    };
  }, [property]);

  // Re-read the length whenever the list changes (revision bumps) or the
  // property itself changes. On the new runtime a rejection here is
  // also how an invalid list path surfaces.
  useEffect(() => {
    if (!property) {
      setLength(0);
      return;
    }
    let cancelled = false;
    property.getLengthAsync().then(
      (len) => {
        if (!cancelled) setLength(len);
      },
      (e: unknown) => {
        if (cancelled) return;
        const message = e instanceof Error ? e.message : String(e);
        setError(
          new Error(`List property "${path}" is not available: ${message}`)
        );
      }
    );
    return () => {
      cancelled = true;
    };
  }, [property, path, revision]);

  // The new runtime has no native list-change notifications
  // (addListener is a no-op there) — refresh after our own mutations so
  // `length` stays live on both backends.
  const afterMutation = useCallback(<T>(op: Promise<T>): Promise<T> => {
    return op.then((result) => {
      setRevision((r) => r + 1);
      return result;
    });
  }, []);

  // The operations read liveRef rather than `property`, but keep `property` in
  // deps so their identity changes with the list and consumers' effects re-run.
  const getInstanceAt = useCallback(
    (index: number) => {
      const list = liveRef.current;
      return list ? list.getInstanceAtAsync(index) : Promise.resolve(undefined);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [property]
  );

  const addInstance = useCallback(
    (instance: ViewModelInstance) => {
      const list = liveRef.current;
      return list
        ? afterMutation(list.addInstanceAsync(instance))
        : Promise.resolve();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [property, afterMutation]
  );

  const addInstanceAt = useCallback(
    (instance: ViewModelInstance, index: number) => {
      const list = liveRef.current;
      return list
        ? afterMutation(list.addInstanceAtAsync(instance, index))
        : Promise.resolve();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [property, afterMutation]
  );

  const removeInstance = useCallback(
    (instance: ViewModelInstance) => {
      const list = liveRef.current;
      return list
        ? afterMutation(list.removeInstanceAsync(instance))
        : Promise.resolve();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [property, afterMutation]
  );

  const removeInstanceAt = useCallback(
    (index: number) => {
      const list = liveRef.current;
      return list
        ? afterMutation(list.removeInstanceAtAsync(index))
        : Promise.resolve();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [property, afterMutation]
  );

  const swap = useCallback(
    (index1: number, index2: number) => {
      const list = liveRef.current;
      return list
        ? afterMutation(list.swapAsync(index1, index2))
        : Promise.resolve();
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [property, afterMutation]
  );

  return {
    length,
    getInstanceAt,
    addInstance,
    addInstanceAt,
    removeInstance,
    removeInstanceAt,
    swap,
    error,
  };
}
