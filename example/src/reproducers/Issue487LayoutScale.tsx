import { useState } from 'react';
import { Button, PixelRatio, StyleSheet, Text, View } from 'react-native';
import {
  Fit,
  RiveView,
  useRiveFile,
  type RiveFile,
} from '@rive-app/react-native';
import type { Metadata } from '../shared/metadata';

/**
 * Reproducer for issue #487: on iOS, a fit/alignment/layoutScaleFactor update
 * that arrived while the view was still creating its Rive instance was lost.
 *
 * Both views use the same file, size and final layoutScaleFactor, so they must
 * look identical. The top one mounts before onLayout measures it; the bottom
 * one mounts once the scale is known. Broken: the top view shows oversized,
 * overlapping text (most reliably on a cold Release launch). "Halve scale"
 * changes the scale of both live views, which must still match afterwards.
 */

function Comparison({ file, halved }: { file: RiveFile; halved: boolean }) {
  const [measured, setMeasured] = useState<number>();
  const scale = measured !== undefined && halved ? measured / 2 : measured;

  return (
    <>
      <Text>Scale set in onLayout</Text>
      <RiveView
        file={file}
        fit={Fit.Layout}
        style={styles.board}
        layoutScaleFactor={scale}
        onLayout={({ nativeEvent: { layout } }) => {
          setMeasured((layout.width / 1080) * PixelRatio.get());
        }}
      />
      <Text>Scale set before mount (control)</Text>
      {scale !== undefined && (
        <RiveView
          file={file}
          fit={Fit.Layout}
          style={styles.board}
          layoutScaleFactor={scale}
        />
      )}
    </>
  );
}

export default function Issue487LayoutScale() {
  const { riveFile, error } = useRiveFile(
    require('../../assets/rive/layouts_demo.riv')
  );
  const [attempt, setAttempt] = useState(0);
  const [halved, setHalved] = useState(false);

  if (!riveFile) return <Text>{error?.message ?? 'Loading…'}</Text>;

  return (
    <View style={styles.container}>
      <Text>Both views should have identical text size and wrapping.</Text>
      <Comparison key={attempt} file={riveFile} halved={halved} />
      <Button title="Remount" onPress={() => setAttempt((n) => n + 1)} />
      <Button
        title={halved ? 'Restore scale' : 'Halve scale'}
        onPress={() => setHalved((h) => !h)}
      />
    </View>
  );
}

Issue487LayoutScale.metadata = {
  name: 'Issue #487: Layout scale',
  description:
    'iOS: a layoutScaleFactor update during instance creation is lost',
} satisfies Metadata;

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', padding: 16, gap: 8 },
  board: { width: 240, height: 200 },
});
