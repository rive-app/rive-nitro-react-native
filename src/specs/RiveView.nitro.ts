import type {
  HybridView,
  HybridViewProps,
  HybridViewMethods,
} from 'react-native-nitro-modules';
import type { RiveFile } from './RiveFile.nitro';
import { Fit } from '../core/Fit';
import { Semantics } from '../core/Semantics';
import type { ViewModelInstance } from './ViewModel.nitro';
import type { Alignment } from '../core/Alignment';
import type { UnifiedRiveEvent, RiveEvent } from '../core/Events';
import type { RiveError } from '../core/Errors';

/** How a Rive view picks a view model instance to bind. */
export enum DataBindMode {
  /**
   * Binds the default instance of the artboard's view model, if it has one.
   */
  Auto,
  /** Binds nothing. */
  None,
}

/** Picks the view model instance to bind by its name. */
export interface DataBindByName {
  /** The name of the view model instance, as set in the Rive editor. */
  byName: string;
}

/**
 * A range of frame rates for the render loop. The system picks a rate between
 * `minimum` and `maximum`, and tries for `preferred`.
 *
 * On iOS this maps to `CAFrameRateRange`. Android uses it as a cap, at
 * `preferred`, or `maximum` when `preferred` isn't set.
 */
export interface FrameRateRange {
  /** The lowest acceptable frame rate, in frames per second. */
  minimum: number;
  /** The highest acceptable frame rate, in frames per second. */
  maximum: number;
  /** The frame rate to aim for, in frames per second. */
  preferred?: number;
}

/**
 * The props of the native Rive view. Most apps use the `RiveView` component,
 * whose props add type checking for artboard and state machine names.
 *
 * Changing `file`, `artboardName`, `stateMachineName` or `autoPlay` reloads
 * the view. The other props apply without a reload, except `dataBind` on the
 * new iOS runtime: changing it to a {@link DataBindMode} or a
 * {@link DataBindByName} reloads the view there too.
 */
export interface RiveViewProps extends HybridViewProps {
  /**
   * The name of the artboard to show. Leave it out for the file's default
   * artboard.
   */
  artboardName?: string;
  /**
   * The name of the state machine to play. Leave it out for the artboard's
   * default state machine.
   */
  stateMachineName?: string;
  /**
   * Whether to start playing when the view loads.
   *
   * @defaultValue true
   */
  autoPlay?: boolean;
  /** The Rive file to show. */
  file: RiveFile;
  /**
   * Where to place the artboard in the view when they're not the same size.
   * Has no effect with `Fit.Fill` or `Fit.Layout`.
   *
   * @defaultValue `Alignment.Center`
   */
  alignment?: Alignment;
  /**
   * How to size the artboard to the view.
   *
   * @defaultValue `Fit.Contain`
   */
  fit?: Fit;
  /**
   * How much to scale the artboard with `Fit.Layout`. Ignored with other fits.
   * Leave it out to use the screen's pixel density.
   */
  layoutScaleFactor?: number;
  /**
   * The frame rate to render at. A number caps rendering at that many frames
   * per second. A {@link FrameRateRange} gives the system a range to pick
   * from.
   *
   * Use it to save CPU and battery on long-running loops that don't need the
   * display's full refresh rate, like a loader on a 120 Hz screen. It limits
   * how many frames are drawn, not how fast the animation plays: playback
   * still advances by the real time between frames.
   *
   * New runtimes only. The legacy backends ignore it. Leave it out to render
   * at the display's refresh rate.
   *
   * @see {@link https://rive.app/docs/runtimes/apple/apple#frame-rate}
   */
  frameRate?: number | FrameRateRange;
  /**
   * Whether playback is paused. Setting it back to `false` resumes playback,
   * unless {@link RiveViewMethods.pause} paused it too. Listeners and triggers
   * on the view don't fire while it's paused.
   *
   * New runtimes only. The legacy backends ignore it.
   */
  paused?: boolean;
  /**
   * Whether to expose the accessibility semantics authored in the Rive editor
   * to the screen reader (VoiceOver).
   *
   * New iOS runtime only. Android and the legacy backends ignore it.
   *
   * @defaultValue `Semantics.Off`
   * @see {@link https://rive.app/docs/runtimes/apple/semantics}
   */
  semantics?: Semantics;
  /**
   * The view model instance to bind to the state machine: an instance, a
   * {@link DataBindMode}, or a {@link DataBindByName} to pick an instance of
   * the artboard's view model by name.
   *
   * On the new iOS runtime, changing it to a mode or a name reloads the view,
   * which restarts playback. Changing it to an instance binds it in place.
   *
   * @defaultValue `DataBindMode.Auto`
   */
  dataBind?: ViewModelInstance | DataBindMode | DataBindByName;
  /** Called when the view fails to load or update. */
  onError: (error: RiveError) => void;
}

