import {
  type ViewModelBooleanProperty,
  type ViewModelInstance,
} from '../specs/ViewModel.nitro';
import type { UseRivePropertyResult } from '../types';
import { useRiveProperty } from './useRiveProperty';
import type {
  PathsOfKind,
  TypedViewModelInstance,
  UntypedViewModelInstance,
} from '../core/TypedViewModelInstance';
import type { RiveFileSchema } from '../core/TypedRiveFile';

const getBooleanProperty = (vmi: ViewModelInstance, p: string) =>
  vmi.booleanProperty(p);

/**
 * Reads and sets a boolean property of a view model instance, re-rendering
 * when its value changes. With a typed instance, only paths to boolean
 * properties are accepted.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"isOn"` or `"switch/isOn"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The value, `undefined` until it's read, a setter, and an error if
 *   the property isn't found.
 */
export function useRiveBoolean<
  T extends RiveFileSchema,
  N extends Extract<keyof T['viewModels'], string>,
>(
  path: PathsOfKind<T, N, 'boolean'>,
  viewModelInstance?: TypedViewModelInstance<T, N> | null
): UseRivePropertyResult<boolean>;
/**
 * Reads and sets a boolean property of a view model instance, re-rendering
 * when its value changes.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"isOn"` or `"switch/isOn"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The value, `undefined` until it's read, a setter, and an error if
 *   the property isn't found.
 */
export function useRiveBoolean(
  path: string,
  viewModelInstance?: UntypedViewModelInstance | null
): UseRivePropertyResult<boolean>;
export function useRiveBoolean(
  path: string,
  viewModelInstance?: ViewModelInstance | null
): UseRivePropertyResult<boolean> {
  const [value, setValue, error] = useRiveProperty<
    ViewModelBooleanProperty,
    boolean
  >(viewModelInstance, path, getBooleanProperty);
  return { value, setValue, error };
}
