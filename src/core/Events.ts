// The event types refer to each other, and are all deprecated together.
/* eslint-disable @typescript-eslint/no-deprecated */
/**
 * The kind of a Rive Event.
 *
 * @deprecated Subscribing to Rive Events at runtime is deprecated and will be
 *   removed in a future major version. Use data binding instead. See
 *   {@link https://rive.app/docs/editor/data-binding/migration-guide#communicating-with-code-via-events}.
 */
export enum RiveEventType {
  /** A general event, with a name and custom properties. */
  General,
  /** An event that asks to open a URL. */
  OpenUrl,
}

/**
 * The value of a Rive Event's custom property.
 *
 * @deprecated Subscribing to Rive Events at runtime is deprecated and will be
 *   removed in a future major version. Use data binding instead.
 */
export type EventPropertiesOutput = number | boolean | string;

/**
 * A Rive Event as the native code reports it, with every field of every kind.
 * `RiveViewRef.onEventListener` passes the narrower {@link RiveEvent}.
 *
 * @deprecated Subscribing to Rive Events at runtime is deprecated and will be
 *   removed in a future major version. Use data binding instead.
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
 * `RiveViewMethods.onEventListener`.
 *
 * @deprecated Subscribing to Rive Events at runtime is deprecated and will be
 *   removed in a future major version. Use data binding instead. See
 *   {@link https://rive.app/docs/editor/data-binding/migration-guide#communicating-with-code-via-events}.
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
