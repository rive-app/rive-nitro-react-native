import type { HybridObject } from 'react-native-nitro-modules';
import type { RiveImage } from './RiveImage.nitro';
import type { BindableArtboard } from './BindableArtboard.nitro';

/**
 * The kind of a view model property, as {@link ViewModelPropertyInfo.type}
 * reports it. `"assetImage"` is an image property and `"viewModel"` a nested
 * view model.
 */
export type ViewModelPropertyType =
  | 'none'
  | 'string'
  | 'number'
  | 'boolean'
  | 'color'
  | 'list'
  | 'enum'
  | 'trigger'
  | 'viewModel'
  | 'integer'
  | 'symbolListIndex'
  | 'assetImage'
  | 'artboard'
  | 'input'
  | 'any';

/** A property of a view model: its name and kind. */
export interface ViewModelPropertyInfo {
  /** The property's name, as set in the Rive editor. */
  readonly name: string;
  /** The property's kind. */
  readonly type: ViewModelPropertyType;
}

/**
 * A view model from a Rive file: the definition of a set of properties. Get
 * one from the file, then create instances of it to bind to a view.
 *
 * @see {@link https://rive.app/docs/runtimes/data-binding}
 */
export interface ViewModel
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {
  /**
   * The number of properties in the view model.
   *
   * @deprecated Use {@link ViewModel.getPropertyCountAsync} instead. This
   *   blocks the JS thread while it reads the file.
   */
  readonly propertyCount: number;
  /**
   * The number of instances of the view model in the file.
   *
   * @deprecated Use {@link ViewModel.getInstanceCountAsync} instead. This
   *   blocks the JS thread while it reads the file.
   */
  readonly instanceCount: number;
  /** The view model's name, as set in the Rive editor. */
  readonly modelName: string;
  /**
   * Gets the view model's properties, with their names and kinds.
   *
   * New runtimes only. The legacy backends always fail.
   */
  getPropertiesAsync(): Promise<ViewModelPropertyInfo[]>;
  /** Gets the number of properties in the view model. */
  getPropertyCountAsync(): Promise<number>;
  /** Gets the number of instances of the view model in the file. */
  getInstanceCountAsync(): Promise<number>;
  /**
   * Creates a copy of the instance at an index.
   *
   * @param index - The instance's position in the view model.
   * @deprecated Use {@link ViewModel.createInstanceByNameAsync} instead. This
   *   blocks the JS thread while it reads the file.
   */
  createInstanceByIndex(index: number): ViewModelInstance | undefined;
  /**
   * Creates a copy of the instance with a name.
   *
   * @param name - The instance's name.
   * @deprecated Use {@link ViewModel.createInstanceByNameAsync} instead. This
   *   blocks the JS thread while it reads the file.
   */
  createInstanceByName(name: string): ViewModelInstance | undefined;
  /**
   * Creates a copy of the default instance.
   *
   * @deprecated Use {@link ViewModel.createDefaultInstanceAsync} instead. This
   *   blocks the JS thread while it reads the file.
   */
  createDefaultInstance(): ViewModelInstance | undefined;
  /**
   * Creates a blank instance.
   *
   * @deprecated Use {@link ViewModel.createBlankInstanceAsync} instead. This
   *   blocks the JS thread while it reads the file.
   */
  createInstance(): ViewModelInstance | undefined;

  /**
   * Creates a copy of the instance with a name, as set in the Rive editor.
   * Changes to the copy don't affect other copies.
   *
   * @param name - The instance's name.
   * @returns The new instance, or `undefined` if it couldn't be created. On
   *   the new iOS runtime, an unknown name rejects instead.
   */
  createInstanceByNameAsync(
    name: string
  ): Promise<ViewModelInstance | undefined>;
  /**
   * Creates a copy of the view model's default instance, as set in the Rive
   * editor.
   *
   * @returns The new instance, or `undefined` if it couldn't be created.
   */
  createDefaultInstanceAsync(): Promise<ViewModelInstance | undefined>;
  /**
   * Creates an instance with every property at its type's default, like `0`
   * or `""`, instead of values from the Rive editor.
   *
   * @returns The new instance, or `undefined` if it couldn't be created.
   */
  createBlankInstanceAsync(): Promise<ViewModelInstance | undefined>;
}

