// App.tsx (solo si quieres el StatusBar con texto claro)
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import AppNavigator from './scr/navigation';

export default function App() {
  return (
    <>
      <StatusBar style="light" />
      <AppNavigator />
    </>
  );
}
