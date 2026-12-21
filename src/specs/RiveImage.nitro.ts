import type { HybridObject } from 'react-native-nitro-modules';

/**
 * An image loaded with `RiveImages`, to supply as a referenced asset or to
 * set on an image property of a view model instance. It holds the encoded
 * bytes, and is decoded when it's used.
 */
export interface RiveImage
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {
  /** The size of the encoded image, in bytes. */
  readonly byteSize: number;
}

/**
 * Loads images for Rive. Use it through `RiveImages`.
 */
export interface RiveImageFactory
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {
  /**
   * Loads an image from a URL.
   *
   * @param url - An `http`, `https` or `file://` URL.
   */
  loadFromURLAsync(url: string): Promise<RiveImage>;

  /**
   * Loads an image bundled with the app.
   *
   * @param resource - The file name with its extension, like `"image.png"`.
   */
  loadFromResourceAsync(resource: string): Promise<RiveImage>;

  /**
   * Loads an image from its encoded bytes.
   *
   * @param bytes - The contents of the image file, like a PNG or JPEG.
   */
  loadFromBytesAsync(bytes: ArrayBuffer): Promise<RiveImage>;
}