/**
 * An instance of a {@link ViewModel}: a set of property values. Bind it to a
 * view to drive what it shows, and get its properties to read, set and
 * observe values.
 *
 * Property getters don't check the path: the lookup happens later, on the
 * runtime. A wrong path shows up when you use the property:
 * `getValueAsync()` rejects, listeners never fire, and the `useRive*` hooks
 * return an `error`. To catch typos, check
 * {@link ViewModelInstance.getPropertiesAsync}, or
 * handle the `getValueAsync()` rejection.
 *
 * @see {@link https://rive.app/docs/runtimes/data-binding}
 */
export interface ViewModelInstance
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {
  /**
   * The instance's name, as set in the Rive editor.
   *
   * Only set for instances from {@link ViewModel.createInstanceByNameAsync}
   * or `createInstanceByIndex`. Other instances, like default, blank or
   * nested ones, report `""`.
   */
  readonly instanceName: string;
  /**
   * Gets the instance's properties, with their names and kinds.
   *
   * New runtimes only. The legacy backends always fail. Rejects for instances
   * whose view model isn't known, like nested instances, list items or
   * instances from a view. Ask the {@link ViewModel} it was created from
   * instead.
   */
  getPropertiesAsync(): Promise<ViewModelPropertyInfo[]>;
  /**
   * Gets a number property.
   *
   * @param path - The property's path, with `/` between nested view models:
   *   `"speed"` or `"car/speed"`.
   */
  numberProperty(path: string): ViewModelNumberProperty | undefined;

  /**
   * Gets a string property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  stringProperty(path: string): ViewModelStringProperty | undefined;

  /**
   * Gets a boolean property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  booleanProperty(path: string): ViewModelBooleanProperty | undefined;

  /**
   * Gets a color property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  colorProperty(path: string): ViewModelColorProperty | undefined;

  /**
   * Gets an enum property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  enumProperty(path: string): ViewModelEnumProperty | undefined;

  /**
   * Gets a trigger property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  triggerProperty(path: string): ViewModelTriggerProperty | undefined;

  /**
   * Gets an image property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  imageProperty(path: string): ViewModelImageProperty | undefined;

  /**
   * Gets a list property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  listProperty(path: string): ViewModelListProperty | undefined;

  /**
   * Gets an artboard property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  artboardProperty(path: string): ViewModelArtboardProperty | undefined;

  /**
   * Gets a nested view model instance.
   *
   * @param path - The nested view model's path.
   * @deprecated Use {@link ViewModelInstance.viewModelAsync} instead.
   */
  viewModel(path: string): ViewModelInstance | undefined;
  /**
   * Gets a nested view model instance.
   *
   * @param path - The nested view model's path, with `/` between levels:
   *   `"Parent/Child"`.
   * @returns The instance, or `undefined` if there's none at that path.
   */
  viewModelAsync(path: string): Promise<ViewModelInstance | undefined>;

  /**
   * Replaces the nested view model instance at a path.
   *
   * @param path - The nested view model's path.
   * @param instance - The new instance. It must be an instance of the same
   *   view model.
   * @throws On the legacy backends, if there's no nested view model at
   *   `path`, or `instance` is of a different view model. The new iOS runtime
   *   applies the change later and doesn't report these errors. The new
   *   Android runtime doesn't support it yet: it logs a warning and does
   *   nothing.
   */
  replaceViewModel(path: string, instance: ViewModelInstance): void;
}

/** The base of all view model property types. */
export interface ViewModelProperty
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {}

/** A property whose changes you can listen for. */
export interface ObservableProperty {
  /** Removes every listener added to the property. */
  removeListeners(): void;
}

