import type {
  ViewModelInstance,
  ViewModelNumberProperty,
  ViewModelStringProperty,
  ViewModelBooleanProperty,
  ViewModelColorProperty,
  ViewModelTriggerProperty,
  ViewModelEnumProperty,
  ViewModelImageProperty,
  ViewModelListProperty,
} from '../specs/ViewModel.nitro';
import type { RiveFileSource, RiveFileSchema, SchemaOf } from './TypedRiveFile';

/**
 * `true` when `T` is the plain {@link RiveFileSchema}, with no names from a
 * generated schema.
 */
// Every path and name constraint must fall back to `string` in that case,
// never to `never`: files without a generated schema still work at runtime,
// so they must keep compiling.
export type IsBaseSchema<T extends RiveFileSchema> =
  string extends Extract<keyof T['viewModels'], string> ? true : false;

/**
 * The values of the enum a schema property kind names, like `"enum:Pets"`, as
 * a union. An enum the schema doesn't have gives `never`. An enum with no
 * values, or a plain `"enum"`, gives `string`.
 */
export type EnumValuesOf<T extends RiveFileSchema, S extends string> =
  IsBaseSchema<T> extends true
    ? string
    : string extends S
      ? string
      : S extends `enum:${infer Ref}`
        ? Ref extends Extract<keyof T['enums'], string>
          ? [T['enums'][Ref]] extends [never]
            ? string
            : T['enums'][Ref]
          : never
        : S extends 'enum'
          ? string
          : never;

/**
 * The values of an enum in a file, as a union:
 * `EnumValues<typeof rewardsRiv, 'Item_Selection'>` is `'Coin' | 'Gem'`.
 * These are the values' keys, not their display labels.
 */
export type EnumValues<
  T extends RiveFileSchema | RiveFileSource,
  Name extends Extract<keyof SchemaOf<T>['enums'], string>,
> = SchemaOf<T>['enums'][Name];

/**
 * An enum property whose values are checked against the file's schema: it
 * only takes and returns the enum's values.
 */
export interface TypedViewModelEnumProperty<Values extends string = string>
  extends Omit<
    ViewModelEnumProperty,
    'value' | 'getValueAsync' | 'set' | 'setValueAsync' | 'addListener'
  > {
  /**
   * The property's value.
   *
   * @deprecated Use {@link TypedViewModelEnumProperty.getValueAsync} to read
   *   and {@link TypedViewModelEnumProperty.set} to write instead. Reading
   *   blocks the JS thread.
   */
  value: Values;
  /** Gets the property's value. */
  getValueAsync(): Promise<Values>;
  /**
   * Sets the property's value, without waiting for it to be applied.
   *
   * @param value - One of the enum's values.
   */
  set(value: Values): void;
  /**
   * Sets the property's value.
   *
   * @param value - One of the enum's values.
   * @returns A promise that resolves once the value is applied, or rejects if
   *   it can't be.
   */
  setValueAsync(value: Values): Promise<void>;
  /**
   * Listens for changes to the property's value.
   *
   * @param onChanged - Called with the new value.
   * @returns A function that removes the listener.
   */
  addListener(onChanged: (value: Values) => void): () => void;
}

/**
 * The names of a view model's properties of one kind, as a union. Kind
 * `"enum"` matches every enum property. Without a generated schema, it's
 * `string`.
 */
export type VMPropsOfKind<
  VM extends Record<string, string>,
  Kind extends string,
> =
  string extends Extract<keyof VM, string>
    ? string
    : {
        [K in keyof VM]: Kind extends 'enum'
          ? VM[K] extends 'enum' | `enum:${string}`
            ? K
            : never
          : VM[K] extends Kind
            ? K
            : never;
      }[keyof VM] &
        string;

/** The view model name in a schema kind like `"viewModel:SomeName"`. */
export type VMRefName<TypeStr extends string> = string extends TypeStr
  ? string
  : TypeStr extends `viewModel:${infer Name}`
    ? Name
    : never;

/** The names of a view model's nested view model properties, as a union. */
export type VMRefPropNames<VM extends Record<string, string>> =
  string extends Extract<keyof VM, string>
    ? string
    : {
        [K in keyof VM]: VM[K] extends `viewModel:${string}` ? K : never;
      }[keyof VM] &
        string;

/** The name of the view model a nested view model property holds. */
type VMRefNameResolved<
  T extends RiveFileSchema,
  VMName extends keyof T['viewModels'] & string,
  P extends keyof T['viewModels'][VMName],
> = VMRefName<T['viewModels'][VMName][P] & string> &
  Extract<keyof T['viewModels'], string>;

/**
 * Nesting depth for path recursion. Capped so that cyclic ViewModel reference
 * graphs (A → B → A) terminate; 2 extra hops covers paths like 'a/b/leaf'.
 */
type NestDepth = 0 | 1 | 2;
type PrevDepth = { 0: 0; 1: 0; 2: 1 };

type NestedPathsOfKind<
  T extends RiveFileSchema,
  VMName extends keyof T['viewModels'] & string,
  Kind extends string,
  Depth extends NestDepth,
> = Depth extends 0
  ? never
  : {
      [P in VMRefPropNames<
        T['viewModels'][VMName]
      >]: `${P}/${PathsOfKind<T, VMRefNameResolved<T, VMName, P & keyof T['viewModels'][VMName]>, Kind, PrevDepth[Depth]>}`;
    }[VMRefPropNames<T['viewModels'][VMName]>];

/**
 * The paths of a view model's properties of one kind, as a union, including
 * paths into nested view models up to two levels deep: `'Price_Value'`,
 * `'Coin/Item_Value'`, `'Coin/Property_Of_Item/Item_Selection'`. Deeper paths
 * need a cast. Without a generated schema, it's `string`.
 */
