// Not tagged @deprecated: the lint rule @typescript-eslint/no-deprecated would
// then flag every internal use. The methods that take these are tagged.
/**
 * The kind of a Rive Event. Subscribing to Rive Events at runtime is
 * deprecated: use data binding instead.
 */
export enum RiveEventType {
  /** A general event, with a name and custom properties. */
  General,
  /** An event that asks to open a URL. */
  OpenUrl,
}

/** The value of a Rive Event's custom property. */
export type EventPropertiesOutput = number | boolean | string;

/**
 * A Rive Event as the native code reports it, with every field of every kind.
 * `RiveViewRef.onEventListener` passes the narrower {@link RiveEvent}.
 */
export interface UnifiedRiveEvent {
  /** The event's name, as set in the Rive editor. */
  name: string;
  /** The kind of event. */
  type: RiveEventType;
  /** How long after the event's frame it fired, in seconds. */
  delay?: number;
  /** The event's custom properties, keyed by name. */
  properties?: Record<string, EventPropertiesOutput>;
  /** The URL to open, for an `OpenUrl` event. */
  url?: string;
  /** Where to open the URL, like `"_blank"`, for an `OpenUrl` event. */
  target?: string;
}

/**
 * A Rive Event reported by a state machine, from
 * `RiveViewMethods.onEventListener`. Subscribing to Rive Events at runtime is
 * deprecated: use data binding instead.
 */
export type RiveEvent = {
  /** The event's name, as set in the Rive editor. */
  name: string;
  /** How long after the event's frame it fired, in seconds. */
  delay?: number;
  /** The event's custom properties, keyed by name. */
  properties?: Record<string, EventPropertiesOutput>;
  /** The kind of event. */
  type: RiveEventType;
} & (
  | {
      /** A general event. */
      type: RiveEventType.General;
    }
  | {
      /** An event that asks to open a URL. */
      type: RiveEventType.OpenUrl;
      /** The URL to open. */
      url?: string;
      /** Where to open the URL, like `"_blank"`. */
      target?: string;
    }
);