/**
 * A number property of a view model instance.
 *
 * Use `set` to change the value without waiting, and `setValueAsync` to wait
 * until it's applied. Writes are applied in order.
 */
export interface ViewModelNumberProperty
  extends ViewModelProperty,
    ObservableProperty {
  /**
   * The property's value.
   *
   * @deprecated Use {@link ViewModelNumberProperty.getValueAsync} to read and
   *   {@link ViewModelNumberProperty.set} to write instead. Reading blocks the
   *   JS thread.
   */
  value: number;
  /** Gets the property's value. */
  getValueAsync(): Promise<number>;
  /**
   * Sets the property's value, without waiting for it to be applied.
   *
   * @param value - The new value.
   */
  set(value: number): void;
  /**
   * Sets the property's value.
   *
   * @param value - The new value.
   * @returns A promise that resolves once the value is applied, or rejects if
   *   it can't be.
   */
  setValueAsync(value: number): Promise<void>;
  /**
   * Listens for changes to the property's value.
   *
   * @param onChanged - Called with the new value.
   * @returns A function that removes the listener.
   */
  addListener(onChanged: (value: number) => void): () => void;
}

/**
 * A string property of a view model instance.
 *
 * Use `set` to change the value without waiting, and `setValueAsync` to wait
 * until it's applied. Writes are applied in order.
 */
export interface ViewModelStringProperty
  extends ViewModelProperty,
    ObservableProperty {
  /**
   * The property's value.
   *
   * @deprecated Use {@link ViewModelStringProperty.getValueAsync} to read and
   *   {@link ViewModelStringProperty.set} to write instead. Reading blocks the
   *   JS thread.
   */
  value: string;
  /** Gets the property's value. */
  getValueAsync(): Promise<string>;
  /**
   * Sets the property's value, without waiting for it to be applied.
   *
   * @param value - The new value.
   */
  set(value: string): void;
  /**
   * Sets the property's value.
   *
   * @param value - The new value.
   * @returns A promise that resolves once the value is applied, or rejects if
   *   it can't be.
   */
  setValueAsync(value: string): Promise<void>;
  /**
   * Listens for changes to the property's value.
   *
   * @param onChanged - Called with the new value.
   * @returns A function that removes the listener.
   */
  addListener(onChanged: (value: string) => void): () => void;
}

/**
 * A boolean property of a view model instance.
 *
 * Use `set` to change the value without waiting, and `setValueAsync` to wait
 * until it's applied. Writes are applied in order.
 */
export interface ViewModelBooleanProperty
  extends ViewModelProperty,
    ObservableProperty {
  /**
   * The property's value.
   *
   * @deprecated Use {@link ViewModelBooleanProperty.getValueAsync} to read and
   *   {@link ViewModelBooleanProperty.set} to write instead. Reading blocks
   *   the JS thread.
   */
  value: boolean;
  /** Gets the property's value. */
  getValueAsync(): Promise<boolean>;
  /**
   * Sets the property's value, without waiting for it to be applied.
   *
   * @param value - The new value.
   */
  set(value: boolean): void;
  /**
   * Sets the property's value.
   *
   * @param value - The new value.
   * @returns A promise that resolves once the value is applied, or rejects if
   *   it can't be.
   */
  setValueAsync(value: boolean): Promise<void>;
  /**
   * Listens for changes to the property's value.
   *
   * @param onChanged - Called with the new value.
   * @returns A function that removes the listener.
   */
  addListener(onChanged: (value: boolean) => void): () => void;
}

/**
 * A color property of a view model instance. Colors are numbers in
 * `0xAARRGGBB` form: `0xFFFF0000` is opaque red. `RiveColor` converts from
 * other forms.
 *
 * Use `set` to change the value without waiting, and `setValueAsync` to wait
 * until it's applied. Writes are applied in order.
 */
