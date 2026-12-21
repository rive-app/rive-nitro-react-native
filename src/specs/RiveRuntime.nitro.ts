import type { HybridObject } from 'react-native-nitro-modules';

/** The graphics API the new Android runtime renders with. */
export type AndroidRenderBackend = 'opengl' | 'vulkan';

/**
 * The native runtime's setup. Use it through the `RiveRuntime` namespace.
 *
 * @internal
 */
export interface RiveRuntime
  extends HybridObject<{
    ios: 'swift';
    android: 'kotlin';
  }> {
  initialize(): Promise<void>;
  readonly isInitialized: boolean;
  readonly initError: string | undefined;
  setAndroidRenderBackend(backend: AndroidRenderBackend): void;
  setGPUCanvasEnabled(enabled: boolean): void;
  readonly isGPUCanvasEnabled: boolean;
}
