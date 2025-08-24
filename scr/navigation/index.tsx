// src/navigation/index.tsx
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import DashboardScreen from '../screens/DashboardScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import CategoryDetailScreen from '../screens/CategoryDetailScreen';
import SubscriptionsListScreen from '../screens/SubscriptionsListScreen';
import { colors } from '../ui/theme';
import { Text, View } from 'react-native';
import { useUnreadCount } from '../ui/hooks';
import CategoriesScreen from '../screens/CategoriesScreen';
import TagsScreen from '../screens/TagsScreen';



export type RootStackParamList = {
  Dashboard: undefined;
  Notifications: { items?: any[] } | undefined;
  Settings: undefined;
  CategoryDetail: { category: string; amount: number };
  Subscriptions: { preset?: 'upcoming'; days?: number } | undefined;
  SubscriptionDetail: { id: number };                // ya lo tienes
  SubscriptionForm: { mode: 'create' } | { mode: 'edit'; id: number };
  Categories: undefined; 
  Tags: undefined;  
};

const Tab = createBottomTabNavigator<RootStackParamList>();

function BellIcon({ focused }: { focused: boolean }) {
  const unread = useUnreadCount(45000);
  return (
    <View>
      <Text style={{ opacity: focused ? 1 : 0.6 }}>🔔</Text>
      {unread > 0 && (
        <View
          style={{
            position: 'absolute',
            top: -3,
            right: -8,
            backgroundColor: colors.accent,
            borderRadius: 8,
            minWidth: 16,
            paddingHorizontal: 4,
          }}
        >
          <Text style={{ color: 'white', fontSize: 10, fontWeight: '800', textAlign: 'center' }}>
            {unread > 99 ? '99+' : unread}
          </Text>
        </View>
      )}
    </View>
  );
}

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
  name="SubscriptionDetail"
  component={require('../screens/SubscriptionDetailScreen').default}
  options={{ title: 'Suscripción', tabBarButton: () => null }}
/>
<Tab.Screen
  name="SubscriptionForm"
  component={require('../screens/SubscriptionFormScreen').default}
  options={{ title: 'Suscripción', tabBarButton: () => null }}
/>
<Tab.Screen
  name="Categories"
  component={CategoriesScreen}
  options={{ title: 'Categorías', tabBarLabel: 'Categorías', tabBarIcon: () => <Text>🏷️</Text> }}
/>
<Tab.Screen
  name="Tags"
  component={TagsScreen}
  options={{ title: 'Etiquetas', tabBarLabel: 'Tags', tabBarIcon: () => <Text>🏷️</Text> }}
/>

        <Tab.Screen
          name="Dashboard"
          component={DashboardScreen}
          options={{ title: 'RecordAI', tabBarLabel: 'Inicio', tabBarIcon: () => <Text>🏠</Text> }}
        />

        <Tab.Screen
          name="Subscriptions"
          component={SubscriptionsListScreen}
          options={{ title: 'Suscripciones', tabBarLabel: 'Suscrip.', tabBarIcon: () => <Text>💳</Text> }}
        />

        <Tab.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{
            title: 'Notificaciones',
            tabBarLabel: 'Avisos',
            tabBarIcon: ({ focused }) => <BellIcon focused={focused} />,
          }}
        />

        <Tab.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Configuración', tabBarLabel: 'Ajustes', tabBarIcon: () => <Text>⚙️</Text> }}
        />

        {/* Ruta oculta para detalle */}
        <Tab.Screen
          name="CategoryDetail"
          component={CategoryDetailScreen}
          options={({ route }) => ({
            title: (route.params as any)?.category ?? 'Detalle',
            tabBarButton: () => null,
          })}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
