import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import DashboardScreen from '../screens/DashboardScreen';
import NotificationsScreen, { NotificationItem } from '../screens/NotificationsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import { colors } from '../ui/theme';
import { Text } from 'react-native';

export type RootStackParamList = {
  Dashboard: undefined;
  Notifications: { items?: NotificationItem[] } | undefined;
  Settings: undefined;
};

const Tab = createBottomTabNavigator<RootStackParamList>();

export default function AppNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        initialRouteName="Dashboard"
        screenOptions={{
          headerStyle: { backgroundColor: colors.card },
          headerTintColor: colors.text,
          headerTitleStyle: { color: colors.text },
          tabBarStyle: { backgroundColor: colors.card, borderTopColor: '#1f2937' },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: '#9ca3af',
          sceneStyle: { backgroundColor: colors.bg } as any,
        }}
      >
        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ title: 'RecordAI', tabBarLabel: 'Inicio', tabBarIcon: () => <Text>🏠</Text> }}
        />
        <Tab.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{ title: 'Notificaciones', tabBarLabel: 'Avisos', tabBarIcon: () => <Text>🔔</Text> }}
        />
        <Tab.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Configuración', tabBarLabel: 'Ajustes', tabBarIcon: () => <Text>⚙️</Text> }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
