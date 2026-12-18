import {
  describe,
  it,
  expect,
  render,
  waitFor,
  cleanup,
} from 'react-native-harness';
import { View } from 'react-native';
import {
  RiveView,
  RiveFileFactory,
  Fit,
  type RiveFile,
  type ViewModelInstance,
} from '@rive-app/react-native';

// A ticker bound to a slot writes its looping x into the host's `firstTick` or
// `secondTick`, so a slot's tick only changes while an artboard is bound to it.
const ARTBOARD_SLOTS = require('../assets/rive/artboard_slots.riv');

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function readTick(host: ViewModelInstance, name: string) {
  return host.numberProperty(name)!.getValueAsync();
}

async function expectTicking(host: ViewModelInstance, name: string) {
  const start = await readTick(host, name);
  await waitFor(
    async () => expect(await readTick(host, name)).not.toBe(start),
    { timeout: 5000 }
  );
}

async function expectStopped(host: ViewModelInstance, name: string) {
  await waitFor(
    async () => {
      const before = await readTick(host, name);
      await sleep(500);
      expect(await readTick(host, name)).toBe(before);
    },
    { timeout: 5000 }
  );
}

async function renderHost() {
  const file: RiveFile = await RiveFileFactory.fromSource(
    ARTBOARD_SLOTS,
    undefined
  );
  const host = file.viewModelByName('Host')!.createDefaultInstance()!;
  const first = (await host.viewModelAsync('first'))!.artboardProperty('icon')!;
  const second = (await host.viewModelAsync('second'))!.artboardProperty(
    'icon'
  )!;
  first.set(file.getBindableArtboard('FirstTicker'));
  second.set(file.getBindableArtboard('SecondTicker'));
  await render(
    <View style={{ width: 200, height: 100 }}>
      <RiveView
        style={{ flex: 1 }}
        file={file}
        dataBind={host}
        autoPlay
        fit={Fit.Contain}
      />
    </View>
  );
  await expectTicking(host, 'firstTick');
  await expectTicking(host, 'secondTick');
  return { file, host, first };
}

describe('artboardProperty.set(undefined)', () => {
  it('unbinds the artboard', async () => {
    const { host, first } = await renderHost();

    first.set(undefined);

    await expectStopped(host, 'firstTick');
    await expectTicking(host, 'secondTick');
    cleanup();
  });

  it('wins over an earlier set still being instantiated', async () => {
    const { file, host, first } = await renderHost();

    first.set(file.getBindableArtboard('FirstTicker'));
    first.set(undefined);

    await expectStopped(host, 'firstTick');
    await expectTicking(host, 'secondTick');
    cleanup();
  });
});