export interface ViewModelColorProperty
  extends ViewModelProperty,
    ObservableProperty {
  /**
   * The property's value, as `0xAARRGGBB`.
   *
   * @deprecated Use {@link ViewModelColorProperty.getValueAsync} to read and
   *   {@link ViewModelColorProperty.set} to write instead. Reading blocks the
   *   JS thread.
   */
  value: number;
  /** Gets the property's value, as `0xAARRGGBB`. */
  getValueAsync(): Promise<number>;
  /**
   * Sets the property's value, without waiting for it to be applied.
   *
   * @param value - The new color, as `0xAARRGGBB`.
   */
  set(value: number): void;
  /**
   * Sets the property's value.
   *
   * @param value - The new color, as `0xAARRGGBB`.
   * @returns A promise that resolves once the value is applied, or rejects if
   *   it can't be.
   */
  setValueAsync(value: number): Promise<void>;
  /**
   * Listens for changes to the property's value.
   *
   * @param onChanged - Called with the new color, as `0xAARRGGBB`.
   * @returns A function that removes the listener.
   */
  addListener(onChanged: (value: number) => void): () => void;
}

/**
 * An enum property of a view model instance. Its value is the name of one of
 * the enum's values.
 *
 * Use `set` to change the value without waiting, and `setValueAsync` to wait
 * until it's applied. Writes are applied in order.
 */
export interface ViewModelEnumProperty
  extends ViewModelProperty,
    ObservableProperty {
  /**
   * The property's value.
   *
   * @deprecated Use {@link ViewModelEnumProperty.getValueAsync} to read and
   *   {@link ViewModelEnumProperty.set} to write instead. Reading blocks the
   *   JS thread.
   */
  value: string;
  /** Gets the property's value. */
  getValueAsync(): Promise<string>;
  /**
   * Sets the property's value, without waiting for it to be applied.
   *
   * @param value - The name of one of the enum's values.
   */
  set(value: string): void;
  /**
   * Sets the property's value.
   *
   * @param value - The name of one of the enum's values.
   * @returns A promise that resolves once the value is applied, or rejects if
   *   it can't be.
   */
  setValueAsync(value: string): Promise<void>;
  /**
   * Listens for changes to the property's value.
   *
   * @param onChanged - Called with the new value.
   * @returns A function that removes the listener.
   */
  addListener(onChanged: (value: string) => void): () => void;
}

/** A trigger property of a view model instance. */
export interface ViewModelTriggerProperty
  extends ViewModelProperty,
    ObservableProperty {
  /**
   * Listens for the trigger firing.
   *
   * @param onChanged - Called each time the trigger fires.
   * @returns A function that removes the listener.
   */
  addListener(onChanged: () => void): () => void;
  /** Fires the trigger. */
  trigger(): void;
}

/** An image property of a view model instance. */
export interface ViewModelImageProperty
  extends ViewModelProperty,
    ObservableProperty {
  /**
   * Sets the image, without waiting for it to be applied.
   *
   * @param image - The image, from `RiveImages`, or `undefined` to clear it.
   */
  set(image: RiveImage | undefined): void;
  /**
   * Sets the image.
   *
   * The promise doesn't wait for a draw, so the image may not be on screen
   * yet. The path isn't checked, so setting a missing property resolves too.
   * Calls are applied in order, so the last one wins.
   *
   * @param image - The image, from `RiveImages`, or `undefined` to clear it.
   * @returns A promise that resolves once the image is applied, or rejects if
   *   it can't be decoded.
   */
  setValueAsync(image: RiveImage | undefined): Promise<void>;
  /**
   * Listens for changes to the image.
   *
   * Legacy backends only. On the new runtimes the listener is never called.
   *
   * @param onChanged - Called when the image changes.
   * @returns A function that removes the listener.
   */
  addListener(onChanged: () => void): () => void;
}

/**
 * A list property of a view model instance: an ordered list of view model
 * instances.
 *
 * @see {@link https://rive.app/docs/runtimes/data-binding#lists}
 */
