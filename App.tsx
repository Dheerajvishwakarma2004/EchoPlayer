import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { AppNavigator } from './src/navigation/AppNavigator';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CustomAlertModal } from './src/components/common/CustomAlertModal';
import { Toast } from './src/components/common/Toast';

export default function App() {
  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000000' }}>
        <StatusBar style="light" />
        <AppNavigator />
        <CustomAlertModal />
        <Toast />
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}