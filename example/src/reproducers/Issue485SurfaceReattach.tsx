import { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import {
  createNativeStackNavigator,
  type NativeStackNavigationProp,
} from '@react-navigation/native-stack';
import { RiveView, useRiveFile, Fit } from '@rive-app/react-native';
import { type Metadata } from '../shared/metadata';

/**
 * Reproducer for issue #485: on the Android new backend, a settled RiveView
 * went blank whenever its view was detached and reattached. The TextureView
 * creates a new SurfaceTexture on reattach, and the one redraw a settled view
 * gets on it never reaches the screen.
 *
 * Tap a star and let it settle, then either:
 * - Reparent: flips `collapsable` on a wrapper, so Fabric moves the RiveView
 *   under a new native parent. native-stack 6 does the same to the whole
 *   outgoing screen on every push (it toggles `importantForAccessibility`).
 * - Open the next screen and go back: react-native-screens detaches the
 *   covered screen and reattaches it on the way back.
 *
 * The grey box is the control: the stars have to stay as visible as it does.
 */

type ParamList = {
  Issue485Rive: undefined;
  Issue485Next: undefined;
};

const Stack = createNativeStackNavigator<ParamList>();

function RiveScreen({
  navigation,
}: {
  navigation: NativeStackNavigationProp<ParamList, 'Issue485Rive'>;
}) {
  const { riveFile } = useRiveFile(require('../../assets/rive/rating.riv'));
  const [wrapped, setWrapped] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Issue #485</Text>
      <Text style={styles.subtitle}>
        Tap a star, then reparent, or open the next screen and go back.
      </Text>
      <View style={styles.frame}>
        <View collapsable={!wrapped} style={styles.fill}>
          {riveFile ? (
            <RiveView
              file={riveFile}
              fit={Fit.Contain}
              autoPlay
              style={styles.fill}
            />
          ) : null}
        </View>
      </View>
      <View style={styles.control}>
        <Text style={styles.controlText}>control</Text>
      </View>
      <Pressable style={styles.button} onPress={() => setWrapped((w) => !w)}>
        <Text style={styles.buttonText}>
          Reparent ({wrapped ? 'wrapped' : 'flattened'})
        </Text>
      </Pressable>
      <Pressable
        style={styles.button}
        onPress={() => navigation.navigate('Issue485Next')}
      >
        <Text style={styles.buttonText}>Open next screen</Text>
      </Pressable>
    </View>
  );
}

function NextScreen({
  navigation,
}: {
  navigation: NativeStackNavigationProp<ParamList, 'Issue485Next'>;
}) {
  return (
    <View style={styles.container}>
      <Text style={styles.subtitle}>
        Go back and check the stars are still there.
      </Text>
      <Pressable style={styles.button} onPress={() => navigation.goBack()}>
        <Text style={styles.buttonText}>Go back</Text>
      </Pressable>
    </View>
  );
}

export default function Issue485SurfaceReattach() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Issue485Rive" component={RiveScreen} />
      <Stack.Screen name="Issue485Next" component={NextScreen} />
    </Stack.Navigator>
  );
}

Issue485SurfaceReattach.metadata = {
  name: 'Issue #485: Surface reattach',
  description:
    'Android settled RiveView blank after its view is detached and reattached',
} satisfies Metadata;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    justifyContent: 'center',
  },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 10 },
  subtitle: { fontSize: 15, color: '#666', marginBottom: 20 },
  frame: { height: 160, backgroundColor: '#1a2a3a' },
  fill: { flex: 1 },
  control: {
    marginTop: 12,
    height: 60,
    backgroundColor: '#ddd',
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlText: { color: '#555', fontWeight: 'bold' },
  button: {
    marginTop: 16,
    backgroundColor: '#323232',
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
