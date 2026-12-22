import { NitroModules } from 'react-native-nitro-modules';
import type { RiveLogger as RiveLoggerSpec } from '../specs/RiveLogger.nitro';

/** How severe a native Rive log message is, from least to most. */
export type RiveLogLevel = 'debug' | 'info' | 'warn' | 'error';

const _logger = NitroModules.createHybridObject<RiveLoggerSpec>('RiveLogger');

function consoleHandler(level: string, tag: string, message: string) {
  const prefix = `[Rive/${tag}]`;
  if (level === 'error') {
    // console.error would raise a dev RedBox for conditions apps usually
    // can't act on (render-loop hiccups etc.) — errors that matter reach the
    // app via onError / rejected promises.
    console.warn(prefix, message);
  } else if (level === 'warn') {
    console.warn(prefix, message);
  } else {
    console.log(prefix, message);
  }
}

/**
 * Controls where the native runtime's log messages go. By default they go to
 * the platform's log only (Logcat or OSLog), not to JS.
 */
export namespace RiveLog {
  /**
   * Sends native log messages to a JS function, replacing any earlier one.
   *
   * @param handler - Called with each message's level, tag and text.
   */
  export function setHandler(
    handler: (level: string, tag: string, message: string) => void
  ) {
    _logger.setHandler(handler);
  }

  /**
   * Sends native log messages to the JS console: errors and warnings with
   * `console.warn`, the rest with `console.log`.
   */
  export function forwardToConsole() {
    _logger.setHandler(consoleHandler);
  }

  /** Stops sending log messages to JS, so they go to the platform's log. */
  export function resetHandler() {
    _logger.resetHandler();
  }

  /**
   * Sets the least severe level to log. Messages below it are dropped.
   *
   * @param level - The lowest level to keep.
   */
  export function setLogLevel(level: RiveLogLevel) {
    _logger.setLogLevel(level);
  }
}
