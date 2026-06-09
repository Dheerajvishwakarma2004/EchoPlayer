/**
 * NotificationService — stub
 *
 * Media playback notifications (lock screen, notification shade) are
 * handled natively by react-native-track-player via its updateOptions
 * capabilities. We do NOT use expo-notifications for this — doing so
 * created duplicate / conflicting notifications.
 *
 * This stub exists so existing imports do not break. It is safe to
 * call any method here — they are all no-ops.
 */
export class NotificationService {
  static async requestPermission(): Promise<boolean> {
    // TrackPlayer manages its own notification permission on Android 13+.
    // No action needed here.
    return true;
  }

  static async showPlayerNotification(): Promise<void> {
    // No-op — TrackPlayer handles this natively.
  }

  static async dismiss(): Promise<void> {
    // No-op.
  }
}