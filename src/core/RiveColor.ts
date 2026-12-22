/* eslint-disable no-bitwise */

/**
 * A color for a color property, with red, green, blue and alpha channels from
 * `0` to `255`.
 */
export class RiveColor {
  /**
   * Makes a color from its channels.
   *
   * @param r - Red, from `0` to `255`.
   * @param g - Green, from `0` to `255`.
   * @param b - Blue, from `0` to `255`.
   * @param a - Alpha, from `0` (transparent) to `255` (opaque).
   */
  constructor(
    public readonly r: number,
    public readonly g: number,
    public readonly b: number,
    public readonly a: number
  ) {}

  /**
   * Checks whether another color has the same channels.
   *
   * @param other - The color to compare with.
   * @returns Whether all four channels match. `false` for `undefined`.
   */
  equals(other: RiveColor | undefined): boolean {
    if (!other) return false;
    return (
      this.r === other.r &&
      this.g === other.g &&
      this.b === other.b &&
      this.a === other.a
    );
  }

  /**
   * Makes a color from a hex string, `#RRGGBB` or `#RRGGBBAA`. The `#` is
   * optional.
   *
   * @param color - The hex string: `"#FF0000"` or `"#FF000080"`.
   * @returns The color. For a string that isn't valid hex, it logs a warning
   *   and returns opaque black.
   */
  static fromHexString(color: string): RiveColor {
    const hex = color.replace(/^#/, '');

    const isValidHex = /^[0-9A-Fa-f]{6}([0-9A-Fa-f]{2})?$/.test(hex);
    if (!isValidHex) {
      console.warn(`Rive invalid hex color: ${color}`);
      return new RiveColor(0, 0, 0, 255);
    }

    let r = parseInt(hex.slice(0, 2), 16),
      g = parseInt(hex.slice(2, 4), 16),
      b = parseInt(hex.slice(4, 6), 16),
      a = 255;

    // Optionally parse alpha channel if present
    if (hex.length === 8) {
      a = parseInt(hex.slice(6, 8), 16);
    }

    return new RiveColor(r, g, b, a);
  }

  /**
   * Makes a color from a number in `0xAARRGGBB` form, as color properties
   * hold them.
   *
   * @param colorValue - The color: `0xFFFF0000` is opaque red.
   */
  static fromInt(colorValue: number): RiveColor {
    const a = (colorValue >> 24) & 0xff;
    const r = (colorValue >> 16) & 0xff;
    const g = (colorValue >> 8) & 0xff;
    const b = colorValue & 0xff;
    return new RiveColor(r, g, b, a);
  }

  /**
   * Converts the color to a number in `0xAARRGGBB` form, to set on a color
   * property.
   *
   * @returns The color as a signed 32-bit integer, so an alpha of `128` or
   *   more gives a negative number. Use `toInt() >>> 0` for the unsigned
   *   value.
   */
  toInt(): number {
    return (
      ((this.a & 0xff) << 24) |
      ((this.r & 0xff) << 16) |
      ((this.g & 0xff) << 8) |
      (this.b & 0xff)
    );
  }
}
