import { create } from 'zustand';

export interface AlertButton {
  text: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: () => void;
}

interface AlertState {
  visible: boolean;
  title: string;
  message: string;
  buttons: AlertButton[];
  showAlert: (title: string, message: string, buttons?: AlertButton[]) => void;
  hideAlert: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  visible: false,
  title: '',
  message: '',
  buttons: [],

  showAlert: (title, message, buttons = [{ text: 'OK', style: 'default' }]) => {
    set({
      visible: true,
      title,
      message,
      buttons,
    });
  },

  hideAlert: () => {
    set({ visible: false });
  },
}));

/** Global helper to easily trigger themed alerts matching RN Alert signature */
export const showCustomAlert = (
  title: string,
  message: string,
  buttons?: AlertButton[]
) => {
  useAlertStore.getState().showAlert(title, message, buttons);
};
