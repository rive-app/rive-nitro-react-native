import { NitroModules } from 'react-native-nitro-modules';
import { Image } from 'react-native';
import type {
  RiveFontConfig,
  FallbackFont,
} from '../specs/RiveFontConfig.nitro';

const RiveFontConfigInternal =
  NitroModules.createHybridObject<RiveFontConfig>('RiveFontConfig');

/**
 * Where to load a font from:
 *
 * - A Metro asset: `require('./Font.ttf')`. Add `ttf` (or `otf`) to Metro's
 *   asset extensions first.
 * - `{ uri }`, with an `http`, `https` or `file://` URL, or a resource name.
 * - A string: an `http`, `https` or `file://` URL, or the name of a font file
 *   bundled with the app, like `"kanit_regular.ttf"`.
 * - `{ name }`, with the name of a font installed on the device, like
 *   `"Arial"`.
 * - An `ArrayBuffer` with the font file's bytes (TTF or OTF).
 */
export type FontSource =
  | number
  | {
      /** An `http`, `https` or `file://` URL, or a resource name. */
      uri: string;
    }
  | {
      /** The name of a font installed on the device. */
      name: string;
    }
  | string
  | ArrayBuffer;

/**
 * A font weight from 100 to 900, like `400` or `700`, or `"default"` for the
 * fonts to use when no list matches the weight.
 */
export type FontWeight = number | 'default';

/** Fallback fonts keyed by weight, each list in the order to try them. */
export type FallbackFontMap = Partial<Record<FontWeight, FallbackFont[]>>;

const DEFAULT_WEIGHT = 0;

function resolveWeight(key: string): number {
  return key === 'default' ? DEFAULT_WEIGHT : Number(key);
}

/**
 * Sets the fallback fonts Rive uses for characters a text run's own font
 * doesn't have, like emoji or other scripts. The setting is global: it
 * applies to every Rive view in the app.
 *
 * @example
 * ```ts
 * const notoSans = await RiveFonts.loadFont(require('./NotoSans.ttf'));
 * await RiveFonts.setFallbackFonts({
 *   default: [notoSans, RiveFonts.systemFallback()],
 * });
 * ```
 */
export namespace RiveFonts {
  /**
   * Loads a font to use as a fallback font.
   *
   * @param source - Where to load the font from. See {@link FontSource}.
   * @throws If the font can't be found or decoded.
   */
  export async function loadFont(source: FontSource): Promise<FallbackFont> {
    if (source instanceof ArrayBuffer) {
      return RiveFontConfigInternal.loadFontFromBytes(source);
    }

    if (typeof source === 'number') {
      const resolved = Image.resolveAssetSource(source);
      if (!resolved?.uri) {
        throw new Error(
          `Invalid font asset: could not resolve require() ID ${source}. Ensure 'ttf' is in metro.config.js assetExts.`
        );
      }
      return loadFontByURI(resolved.uri);
    }

    if (typeof source === 'object' && 'name' in source) {
      return RiveFontConfigInternal.loadFontByName(source.name);
    }

    if (typeof source === 'object' && 'uri' in source) {
      return loadFontByURI(source.uri);
    }

    if (typeof source === 'string') {
      if (/^https?:\/\//.test(source) || /^file:\/\//.test(source)) {
        return RiveFontConfigInternal.loadFontFromURL(source);
      }
      return RiveFontConfigInternal.loadFontFromResource(source);
    }

    throw new Error(`Invalid font source: ${String(source)}`);
  }

  /** Gets the platform's own fallback font, to add to a fallback list. */
  export function systemFallback(): FallbackFont {
    return RiveFontConfigInternal.getSystemDefaultFont();
  }

  /**
   * Sets the fallback fonts for each weight. Text uses the list for its
   * weight, or the `default` list when there's none for it. Weights you leave
   * out keep the lists from earlier calls.
   *
   * @param fontsByWeight - The fallback fonts, keyed by weight.
   */
  export async function setFallbackFonts(
    fontsByWeight: FallbackFontMap
  ): Promise<void> {
    for (const [key, fonts] of Object.entries(fontsByWeight)) {
      if (fonts) {
        RiveFontConfigInternal.setFontsForWeight(resolveWeight(key), fonts);
      }
    }
    await RiveFontConfigInternal.applyFallbackFonts();
  }

  /**
   * Removes the fallback fonts you set, going back to the platform's own
   * fallback font.
   */
  export async function clearFallbackFonts(): Promise<void> {
    return RiveFontConfigInternal.clearFallbackFonts();
  }
}

function loadFontByURI(uri: string): Promise<FallbackFont> | FallbackFont {
  if (/^https?:\/\//.test(uri) || /^file:\/\//.test(uri)) {
    return RiveFontConfigInternal.loadFontFromURL(uri);
  }
  return RiveFontConfigInternal.loadFontFromResource(uri);
}