export type PathsOfKind<
  T extends RiveFileSchema,
  VMName extends keyof T['viewModels'] & string,
  Kind extends string,
  Depth extends NestDepth = 2,
> =
  IsBaseSchema<T> extends true
    ? string
    :
        | VMPropsOfKind<T['viewModels'][VMName], Kind>
        | NestedPathsOfKind<T, VMName, Kind, Depth>;

/**
 * The schema kind of the property at a path, like `'number'` or
 * `'enum:Item_Selection'`. Without a generated schema, it's `string`.
 */
export type PropTypeAtPath<
  T extends RiveFileSchema,
  VMName extends keyof T['viewModels'] & string,
  P extends string,
> =
  IsBaseSchema<T> extends true
    ? string
    : P extends `${infer Head}/${infer Rest}`
      ? Head extends VMRefPropNames<T['viewModels'][VMName]>
        ? PropTypeAtPath<
            T,
            VMRefNameResolved<T, VMName, Head & keyof T['viewModels'][VMName]>,
            Rest
          >
        : never
      : P extends keyof T['viewModels'][VMName] & string
        ? T['viewModels'][VMName][P] & string
        : never;

/**
 * A {@link ViewModelInstance} checked against the file's schema: property
 * getters only accept paths to properties of that kind, direct or nested like
 * `'Coin/Item_Value'`, and nested instances are typed too. List items aren't
 * typed, because the schema can't say which view model each item is.
 *
 * Get one from `useViewModelInstance` with a typed file and a
 * `viewModelName`.
 */
export interface TypedViewModelInstance<
  T extends RiveFileSchema,
  VMName extends keyof T['viewModels'] & string,
> extends Omit<
    ViewModelInstance,
    | 'numberProperty'
    | 'stringProperty'
    | 'booleanProperty'
    | 'colorProperty'
    | 'triggerProperty'
    | 'enumProperty'
    | 'imageProperty'
    | 'listProperty'
    | 'viewModel'
    | 'viewModelAsync'
  > {
  /**
   * Gets a number property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  numberProperty(
    path: PathsOfKind<T, VMName, 'number'>
  ): ViewModelNumberProperty | undefined;

  /**
   * Gets a string property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  stringProperty(
    path: PathsOfKind<T, VMName, 'string'>
  ): ViewModelStringProperty | undefined;

  /**
   * Gets a boolean property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  booleanProperty(
    path: PathsOfKind<T, VMName, 'boolean'>
  ): ViewModelBooleanProperty | undefined;

  /**
   * Gets a color property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  colorProperty(
    path: PathsOfKind<T, VMName, 'color'>
  ): ViewModelColorProperty | undefined;

  /**
   * Gets a trigger property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  triggerProperty(
    path: PathsOfKind<T, VMName, 'trigger'>
  ): ViewModelTriggerProperty | undefined;

  /**
   * Gets an enum property that only takes and returns the enum's values.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  enumProperty<P extends PathsOfKind<T, VMName, 'enum'>>(
    path: P
  ):
    | TypedViewModelEnumProperty<EnumValuesOf<T, PropTypeAtPath<T, VMName, P>>>
    | undefined;

  /**
   * Gets an image property.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  imageProperty(
    path: PathsOfKind<T, VMName, 'assetImage'>
  ): ViewModelImageProperty | undefined;

  /**
   * Gets a list property. Its items aren't typed.
   *
   * @param path - The property's path, with `/` between nested view models.
   */
  listProperty(
    path: PathsOfKind<T, VMName, 'list'>
  ): ViewModelListProperty | undefined;

  /**
   * Gets a nested view model instance, typed to its view model.
   *
   * @param path - The nested view model property's name.
   * @deprecated Use {@link TypedViewModelInstance.viewModelAsync} instead.
   */
  viewModel<P extends VMRefPropNames<T['viewModels'][VMName]>>(
    path: P
  ):
    | TypedViewModelInstance<
        T,
        VMRefName<T['viewModels'][VMName][P]> & keyof T['viewModels'] & string
      >
    | undefined;

  /**
   * Gets a nested view model instance, typed to its view model.
   *
   * @param path - The nested view model property's name.
   * @returns The instance, or `undefined` if there's none at that path.
   */
  viewModelAsync<P extends VMRefPropNames<T['viewModels'][VMName]>>(
    path: P
  ): Promise<
    | TypedViewModelInstance<
        T,
        VMRefName<T['viewModels'][VMName][P]> & keyof T['viewModels'] & string
      >
    | undefined
  >;

  /**
   * Keeps typed instances from matching the hooks' untyped overloads. It never
   * exists at runtime.
   */
  readonly __vmBrand: [T, VMName];
}

/**
 * A {@link ViewModelInstance} with no schema. The hooks' untyped overloads
 * take it, so a typed instance always picks a typed overload.
 */
export type UntypedViewModelInstance = ViewModelInstance & {
  __vmBrand?: never;
};

/**
 * The {@link TypedViewModelInstance} type for a view model in a typed `.riv`
 * import.
 *
 * @example
 * ```ts
 * import rewardsRiv from './rewards.riv';
 * type RewardsInstance = TypedViewModelOf<typeof rewardsRiv, 'Rewards'>;
 * ```
 */
export type TypedViewModelOf<
  T extends RiveFileSchema | RiveFileSource,
  VMName extends Extract<keyof SchemaOf<T>['viewModels'], string>,
> = TypedViewModelInstance<SchemaOf<T>, VMName>;