/**
 * The methods of a Rive view, called through its ref (`RiveViewRef`).
 */
export interface RiveViewMethods extends HybridViewMethods {
  /**
   * Waits until the view has loaded its artboard and state machine.
   *
   * @returns `true` once the view is ready. On the new runtimes it's `false`
   *   if the view is removed first, and on the new iOS runtime also if
   *   loading fails. On the legacy backends it only resolves once the view is
   *   ready, so it may never resolve if the view is removed or fails to load.
   */
  awaitViewReady(): Promise<boolean>;
  /**
   * Binds a view model instance to the view's state machine, replacing the
   * bound one.
   *
   * Only the new iOS runtime keeps a call made before the view loads and
   * binds once it has. The legacy backends drop it. On the new Android
   * runtime the view records the instance but doesn't bind it to the state
   * machine. To bind before the view loads, or on Android, use the `dataBind`
   * prop.
   *
   * @param viewModelInstance - The instance to bind.
   */
  bindViewModelInstance(viewModelInstance: ViewModelInstance): void;
  /**
   * Gets the view model instance bound to the view.
   *
   * @returns The bound instance, or `undefined` if none is bound.
   */
  getViewModelInstance(): ViewModelInstance | undefined;
  /** Starts or resumes playback. */
  play(): Promise<void>;
  /** Pauses playback. */
  pause(): Promise<void>;
  /**
   * Resets the artboard and state machine to their starting state.
   *
   * @deprecated Not supported on the new runtimes, where it logs an error and
   *   does nothing.
   */
  reset(): Promise<void>;

  /**
   * Resumes playback if it's paused. It's cheap to call: use it after you set
   * a property value, so the view draws the change.
   */
  playIfNeeded(): void;

