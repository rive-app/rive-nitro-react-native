/** The kind of a {@link RiveError}. */
export enum RiveErrorType {
  /** Any other error. */
  Unknown = 0,
  /** The Rive file couldn't be found. */
  FileNotFound = 1,
  /** The Rive file couldn't be read. */
  MalformedFile = 2,
  /** The file has no artboard with the given name. */
  IncorrectArtboardName = 3,
  /** The artboard has no state machine with the given name. */
  IncorrectStateMachineName = 4,
  /** The view model instance to bind couldn't be found. */
  ViewModelInstanceNotFound = 6,
  /** The state machine has no input with the given name. */
  IncorrectStateMachineInputName = 8,
}

/** An error a Rive view reports through its `onError` prop. */
export interface RiveError {
  /** What went wrong. */
  message: string;
  /** The kind of error. */
  type: RiveErrorType;
}
