/**
 * A new value, or a function that gets the current value and returns the new
 * one, like React's `setState`.
 */
export type SetValueAction<T> = T | ((prevValue: T | undefined) => T);

/** What the property hooks, like `useRiveNumber`, return. */
export interface UseRivePropertyResult<T> {
  /** The property's value, or `undefined` until it's read. */
  value: T | undefined;
  /**
   * Sets the property's value: a new value, or a function that gets the
   * current one and returns the new one. Before the property is available,
   * it logs a warning and does nothing.
   *
   * @example
   * ```ts
   * setValue(10);
   * setValue((prev) => (prev ?? 0) + 5);
   * ```
   */
  setValue: (value: SetValueAction<T>) => void;
  /** The error if the property isn't found, or `null`. */
  error: Error | null;
}

/** What `useRiveTrigger` returns. */
export interface UseRiveTriggerResult {
  /** Fires the trigger. */
  trigger: () => void;
  /** The error if the property isn't found, or `null`. */
  error: Error | null;
}

/** Options for `useRiveTrigger`. */
export type UseViewModelInstanceTriggerParameters = {
  /** Called each time the trigger fires. */
  onTrigger?: () => void;
};

/** What `useRiveList` returns. */
export interface UseRiveListResult {
  /**
   * The number of instances in the list. It's `0` until it's read, and
   * updates after the list changes.
   */
  length: number;
  /**
   * Gets the instance at an index, or `undefined` if there's none.
   */
  getInstanceAt: (
    index: number
  ) => Promise<import('./specs/ViewModel.nitro').ViewModelInstance | undefined>;
  /** Adds an instance to the end of the list. */
  addInstance: (
    instance: import('./specs/ViewModel.nitro').ViewModelInstance
  ) => Promise<void>;
  /** Inserts an instance at an index. */
  addInstanceAt: (
    instance: import('./specs/ViewModel.nitro').ViewModelInstance,
    index: number
  ) => Promise<void>;
  /** Removes an instance from the list. */
  removeInstance: (
    instance: import('./specs/ViewModel.nitro').ViewModelInstance
  ) => Promise<void>;
  /** Removes the instance at an index. */
  removeInstanceAt: (index: number) => Promise<void>;
  /** Swaps the instances at two indexes. */
  swap: (index1: number, index2: number) => Promise<void>;
  /** The error if the property isn't found, or `null`. */
  error: Error | null;
}
