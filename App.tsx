import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors } from './src/theme';
import { isFirebaseConfigured } from './src/config';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { Loading } from './src/components/ui';
import AuthScreen from './src/screens/AuthScreen';
import TodayScreen from './src/screens/TodayScreen';
import SearchScreen from './src/screens/SearchScreen';
import ReadListScreen from './src/screens/ReadListScreen';
import SavedScreen from './src/screens/SavedScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import MediaHouseScreen from './src/screens/MediaHouseScreen';
import ArticleScreen from './src/screens/ArticleScreen';
import ContactScreen from './src/screens/ContactScreen';
import type { RootStackParamList, TabParamList } from './src/types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.navy, background: colors.surface, card: colors.surface, text: colors.text },
};

const headerStyle = {
  headerStyle: { backgroundColor: colors.navy },
  headerTintColor: '#FFFFFF',
  headerTitleStyle: { fontWeight: '800' as const },
};

const TAB_ICONS: Record<keyof TabParamList, React.ComponentProps<typeof Ionicons>['name']> = {
  Today: 'newspaper-outline',
  Search: 'search',
  ReadList: 'star-outline',
  Saved: 'bookmark-outline',
  Profile: 'person-outline',
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        ...headerStyle,
        tabBarActiveTintColor: colors.navy,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontWeight: '700' },
        tabBarIcon: ({ color, size }) => <Ionicons name={TAB_ICONS[route.name]} size={size} color={color} />,
      })}
    >
      <Tab.Screen name="Today" component={TodayScreen} options={{ title: 'Today' }} />
      <Tab.Screen name="Search" component={SearchScreen} options={{ title: 'Search' }} />
      <Tab.Screen name="ReadList" component={ReadListScreen} options={{ title: 'Read list' }} />
      <Tab.Screen name="Saved" component={SavedScreen} options={{ title: 'Saved' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <AuthScreen />;
  return (
    <Stack.Navigator screenOptions={headerStyle}>
      <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
      <Stack.Screen name="MediaHouse" component={MediaHouseScreen} options={{ title: '' }} />
      <Stack.Screen name="Article" component={ArticleScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Contact" component={ContactScreen} options={{ title: 'Contact us' }} />
    </Stack.Navigator>
  );
}

function SetupNeeded() {
  return (
    <View style={styles.setup}>
      <Text style={styles.setupTitle}>Almost there</Text>
      <Text style={styles.setupBody}>
        Business Book isn't connected to Firebase yet. Copy .env.example to .env, fill in your Firebase settings, and restart the
        app. DEPLOY.md, step 2, walks you through it.
      </Text>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {isFirebaseConfigured ? (
        <AuthProvider>
          <NavigationContainer theme={navTheme}>
            <Root />
          </NavigationContainer>
        </AuthProvider>
      ) : (
        <SetupNeeded />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  setup: { flex: 1, backgroundColor: colors.navy, justifyContent: 'center', padding: 28, gap: 12 },
  setupTitle: { fontSize: 26, fontWeight: '800', color: '#FFFFFF' },
  setupBody: { fontSize: 16, lineHeight: 24, color: colors.onNavyMuted },
});
