import React from 'react';
import { SafeAreaView, StatusBar } from 'react-native';
import AppNavigator from './scr/navigation';
import { colors } from './scr/ui/theme';

export default function App() {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <StatusBar barStyle="light-content" />
      <AppNavigator />
    </SafeAreaView>
  );
}
