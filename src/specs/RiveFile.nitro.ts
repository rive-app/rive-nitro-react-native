import type { HybridObject } from 'react-native-nitro-modules';
import type { ViewModel } from './ViewModel.nitro';
import type { ArtboardBy } from './ArtboardBy';
import type { RiveImage } from './RiveImage.nitro';
import type { BindableArtboard } from './BindableArtboard.nitro';

/** An enum defined in a Rive file, with its values. */
export interface RiveEnumDefinition {
  /** The enum's name, as set in the Rive editor: `"Status"`. */
  readonly name: string;
  /** The enum's values, in order: `["Active", "Inactive"]`. */
  readonly values: string[];
}

/**
 * The kind of a referenced asset. Set it on each referenced asset you supply.
 * The new runtimes can't tell an asset's kind when the file loads, so without
 * it they guess from the file extension and contents. That guessing is
 * deprecated and may be removed in a future version.
 */
export type RiveAssetType = 'image' | 'font' | 'audio';

/**
 * A referenced asset with its source resolved, as `RiveFileFactory` takes it.
 * Set one source field, or `image`.
 */
export type ResolvedReferencedAsset = {
  /** A URL to fetch the asset from. */
  sourceUrl?: string;
  /** The file name of an asset bundled with the app. */
  sourceAsset?: string;
  /**
   * A Metro asset, resolved with `Image.resolveAssetSource`: a URL on iOS, a
   * URL or resource name on Android.
   */
  sourceAssetId?: string;
  /** The folder that holds `sourceAsset`. */
  path?: string;
  /** An image you've already loaded, from `RiveImages`. */
  image?: RiveImage;
  /** The kind of asset. See {@link RiveAssetType}. */
  type?: RiveAssetType;
};

/**
 * Referenced assets keyed by the asset's unique name, as the native code
 * takes them.
 */
export type ReferencedAssetsType = {
  /** The assets, keyed by unique name. */
  data?: Record<string, ResolvedReferencedAsset>;
};

/**
 * A loaded Rive file (`.riv`). Load one with `useRiveFile` or
 * `RiveFileFactory`, and show it with `RiveView`.
 */
export interface RiveFile
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {
  /**
   * The number of view models in the file.
   *
   * @deprecated Use {@link RiveFile.getViewModelNamesAsync} instead. This
   *   blocks the JS thread while it reads the file.
   */
  readonly viewModelCount?: number;
  /**
   * Gets the view model at an index.
   *
   * @param index - The view model's position in the file.
   * @deprecated Use {@link RiveFile.getViewModelNamesAsync} and
   *   {@link RiveFile.viewModelByNameAsync} instead. This blocks the JS thread
   *   while it reads the file.
   */
  viewModelByIndex(index: number): ViewModel | undefined;
  /**
   * Gets a view model by name.
   *
   * @param name - The view model's name.
   * @deprecated Use {@link RiveFile.viewModelByNameAsync} instead. This blocks
   *   the JS thread while it reads the file.
   */
  viewModelByName(name: string): ViewModel | undefined;
  /**
   * Gets the view model an artboard uses by default.
   *
   * @param artboardBy - The artboard. Leave it out for the default artboard.
   * @deprecated Use {@link RiveFile.defaultArtboardViewModelAsync} instead.
   *   This blocks the JS thread while it reads the file.
   */
  defaultArtboardViewModel(artboardBy?: ArtboardBy): ViewModel | undefined;
  /**
   * Replaces the file's referenced assets.
   *
   * Legacy backends only. The new runtimes log a warning and do nothing:
   * supply assets when you load the file instead.
   *
   * @param referencedAssets - The assets, keyed by unique name.
   */
  updateReferencedAssets(referencedAssets: ReferencedAssetsType): void;

  /**
   * The number of artboards in the file.
   *
   * @deprecated Use {@link RiveFile.getArtboardCountAsync} instead. This
   *   blocks the JS thread while it reads the file.
   */
  readonly artboardCount: number;
  /**
   * The names of the file's artboards.
   *
   * @deprecated Use {@link RiveFile.getArtboardNamesAsync} instead. This
   *   blocks the JS thread while it reads the file.
   */
  readonly artboardNames: string[];

  /** Gets the names of the file's view models. */
  getViewModelNamesAsync(): Promise<string[]>;
  /**
   * Gets a view model by name.
   *
   * @param name - The view model's name.
   * @param validate - Whether to check that the file has a view model with
   *   that name first. Without the check, an unknown name returns a view model
   *   whose calls fail later. Defaults to `true`. New runtimes only: the
   *   legacy backends ignore it and always check.
   * @returns The view model, or `undefined` if the file has none with that
   *   name and the name was checked.
   */
  viewModelByNameAsync(
    name: string,
    validate?: boolean
  ): Promise<ViewModel | undefined>;
  /**
   * Gets the view model an artboard uses by default.
   *
   * @param artboardBy - The artboard, from `ArtboardByName` or
   *   `ArtboardByIndex`. Leave it out for the default artboard.
   * @returns The view model, or `undefined` if the artboard has none.
   */
  defaultArtboardViewModelAsync(
    artboardBy?: ArtboardBy
  ): Promise<ViewModel | undefined>;
  /** Gets the number of artboards in the file. */
  getArtboardCountAsync(): Promise<number>;
  /** Gets the names of the file's artboards. */
  getArtboardNamesAsync(): Promise<string[]>;
  /**
   * Gets an artboard to assign to an artboard property of a view model
   * instance.
   *
   * The legacy iOS backend throws if the file has no artboard with that name.
   * The new runtimes don't check the name here.
   *
   * @param name - The artboard's name.
   * @see {@link https://rive.app/docs/runtimes/data-binding}
   */
  getBindableArtboard(name: string): BindableArtboard;

  /**
   * Gets the enums defined in the file, with their values.
   *
   * The legacy iOS backend doesn't support it and rejects.
   */
  getEnums(): Promise<RiveEnumDefinition[]>;
}

/**
 * Loads Rive files natively. The public API is the `RiveFileFactory`
 * namespace.
 *
 * @internal
 */
export interface RiveFileFactory
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {
  /**
   * Which runtime is in use: `"experimental"` for the new runtime. For
   * internal testing. It will be removed with the legacy runtime.
   *
   * @internal
   */
  readonly backend: string;
  /** Loads a file from a URL. */
  fromURL(
    url: string,
    loadCdn: boolean,
    referencedAssets?: ReferencedAssetsType
  ): Promise<RiveFile>;
  /** Loads a file from a local `file://` URL. */
  fromFileURL(
    fileURL: string,
    loadCdn: boolean,
    referencedAssets?: ReferencedAssetsType
  ): Promise<RiveFile>;
  /** Loads a file bundled with the app, by resource name. */
  fromResource(
    resource: string,
    loadCdn: boolean,
    referencedAssets?: ReferencedAssetsType
  ): Promise<RiveFile>;
  /** Loads a file from its bytes. */
  fromBytes(
    bytes: ArrayBuffer,
    loadCdn: boolean,
    referencedAssets?: ReferencedAssetsType
  ): Promise<RiveFile>;
}
