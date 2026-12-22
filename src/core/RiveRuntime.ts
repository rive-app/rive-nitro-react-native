import { NitroModules } from 'react-native-nitro-modules';
import type {
  AndroidRenderBackend,
  RiveRuntime as RiveRuntimeSpec,
} from '../specs/RiveRuntime.nitro';

const RiveRuntimeInternal =
  NitroModules.createHybridObject<RiveRuntimeSpec>('RiveRuntime');

/** Sets up the native runtime, and picks how it renders. */
export namespace RiveRuntime {
  /**
   * Initializes the native runtime. Android does this on its own when the app
   * starts, so call it to wait for that or to retry after it failed. iOS has
   * nothing to initialize.
   *
   * @throws If initialization fails, with the reason.
   */
  export async function initialize(): Promise<void> {
    await RiveRuntimeInternal.initialize();
    if (!RiveRuntimeInternal.isInitialized) {
      throw new Error(
        `Rive initialization failed: ${RiveRuntimeInternal.initError ?? 'Unknown error'}`
      );
    }
  }

  /**
   * Gets whether the native runtime is initialized, and why not if it failed.
   *
   * @returns `isInitialized`, and `error` with the reason initialization
   *   failed.
   */
  export function getStatus(): {
    /** Whether the native runtime is initialized. */
    isInitialized: boolean;
    /** Why initialization failed, if it did. */
    error?: string;
  } {
    return {
      isInitialized: RiveRuntimeInternal.isInitialized,
      error: RiveRuntimeInternal.initError ?? undefined,
    };
  }

  /**
   * Picks the graphics API the new Android runtime renders with. It applies
   * to the whole app, and only before the first Rive file loads: after that
   * the choice is fixed.
   *
   * Vulkan needs Android 10 (API 29) or newer. If Vulkan isn't available or
   * fails to start, the runtime uses OpenGL. iOS and the legacy Android
   * backend ignore it.
   *
   * @param backend - `"opengl"` or `"vulkan"`. Without a call, it's
   *   `"opengl"`.
   */
  export function setAndroidRenderBackend(backend: AndroidRenderBackend) {
    RiveRuntimeInternal.setAndroidRenderBackend(backend);
  }

  /**
   * Turns on Rive's GPU Canvas renderer, which 3D content needs. It applies
   * to the whole app, and only before the first Rive file loads: after that
   * the choice is fixed, and a later call logs a warning and does nothing.
   * The legacy runtime ignores it.
   *
   * @param enabled - Whether to use GPU Canvas. Off by default.
   */
  // Backed by `Worker(configuration:)` on iOS and by rive-android's
  // experimental deferred renderer on Android.
  export function setGPUCanvasEnabled(enabled: boolean) {
    RiveRuntimeInternal.setGPUCanvasEnabled(enabled);
  }

  /**
   * Gets whether GPU Canvas is on. Before the first file loads, that's the
   * setting you asked for. After, it's the setting in use, which is `false`
   * if the platform couldn't provide GPU Canvas.
   */
  export function isGPUCanvasEnabled(): boolean {
    return RiveRuntimeInternal.isGPUCanvasEnabled;
  }
}
