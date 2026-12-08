// Existing unit/UI scenarios stay offline; connection tests opt in with a fake fetch.
process.env.EXPO_PUBLIC_API_URL = '';

/* global jest */
const isReactNativeTestEnv =
  typeof globalThis.__DEV__ !== 'undefined' &&
  typeof globalThis.window !== 'undefined';

if (isReactNativeTestEnv) {
  jest.mock('react-native-worklets', () => require('react-native-worklets/lib/module/mock'));
  require('react-native-reanimated').setUpTests();
  require('react-native-gesture-handler/jestSetup');

  jest.mock(
    'react-native-gesture-handler/src/v3/detectors/useEnsureGestureHandlerRootView',
    () => ({ useEnsureGestureHandlerRootView: () => undefined }),
  );
  jest.mock(
    'react-native-gesture-handler/lib/module/v3/detectors/useEnsureGestureHandlerRootView',
    () => ({ useEnsureGestureHandlerRootView: () => undefined }),
  );
}

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({
    loop: false,
    play: jest.fn(),
    pause: jest.fn(),
    seekTo: jest.fn(() => Promise.resolve()),
    remove: jest.fn(),
  })),
}));

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(() => Promise.resolve(null)),
  setItemAsync: jest.fn(() => Promise.resolve()),
  deleteItemAsync: jest.fn(() => Promise.resolve()),
}));
