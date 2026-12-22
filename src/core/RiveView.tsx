import { useRef, type ComponentProps } from 'react';
import { NitroRiveView } from './NitroRiveViewComponent';
import { RiveErrorType, type RiveError } from './Errors';
import { callDispose } from './callDispose';
import { useUnmountEffect } from '../hooks/useUnmountEffect';
import type { RiveViewRef } from '../index';
import type { useRiveFile } from '../hooks/useRiveFile';
import type {
  RiveFileSource,
  RiveFileSchema,
  SchemaOf,
  TypedRiveFile,
} from './TypedRiveFile';

type NitroRiveViewProps = ComponentProps<typeof NitroRiveView>;

// T accepts a schema OR a RiveFileSource (i.e. `typeof importedRiv`), matching
// TypedRiveFile. A schema-only constraint would make inference silently fall
// back to the base schema — and disable all name checking — whenever the file
// is annotated as TypedRiveFile<typeof asset>.
/**
 * The props of {@link RiveView}. With a file typed by a generated schema,
 * `artboardName` and `stateMachineName` only accept names the file has.
 *
 * Changing `file`, `artboardName`, `stateMachineName` or `autoPlay` reloads
 * the view. The other props apply without a reload, except `dataBind` on the
 * new iOS runtime: changing it to a `DataBindMode` or a `DataBindByName`
 * reloads the view there too.
 */
export interface RiveViewProps<
  T extends RiveFileSchema | RiveFileSource = RiveFileSchema,
  A extends SchemaOf<T>['artboards'] = SchemaOf<T>['defaultArtboard'],
> extends Omit<
    NitroRiveViewProps,
    'onError' | 'file' | 'artboardName' | 'stateMachineName'
  > {
  /**
   * Called when the view fails to load or update. Leave it out to log errors
   * with `console.error`.
   */
  onError?: (error: RiveError) => void;
  /** The Rive file to show, from {@link useRiveFile} or `RiveFileFactory`. */
  file: TypedRiveFile<T>;
  /**
   * The name of the artboard to show. Leave it out for the file's default
   * artboard.
   */
  artboardName?: A;
  /**
   * The name of the state machine to play. Leave it out for the artboard's
   * default state machine. With a typed file, only that artboard's state
   * machines are accepted.
   */
  stateMachineName?: SchemaOf<T>['stateMachines'][A];
}

const defaultOnError = (error: RiveError) =>
  console.error(`[${RiveErrorType[error.type]}] ${error.message}`);

/**
 * Shows an artboard from a Rive file and plays its state machine.
 *
 * Pass a `hybridRef` to get a {@link RiveViewRef}, whose methods control
 * playback and data binding. Size the view with `style`.
 *
 * @example
 * ```tsx
 * const { riveFile } = useRiveFile(require('./hero.riv'));
 *
 * return riveFile ? (
 *   <RiveView
 *     file={riveFile}
 *     artboardName="Main"
 *     stateMachineName="State Machine 1"
 *     fit={Fit.Contain}
 *     style={{ width: 300, height: 300 }}
 *   />
 * ) : null;
 * ```
 */
export function RiveView<
  T extends RiveFileSchema | RiveFileSource = RiveFileSchema,
  A extends SchemaOf<T>['artboards'] = SchemaOf<T>['defaultArtboard'],
>(props: RiveViewProps<T, A>) {
  const { onError, hybridRef: userHybridRef, ...rest } = props;
  const wrappedOnError = onError ?? defaultOnError;
  const viewRef = useRef<RiveViewRef | null>(null);

  useUnmountEffect(() => {
    if (viewRef.current) {
      callDispose(viewRef.current);
      viewRef.current = null;
    }
  });

  const setRef = (ref: RiveViewRef) => {
    // Fabric on iOS creates a new native view when an `<Activity>` reveals
    // this component; the view it replaced is gone from the screen.
    if (viewRef.current && viewRef.current !== ref) {
      callDispose(viewRef.current);
    }
    viewRef.current = ref;
    if (userHybridRef?.f) {
      userHybridRef.f(ref);
    }
  };

  return (
    <NitroRiveView
      {...rest}
      onError={{ f: wrappedOnError }}
      hybridRef={{ f: setRef }}
    />
  );
}
