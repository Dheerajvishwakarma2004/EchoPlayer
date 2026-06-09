import { createNavigationContainerRef } from '@react-navigation/native';
import { RootStackParams } from '../navigation/AppNavigator';

export const navigationRef = createNavigationContainerRef<RootStackParams>();

export function navigate(name: keyof RootStackParams, params?: any) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name as any, params);
  }
}
