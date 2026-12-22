import {
  type ViewModelInstance,
  type ViewModelStringProperty,
} from '../specs/ViewModel.nitro';
import type { UseRivePropertyResult } from '../types';
import { useRiveProperty } from './useRiveProperty';
import type {
  PathsOfKind,
  TypedViewModelInstance,
  UntypedViewModelInstance,
} from '../core/TypedViewModelInstance';
import type { RiveFileSchema } from '../core/TypedRiveFile';

const getStringProperty = (vmi: ViewModelInstance, p: string) =>
  vmi.stringProperty(p);

/**
 * Reads and sets a string property of a view model instance, re-rendering
 * when its value changes. With a typed instance, only paths to string
 * properties are accepted.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"title"` or `"card/title"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The value, `undefined` until it's read, a setter, and an error if
 *   the property isn't found.
 */
export function useRiveString<
  T extends RiveFileSchema,
  N extends Extract<keyof T['viewModels'], string>,
>(
  path: PathsOfKind<T, N, 'string'>,
  viewModelInstance?: TypedViewModelInstance<T, N> | null
): UseRivePropertyResult<string>;
/**
 * Reads and sets a string property of a view model instance, re-rendering
 * when its value changes.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"title"` or `"card/title"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The value, `undefined` until it's read, a setter, and an error if
 *   the property isn't found.
 */
export function useRiveString(
  path: string,
  viewModelInstance?: UntypedViewModelInstance | null
): UseRivePropertyResult<string>;
export function useRiveString(
  path: string,
  viewModelInstance?: ViewModelInstance | null
): UseRivePropertyResult<string> {
  const [value, setValue, error] = useRiveProperty<
    ViewModelStringProperty,
    string
  >(viewModelInstance, path, getStringProperty);
  return { value, setValue, error };
}
