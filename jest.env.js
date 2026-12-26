// Fixed values, so tests never depend on a developer's .env.local.
process.env.EXPO_PUBLIC_APP_ENV = 'development';
process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';

// The libraries' own mocks, because Jest has no native code. They are not paths in jest.config.js,
// because expo-router's test tools replace them with the same ones.
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));

// Its own mock always shows the sheet. This one opens and closes like the real one, which never opens
// again after `dismiss` was called on a closed sheet.
jest.mock('@gorhom/bottom-sheet', () => {
  const { useImperativeHandle, useRef, useState } = require('react');
  const BottomSheetModal = ({ ref, children, onDismiss }) => {
    const [isOpen, setIsOpen] = useState(false);
    const isStuck = useRef(false);
    useImperativeHandle(ref, () => ({
      present: () => setIsOpen(!isStuck.current),
      dismiss: () => {
        if (!isOpen) isStuck.current = true;
        setIsOpen(false);
        onDismiss?.();
      },
    }));
    return isOpen ? children : null;
  };
  return { ...require('@gorhom/bottom-sheet/mock'), BottomSheetModal };
});
jest.mock('expo-haptics', () => ({
  ...jest.requireActual('expo-haptics'),
  impactAsync: jest.fn(async () => {}),
  selectionAsync: jest.fn(async () => {}),
  notificationAsync: jest.fn(async () => {}),
  performAndroidHapticsAsync: jest.fn(async () => {}),
}));

// Tests read the real English texts.
require('./src/core/i18n');
