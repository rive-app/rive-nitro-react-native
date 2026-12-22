/** How the artboard is sized to fit the view. */
export enum Fit {
  /** Stretches to fill the view, ignoring the artboard's aspect ratio. */
  Fill,

  /** Scales to fit inside the view, keeping its aspect ratio. */
  Contain,

  /** Scales to fill the view, keeping its aspect ratio. May crop. */
  Cover,

  /** Scales to the view's width, keeping its aspect ratio. */
  FitWidth,

  /** Scales to the view's height, keeping its aspect ratio. */
  FitHeight,

  /** Draws at the artboard's own size, without scaling. */
  None,

  /** As {@link Fit.Contain}, but never scales up past the artboard's size. */
  ScaleDown,

  /**
   * Resizes the artboard to the view, so its layouts respond to the view's
   * size instead of scaling. See the `layoutScaleFactor` prop.
   *
   * @see {@link https://rive.app/docs/runtimes/react-native/layouts#responsive-layouts}
   */
  Layout,
}
