import { NitroModules } from 'react-native-nitro-modules';
import type { RiveImageFactory } from '../specs/RiveImage.nitro';

/**
 * Loads images to supply as referenced assets or to set on image properties.
 *
 * @example
 * ```ts
 * const image = await RiveImages.loadFromURLAsync('https://example.com/a.png');
 * ```
 */
export const RiveImages =
  NitroModules.createHybridObject<RiveImageFactory>('RiveImageFactory');
