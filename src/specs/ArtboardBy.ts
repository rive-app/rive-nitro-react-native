type ArtboardByTypes = 'index' | 'name';
/**
 * Picks an artboard by index or by name. Make one with
 * {@link ArtboardByIndex} or {@link ArtboardByName}.
 */
export interface ArtboardBy {
  /** Whether the artboard is picked by `index` or by `name`. */
  type: ArtboardByTypes;
  /** The artboard's position in the file, when `type` is `"index"`. */
  index?: number;
  /** The artboard's name, when `type` is `"name"`. */
  name?: string;
}

/**
 * Picks the artboard at an index.
 *
 * @param index - The artboard's position in the file.
 * @throws If `index` isn't an integer.
 */
export const ArtboardByIndex = (index: number): ArtboardBy => {
  if (!Number.isInteger(index)) {
    throw new Error('Artboard index must be an integer');
  }
  return {
    type: 'index',
    index: index,
  };
};

/**
 * Picks the artboard with a name.
 *
 * @param name - The artboard's name, as set in the Rive editor.
 */
export const ArtboardByName = (name: string): ArtboardBy => ({
  type: 'name',
  name: name,
});
