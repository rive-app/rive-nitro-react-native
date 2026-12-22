/**
 * Whether a view exposes the accessibility semantics authored in the Rive
 * editor to the screen reader. New iOS runtime only.
 */
export enum Semantics {
  /** Never creates accessibility elements, even with a screen reader on. */
  Off,

  /** Always creates accessibility elements, and updates them every frame. */
  On,

  /**
   * Creates accessibility elements only while a screen reader, like
   * VoiceOver, is running.
   */
  Automatic,
}
