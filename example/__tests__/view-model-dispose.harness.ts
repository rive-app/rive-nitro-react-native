import { describe, expect, it } from 'react-native-harness';
import { Platform } from 'react-native';
import { RiveFileFactory } from '@rive-app/react-native';

const DATABINDING = require('../assets/rive/databinding.riv');

describe('iOS View Model disposal', () => {
  it('keeps sibling properties and pending reads alive', async () => {
    if (
      Platform.OS !== 'ios' ||
      RiveFileFactory.getBackend() !== 'experimental'
    ) {
      return;
    }

    const file = await RiveFileFactory.fromSource(DATABINDING, undefined);
    const model = (await file.defaultArtboardViewModelAsync())!;
    const instance = (await model.createDefaultInstanceAsync())!;
    const first = instance.numberProperty('health')!;
    const sibling = instance.numberProperty('health')!;
    try {
      await first.setValueAsync(42);
      const pending = first.getValueAsync();
      first.dispose();
      instance.dispose();
      model.dispose();

      expect(await pending).toBe(42);
      expect(await sibling.getValueAsync()).toBe(42);
      await sibling.setValueAsync(7);
      expect(await sibling.getValueAsync()).toBe(7);
    } finally {
      sibling.dispose();
      file.dispose();
    }
  });
});