  /**
   * Adds a listener for Rive Events.
   *
   * @param onEvent - Called with each event the state machine reports.
   * @deprecated Subscribing to Rive Events at runtime is deprecated and will be
   *   removed in a future major version. Use data binding instead. The new
   *   runtimes throw. See
   *   {@link https://rive.app/docs/editor/data-binding/migration-guide#communicating-with-code-via-events}.
   */
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- the deprecated method takes it
  onEventListener(onEvent: (event: UnifiedRiveEvent) => void): void;
  /**
   * Removes all listeners added with {@link RiveViewMethods.onEventListener}.
   *
   * @deprecated Subscribing to Rive Events at runtime is deprecated and will be
   *   removed in a future major version. Use data binding instead. The new
   *   runtimes throw. See
   *   {@link https://rive.app/docs/editor/data-binding/migration-guide#communicating-with-code-via-events}.
   */
  removeEventListeners(): void;
  /**
   * Sets the value of a number state machine input.
   *
   * @param name - The input's name.
   * @param value - The value to set.
   * @param path - The path to the nested artboard that holds the input. Leave
   *   it out for an input on the main artboard.
   * @deprecated State machine inputs are deprecated and will be removed in a
   *   future major version. Use data binding instead. The new runtimes throw.
   *   See
   *   {@link https://rive.app/docs/editor/data-binding/migration-guide#state-machine-inputs}.
   */
  setNumberInputValue(name: string, value: number, path?: string): void;
  /**
   * Gets the value of a number state machine input.
   *
   * @param name - The input's name.
   * @param path - The path to the nested artboard that holds the input. Leave
   *   it out for an input on the main artboard.
   * @deprecated State machine inputs are deprecated and will be removed in a
   *   future major version. Use data binding instead. The new runtimes throw.
   *   See
   *   {@link https://rive.app/docs/editor/data-binding/migration-guide#state-machine-inputs}.
   */
  getNumberInputValue(name: string, path?: string): number;
  /**
   * Sets the value of a boolean state machine input.
   *
   * @param name - The input's name.
   * @param value - The value to set.
   * @param path - The path to the nested artboard that holds the input. Leave
   *   it out for an input on the main artboard.
   * @deprecated State machine inputs are deprecated and will be removed in a
   *   future major version. Use data binding instead. The new runtimes throw.
   *   See
   *   {@link https://rive.app/docs/editor/data-binding/migration-guide#state-machine-inputs}.
   */
  setBooleanInputValue(name: string, value: boolean, path?: string): void;
  /**
   * Gets the value of a boolean state machine input.
   *
   * @param name - The input's name.
   * @param path - The path to the nested artboard that holds the input. Leave
   *   it out for an input on the main artboard.
   * @deprecated State machine inputs are deprecated and will be removed in a
   *   future major version. Use data binding instead. The new runtimes throw.
   *   See
   *   {@link https://rive.app/docs/editor/data-binding/migration-guide#state-machine-inputs}.
   */
  getBooleanInputValue(name: string, path?: string): boolean;
  /**
   * Fires a trigger state machine input.
   *
   * @param name - The input's name.
   * @param path - The path to the nested artboard that holds the input. Leave
   *   it out for an input on the main artboard.
   * @deprecated State machine inputs are deprecated and will be removed in a
   *   future major version. Use data binding instead. The new runtimes throw.
   *   See
   *   {@link https://rive.app/docs/editor/data-binding/migration-guide#state-machine-inputs}.
   */
  triggerInput(name: string, path?: string): void;
  /**
   * Sets the text of a text run.
   *
   * @param name - The text run's name.
   * @param value - The text to show.
   * @param path - The path to the nested artboard that holds the text run.
   *   Leave it out for a text run on the main artboard.
   * @deprecated Text run APIs are deprecated and will be removed in a future
   *   major version. Use data binding instead. The new runtimes throw. See
   *   {@link https://rive.app/docs/editor/data-binding/migration-guide#updating-text-runs-at-runtime}.
   */
  setTextRunValue(name: string, value: string, path?: string): void;
  /**
   * Gets the text of a text run.
   *
   * @param name - The text run's name.
   * @param path - The path to the nested artboard that holds the text run.
   *   Leave it out for a text run on the main artboard.
   * @deprecated Text run APIs are deprecated and will be removed in a future
   *   major version. Use data binding instead. The new runtimes throw. See
   *   {@link https://rive.app/docs/editor/data-binding/migration-guide#updating-text-runs-at-runtime}.
   */
  getTextRunValue(name: string, path?: string): string;
}

// Exclude does nothing on a non-union type, so onEventListener keeps both
// signatures here. Omit was probably meant.
/**
 * {@link RiveViewMethods} with `onEventListener` taking the JS-side
 * {@link RiveEvent} type.
 */
export type RiveViewTSMethods = Exclude<RiveViewMethods, 'onEventListener'> & {
  // eslint-disable-next-line @typescript-eslint/no-deprecated -- the deprecated method takes it
  onEventListener(onEvent: (event: RiveEvent) => void): void;
};

/**
 * The native Rive view type, combining {@link RiveViewProps} and
 * {@link RiveViewMethods}.
 *
 * @internal
 */
export type RiveView = HybridView<RiveViewProps, RiveViewMethods>;