export interface ViewModelListProperty
  extends ViewModelProperty,
    ObservableProperty {
  /**
   * The number of instances in the list.
   *
   * @deprecated Use {@link ViewModelListProperty.getLengthAsync} instead.
   */
  readonly length: number;
  /**
   * Gets the instance at an index.
   *
   * @param index - The instance's position in the list.
   * @deprecated Use {@link ViewModelListProperty.getInstanceAtAsync} instead.
   */
  getInstanceAt(index: number): ViewModelInstance | undefined;
  /** Gets the number of instances in the list. */
  getLengthAsync(): Promise<number>;
  /**
   * Gets the instance at an index.
   *
   * @param index - The instance's position in the list.
   * @returns The instance, or `undefined` if `index` is out of range.
   */
  getInstanceAtAsync(index: number): Promise<ViewModelInstance | undefined>;
  /**
   * Adds an instance to the end of the list.
   *
   * @param instance - The instance to add.
   * @deprecated Use {@link ViewModelListProperty.addInstanceAsync} instead.
   */
  addInstance(instance: ViewModelInstance): void;
  /**
   * Inserts an instance at an index.
   *
   * @param instance - The instance to add.
   * @param index - Where to insert it.
   * @returns Whether it was inserted.
   * @deprecated Use {@link ViewModelListProperty.addInstanceAtAsync} instead.
   */
  addInstanceAt(instance: ViewModelInstance, index: number): boolean;
  /**
   * Removes an instance from the list.
   *
   * @param instance - The instance to remove.
   * @deprecated Use {@link ViewModelListProperty.removeInstanceAsync} instead.
   */
  removeInstance(instance: ViewModelInstance): void;
  /**
   * Removes the instance at an index.
   *
   * @param index - The instance's position in the list.
   * @deprecated Use {@link ViewModelListProperty.removeInstanceAtAsync}
   *   instead.
   */
  removeInstanceAt(index: number): void;
  /**
   * Swaps the instances at two indexes.
   *
   * @param index1 - The first position.
   * @param index2 - The second position.
   * @returns Whether they were swapped.
   * @deprecated Use {@link ViewModelListProperty.swapAsync} instead.
   */
  swap(index1: number, index2: number): boolean;
  /**
   * Adds an instance to the end of the list.
   *
   * @param instance - The instance to add.
   */
  addInstanceAsync(instance: ViewModelInstance): Promise<void>;
  /**
   * Inserts an instance at an index.
   *
   * @param instance - The instance to add.
   * @param index - Where to insert it.
   */
  addInstanceAtAsync(instance: ViewModelInstance, index: number): Promise<void>;
  /**
   * Removes an instance from the list.
   *
   * @param instance - The instance to remove.
   */
  removeInstanceAsync(instance: ViewModelInstance): Promise<void>;
  /**
   * Removes the instance at an index.
   *
   * @param index - The instance's position in the list.
   */
  removeInstanceAtAsync(index: number): Promise<void>;
  /**
   * Swaps the instances at two indexes.
   *
   * @param index1 - The first position.
   * @param index2 - The second position.
   */
  swapAsync(index1: number, index2: number): Promise<void>;
  /**
   * Listens for changes to the list: instances added, removed or moved.
   *
   * Legacy backends only. On the new runtimes the listener is never called.
   *
   * @param onChanged - Called when the list changes.
   * @returns A function that removes the listener.
   */
  addListener(onChanged: () => void): () => void;
}

/**
 * An artboard property of a view model instance, to change which artboard a
 * nested artboard shows. It can be set but not read.
 *
 * @see {@link https://rive.app/docs/runtimes/data-binding}
 */
export interface ViewModelArtboardProperty extends ViewModelProperty {
  /**
   * Sets the artboard.
   *
   * @param artboard - The artboard, from `RiveFile.getBindableArtboard`, or
   *   `undefined` to clear it.
   */
  set(artboard: BindableArtboard | undefined): void;
}
