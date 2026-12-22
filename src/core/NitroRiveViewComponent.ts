import {
  getHostComponent,
  type ReactNativeView,
} from 'react-native-nitro-modules';
import type {
  RiveViewMethods,
  RiveViewTSMethods,
  RiveViewProps as NativeRiveViewProps,
} from '../specs/RiveView.nitro';
import RiveViewConfig from '../../nitrogen/generated/shared/json/RiveViewConfig.json';

/**
 * The native Rive view, without `RiveView`'s typed names, default error
 * logging and cleanup on unmount. Use `RiveView` unless you need the native
 * component itself.
 */
export const NitroRiveView = getHostComponent<
  NativeRiveViewProps,
  RiveViewMethods
>('RiveView', () => RiveViewConfig) as ReactNativeView<
  NativeRiveViewProps,
  RiveViewTSMethods
>;
