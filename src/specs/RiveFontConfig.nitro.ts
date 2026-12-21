import type { HybridObject } from 'react-native-nitro-modules';

/**
 * A font to use as a fallback, from `RiveFonts.loadFont` or
 * `RiveFonts.systemFallback`.
 */
export interface FallbackFont
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {}

/**
 * Sets fallback fonts natively. Use it through `RiveFonts`.
 *
 * @internal
 */
export interface RiveFontConfig
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {
  loadFontFromURL(url: string): Promise<FallbackFont>;
  loadFontFromResource(resource: string): FallbackFont;
  loadFontFromBytes(bytes: ArrayBuffer): FallbackFont;
  loadFontByName(name: string): FallbackFont;
  getSystemDefaultFont(): FallbackFont;
  setFontsForWeight(weight: number, fonts: FallbackFont[]): void;
  applyFallbackFonts(): Promise<void>;
  clearFallbackFonts(): Promise<void>;
}
