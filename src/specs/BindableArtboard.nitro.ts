import type { HybridObject } from 'react-native-nitro-modules';

/**
 * An artboard to assign to an artboard property
 * (`ViewModelArtboardProperty`), to change which artboard a nested artboard
 * shows. Get one from `RiveFile.getBindableArtboard`.
 *
 * @see {@link https://rive.app/docs/runtimes/data-binding}
 */
export interface BindableArtboard
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {
  /** The artboard's name. */
  readonly artboardName: string;
}
