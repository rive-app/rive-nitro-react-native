import { useRef, useCallback, useState } from 'react';
import type { RiveViewRef } from '@rive-app/react-native';

/**
 * Gets a ref to a `RiveView`, and tells you when the view is ready to use.
 *
 * Pass `setHybridRef` as the view's `hybridRef` prop. `riveViewRef` is
 * `undefined` until the view has loaded, then the view's ref. It's `null` if
 * the view failed to load or took more than 5 seconds.
 *
 * @returns The view's ref once it's ready (`riveViewRef`), the ref right away
 *   (`riveRef`), and the value for the view's `hybridRef` prop
 *   (`setHybridRef`).
 * @example
 * ```tsx
 * const { riveViewRef, setHybridRef } = useRive();
 *
 * return (
 *   <>
 *     <RiveView file={riveFile} hybridRef={setHybridRef} />
 *     <Button title="Pause" onPress={() => riveViewRef?.pause()} />
 *   </>
 * );
 * ```
 */
export function useRive() {
  const riveRef = useRef<RiveViewRef>(null);
  // `undefined` = view not ready yet, `null` = failed/detached — the same
  // convention as useRiveFile, so hooks consuming the ref (e.g.
  // useViewModelInstance({async: true})) stay in their loading state until the view is
  // actually ready instead of settling on a transient null.
  const [riveViewRef, setRiveViewRef] = useState<
    RiveViewRef | null | undefined
  >(undefined);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setRef = useCallback((node: RiveViewRef | null) => {
    if (riveRef.current !== node) {
      riveRef.current = node;

      // Clear any existing timeout
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      const timeout = new Promise((_, reject) => {
        timeoutRef.current = setTimeout(() => {
          reject(new Error('Rive view ready timeout'));
        }, 5000);
      });

      // TODO: Need to clear out the awaitViewReady promise if it times out
      // or add this timeout natively and return false
      Promise.race([node?.awaitViewReady(), timeout])
        .then((result) => {
          if (result === true) {
            setRiveViewRef(node);
          } else {
            console.warn('Rive view ready check returned false');
            setRiveViewRef(null);
          }
        })
        .catch((error) => {
          console.warn('Failed to initialize Rive view:', error);
          setRiveViewRef(null);
        })
        .finally(() => {
          // Clear the timeout in both success and error cases
          if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
          }
        });
    }
  }, []);

  return {
    /** The view's ref as soon as it mounts, before the view is ready. */
    riveRef,
    /**
     * The view's ref once it's ready: `undefined` until then, `null` if it
     * failed to load or timed out.
     */
    riveViewRef,
    /** Pass it as the view's `hybridRef` prop. */
    setHybridRef: {
      /** Called with the view's ref when it mounts. */
      f: setRef,
    },
  };
}
