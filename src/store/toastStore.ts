import { create } from 'zustand';

interface ToastState {
  visible: boolean;
  message: string;
  show: (message: string) => void;
  hide: () => void;
}

export const useToastStore = create<ToastState>((set) => {
  let timeoutId: any = null;
  return {
    visible: false,
    message: '',
    show: (message: string) => {
      if (timeoutId) clearTimeout(timeoutId);
      set({ visible: true, message });
      timeoutId = setTimeout(() => {
        set({ visible: false });
      }, 2000);
    },
    hide: () => {
      if (timeoutId) clearTimeout(timeoutId);
      set({ visible: false });
    },
  };
});
