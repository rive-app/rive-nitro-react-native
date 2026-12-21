import {
  type ViewModelInstance,
  type ViewModelNumberProperty,
} from '../specs/ViewModel.nitro';
import type { UseRivePropertyResult } from '../types';
import { useRiveProperty } from './useRiveProperty';
import type {
  PathsOfKind,
  TypedViewModelInstance,
  UntypedViewModelInstance,
} from '../core/TypedViewModelInstance';
import type { RiveFileSchema } from '../core/TypedRiveFile';

const getNumberProperty = (vmi: ViewModelInstance, p: string) =>
  vmi.numberProperty(p);

/**
 * Reads and sets a number property of a view model instance, re-rendering
 * when its value changes. With a typed instance, only paths to number
 * properties are accepted.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"speed"` or `"car/speed"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The value, `undefined` until it's read, a setter, and an error if
 *   the property isn't found.
 */
export function useRiveNumber<
  T extends RiveFileSchema,
  N extends Extract<keyof T['viewModels'], string>,
>(
  path: PathsOfKind<T, N, 'number'>,
  viewModelInstance?: TypedViewModelInstance<T, N> | null
): UseRivePropertyResult<number>;
/**
 * Reads and sets a number property of a view model instance, re-rendering
 * when its value changes.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"speed"` or `"car/speed"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The value, `undefined` until it's read, a setter, and an error if
 *   the property isn't found.
 */
export function useRiveNumber(
  path: string,
  viewModelInstance?: UntypedViewModelInstance | null
): UseRivePropertyResult<number>;
export function useRiveNumber(
  path: string,
  viewModelInstance?: ViewModelInstance | null
): UseRivePropertyResult<number> {
  const [value, setValue, error] = useRiveProperty<
    ViewModelNumberProperty,
    number
  >(viewModelInstance, path, getNumberProperty);
  return { value, setValue, error };
}
