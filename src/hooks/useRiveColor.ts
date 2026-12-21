import { useCallback } from 'react';
import type {
  ViewModelColorProperty,
  ViewModelInstance,
} from '../specs/ViewModel.nitro';
import { useRiveProperty } from './useRiveProperty';
import { RiveColor } from '../core/RiveColor';
import type {
  PathsOfKind,
  TypedViewModelInstance,
  UntypedViewModelInstance,
} from '../core/TypedViewModelInstance';
import type { RiveFileSchema } from '../core/TypedRiveFile';

const getColorProperty = (vmi: ViewModelInstance, p: string) =>
  vmi.colorProperty(p);

/** What {@link useRiveColor} returns. */
export interface UseRiveColorResult {
  /** The property's color, or `undefined` until it's read. */
  value: RiveColor | undefined;
  /**
   * Sets the property's color, from a {@link RiveColor} or a hex string like
   * `"#FF0000"` or `"#FF000080"`.
   */
  setValue: (value: RiveColor | string) => void;
  /** The error if the property isn't found, or `null`. */
  error: Error | null;
}

/**
 * Reads and sets a color property of a view model instance, re-rendering
 * when its value changes. With a typed instance, only paths to color
 * properties are accepted.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"tint"` or `"button/tint"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The color as a {@link RiveColor}, a setter that also takes a hex
 *   string, and an error if the property isn't found.
 */
export function useRiveColor<
  T extends RiveFileSchema,
  N extends Extract<keyof T['viewModels'], string>,
>(
  path: PathsOfKind<T, N, 'color'>,
  viewModelInstance?: TypedViewModelInstance<T, N> | null
): UseRiveColorResult;
/**
 * Reads and sets a color property of a view model instance, re-rendering
 * when its value changes.
 *
 * @param path - The property's path, with `/` between nested view models:
 *   `"tint"` or `"button/tint"`.
 * @param viewModelInstance - The instance that holds the property. Can be
 *   `null` or `undefined` while it loads.
 * @returns The color as a {@link RiveColor}, a setter that also takes a hex
 *   string, and an error if the property isn't found.
 */
export function useRiveColor(
  path: string,
  viewModelInstance?: UntypedViewModelInstance | null
): UseRiveColorResult;
export function useRiveColor(
  path: string,
  viewModelInstance?: ViewModelInstance | null
): UseRiveColorResult {
  const [rawValue, setRawValue, error] = useRiveProperty<
    ViewModelColorProperty,
    number
  >(viewModelInstance, path, getColorProperty);

  const value =
    rawValue !== undefined ? RiveColor.fromInt(rawValue) : undefined;

  const setValue = useCallback(
    (newValue: RiveColor | string) => {
      const color =
        typeof newValue === 'string'
          ? RiveColor.fromHexString(newValue)
          : newValue;
      setRawValue(color.toInt());
    },
    [setRawValue]
  );

  return { value, setValue, error };
}
