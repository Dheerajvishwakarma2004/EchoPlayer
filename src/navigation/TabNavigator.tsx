import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { initialWindowMetrics } from 'react-native-safe-area-context';
import { HomeScreen }      from '../screens/HomeScreen';
import { SearchScreen }    from '../screens/SearchScreen';
import { PlaylistScreen }  from '../screens/PlaylistScreen';
import { FavoritesScreen } from '../screens/FavoritesScreen';
import { SettingsScreen }  from '../screens/SettingsScreen';
import { MiniPlayer }      from '../components/player/MiniPlayer';
import { usePlayerStore }  from '../store/playerStore';
import { Colors, FontSize } from '../utils/colors';
import {
  Home, Search, Music, Heart, Settings,
} from 'lucide-react-native';

const Tab = createBottomTabNavigator();

// Use initialWindowMetrics to compute static safe area bottom inset once at startup.
// This prevents TabNavigator from subscribing to dynamic safe area updates (such as
// keyboard show/hide events), which resolves the keyboard auto-closing bug on Android.
const staticInsets = initialWindowMetrics?.insets ?? { top: 0, bottom: 0, left: 0, right: 0 };
const staticBottomInset = staticInsets.bottom;
const tabBarHeight = 60 + (staticBottomInset > 0 ? staticBottomInset : 8);

interface AnimatedTabIconProps {
  focused: boolean;
  children: React.ReactNode;
}

function AnimatedTabIcon({ focused, children }: AnimatedTabIconProps) {
  const scale = useRef(new Animated.Value(1.0)).current;

  useEffect(() => {
    Animated.spring(scale, {
      toValue: focused ? 1.12 : 1.0,
      useNativeDriver: true,
      tension: 100,
      friction: 8,
    }).start();
  }, [focused, scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      {children}
    </Animated.View>
  );
}

export function TabNavigator() {
  const visible = usePlayerStore((s) => s.isMiniPlayerVisible);

  return (
    <View style={styles.root}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
          tabBarStyle: {
            backgroundColor: Colors.tabBar,
            borderTopColor:  Colors.border,
            borderTopWidth:  1,
            height:          tabBarHeight,
            paddingBottom:   staticBottomInset > 0 ? staticBottomInset : 8,
            paddingTop:      8,
            position:        'absolute',
            bottom:          0,
            left:            0,
            right:           0,
          },
          tabBarActiveTintColor:   Colors.accent,
          tabBarInactiveTintColor: Colors.textTertiary,
          tabBarLabelStyle: {
            fontSize:   FontSize.xs,
            fontWeight: '500',
          },
        }}
      >
        <Tab.Screen
          name="Home" component={HomeScreen}
          options={{
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Home color={color} size={size} />
              </AnimatedTabIcon>
            )
          }}
        />
        <Tab.Screen
          name="Search" component={SearchScreen}
          options={{
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Search color={color} size={size} />
              </AnimatedTabIcon>
            )
          }}
        />
        <Tab.Screen
          name="Playlists" component={PlaylistScreen}
          options={{
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Music color={color} size={size} />
              </AnimatedTabIcon>
            )
          }}
        />
        <Tab.Screen
          name="Favorites" component={FavoritesScreen}
          options={{
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Heart color={color} size={size} />
              </AnimatedTabIcon>
            )
          }}
        />
        <Tab.Screen
          name="More" component={SettingsScreen}
          options={{
            tabBarIcon: ({ color, size, focused }) => (
              <AnimatedTabIcon focused={focused}>
                <Settings color={color} size={size} />
              </AnimatedTabIcon>
            )
          }}
        />
      </Tab.Navigator>

      {visible && (
        <View style={[styles.mini, { bottom: tabBarHeight }]}>
          <MiniPlayer />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  mini: {
    position: 'absolute',
    left:     0,
    right:    0,
    zIndex:   99,
  },
});