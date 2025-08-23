import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DashboardScreen from '../screens/DashboardScreen';
import NotificationsScreen, { NotificationItem } from '../screens/NotificationsScreen';
import { colors } from '../ui/theme';

export type RootStackParamList = {
  Dashboard: undefined;
  Notifications: { items?: NotificationItem[] } | undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Dashboard"
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          headerTitleStyle: { color: colors.text },
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'RecordAI' }} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notificaciones' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
