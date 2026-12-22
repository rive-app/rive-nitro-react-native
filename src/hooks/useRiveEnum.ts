import {
  type ViewModelEnumProperty,
  type ViewModelInstance,
} from '../specs/ViewModel.nitro';
import type { UseRivePropertyResult } from '../types';
import type { RiveFileSchema } from '../core/TypedRiveFile';
import {
  type EnumValuesOf,
  type PathsOfKind,
  type PropTypeAtPath,
  type TypedViewModelInstance,
  type UntypedViewModelInstance,
} from '../core/TypedViewModelInstance';
import { useRiveProperty } from './useRiveProperty';

const getEnumProperty = (vmi: ViewModelInstance, p: string) =>
  vmi.enumProperty(p);

/**
 * Reads and sets an enum property of a view model instance, re-rendering
 * when its value changes. With a typed instance, only paths to enum
 * properties are accepted, and the value is one of the enum's values.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"mode"` or `"settings/mode"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The value, `undefined` until it's read, a setter, and an error if
 *   the property isn't found.
 */
export function useRiveEnum<
  T extends RiveFileSchema,
  N extends Extract<keyof T['viewModels'], string>,
  P extends PathsOfKind<T, N, 'enum'>,
>(
  path: P,
  viewModelInstance?: TypedViewModelInstance<T, N> | null
): UseRivePropertyResult<EnumValuesOf<T, PropTypeAtPath<T, N, P>>>;

/**
 * Reads and sets an enum property of a view model instance, re-rendering
 * when its value changes. The value is the name of one of the enum's values.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"mode"` or `"settings/mode"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The value, `undefined` until it's read, a setter, and an error if
 *   the property isn't found.
 */
export function useRiveEnum(
  path: string,
  viewModelInstance?: UntypedViewModelInstance | null
): UseRivePropertyResult<string>;

export function useRiveEnum(
  path: string,
  viewModelInstance?: ViewModelInstance | null
): UseRivePropertyResult<string> {
  const [value, setValue, error] = useRiveProperty<
    ViewModelEnumProperty,
    string
  >(viewModelInstance, path, getEnumProperty);
  return { value, setValue, error };
}
