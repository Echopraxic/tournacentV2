import { Tabs, Redirect } from 'expo-router';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glyph } from '@/components/icons';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';

const TAB_ROW_HEIGHT = 60;

export default function TabsLayout() {
  const { theme } = useTheme();
  const { session, loading } = useAuth();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  // Guard all tabs: if the session is gone (expired, signed out, or a direct
  // deep-link with no auth), send the user to login instead of rendering
  // data-less, broken screens. RLS protects the data regardless; this is UX.
  if (loading) return null;
  if (!session) return <Redirect href="/(auth)/login" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.subtext,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          borderTopWidth: 1,
          // Content row plus the phone's own bottom bar, so labels are never cut off
          height: TAB_ROW_HEIGHT + insets.bottom,
          paddingBottom: insets.bottom,
        },
        tabBarLabelStyle: {
          fontSize: width < 360 ? 9 : 11,
          lineHeight: 14,
          fontWeight: '600',
        },
        // "Leaderboard" needs the full width of its fifth of the bar
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarLabelPosition: 'below-icon',
        tabBarAllowFontScaling: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color }) => <Glyph name="home-sm" color={color} />,
        }}
      />
      <Tabs.Screen
        name="tasks"
        options={{
          title: 'Tasks',
          tabBarIcon: ({ color }) => <Glyph name="tasks-sm" color={color} />,
        }}
      />
      <Tabs.Screen
        name="wallet"
        options={{
          title: 'Wallet',
          tabBarIcon: ({ color }) => <Glyph name="wallet-sm" color={color} />,
        }}
      />
      <Tabs.Screen
        name="leaderboard"
        options={{
          title: 'Leaderboard',
          tabBarIcon: ({ color }) => <Glyph name="trophy-sm" color={color} />,
        }}
      />
      <Tabs.Screen
        name="browse"
        options={{
          title: 'Browse',
          tabBarIcon: ({ color }) => <Glyph name="browse-sm" color={color} />,
        }}
      />
    </Tabs>
  );
}
