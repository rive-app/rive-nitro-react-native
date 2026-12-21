/**
 * Where the artboard sits in the view: which edges it hugs when it's smaller,
 * and which part stays visible when it's cropped. Has no effect with
 * `Fit.Fill` or `Fit.Layout`, which always fill the view.
 */
export enum Alignment {
  /** At the top left corner. */
  TopLeft = 'topLeft',

  /** At the middle of the top edge. */
  TopCenter = 'topCenter',

  /** At the top right corner. */
  TopRight = 'topRight',

  /** At the middle of the left edge. */
  CenterLeft = 'centerLeft',

  /** In the middle. */
  Center = 'center',

  /** At the middle of the right edge. */
  CenterRight = 'centerRight',

  /** At the bottom left corner. */
  BottomLeft = 'bottomLeft',

  /** At the middle of the bottom edge. */
  BottomCenter = 'bottomCenter',

  /** At the bottom right corner. */
  BottomRight = 'bottomRight',
}
