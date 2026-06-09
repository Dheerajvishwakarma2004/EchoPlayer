import React, { useState } from 'react';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import {
  createStackNavigator,
  CardStyleInterpolators,
} from '@react-navigation/stack';
import { TabNavigator } from './TabNavigator';
import { SplashScreen } from '../screens/SplashScreen';
import { PlayerScreen } from '../screens/PlayerScreen';
import { PlaylistDetailScreen } from '../screens/PlaylistDetailScreen';
import { QueueScreen } from '../screens/QueueScreen';
import { SongInfoModal } from '../screens/SongInfoModal';
import { Colors } from '../utils/colors';
import { usePlayerSetup } from '../hooks/usePlayer';
import { navigationRef } from '../utils/navigationRef';

export type RootStackParams = {
  Splash: undefined;
  Main: undefined;
  Player: undefined;
  Queue: undefined;
  PlaylistDetail: { playlistId: string; playlistName: string };
  SongInfo: { songId: string };
};

const Stack = createStackNavigator<RootStackParams>();

const DarkTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    background: Colors.background,
    card: Colors.surface,
    text: Colors.textPrimary,
    border: Colors.border,
  },
};

export function AppNavigator() {
  const [ready, setReady] = useState(false);
  usePlayerSetup();

  return (
    <NavigationContainer ref={navigationRef} theme={DarkTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          cardStyle: { backgroundColor: Colors.background },
        }}
      >
        {!ready ? (
          <Stack.Screen name="Splash">
            {(props) => (
              <SplashScreen {...props} onReady={() => setReady(true)} />
            )}
          </Stack.Screen>
        ) : (
          <>
            <Stack.Screen name="Main" component={TabNavigator} />

            <Stack.Screen
              name="Player"
              component={PlayerScreen}
              options={{
                presentation: 'modal',
                gestureEnabled: true,
                gestureDirection: 'vertical',
                cardStyleInterpolator:
                  CardStyleInterpolators.forVerticalIOS,
              }}
            />

            {/* Queue screen slides up from Player */}
            <Stack.Screen
              name="Queue"
              component={QueueScreen}
              options={{
                presentation: 'modal',
                gestureEnabled: true,
                gestureDirection: 'vertical',
                cardStyleInterpolator:
                  CardStyleInterpolators.forVerticalIOS,
              }}
            />

            <Stack.Screen
              name="PlaylistDetail"
              component={PlaylistDetailScreen}
              options={{
                cardStyleInterpolator:
                  CardStyleInterpolators.forHorizontalIOS,
              }}
            />

            <Stack.Screen
              name="SongInfo"
              component={SongInfoModal}
              options={{
                presentation: 'modal',
                gestureEnabled: true,
                gestureDirection: 'vertical',
                cardStyleInterpolator:
                  CardStyleInterpolators.forVerticalIOS,
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}