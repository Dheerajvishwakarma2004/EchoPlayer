export const AUDIO_EXTENSIONS = [
  '.mp3', '.flac', '.wav',
  '.aac', '.m4a', '.ogg', '.opus',
];

export const MIN_DURATION_SEC = 30;
export const MAX_RECENTLY_PLAYED = 30;

// Storage keys — single source of truth used by StorageService
export const STORAGE_KEYS = {
  FAVORITES: '@echo:favorites',
  PLAYLISTS: '@echo:playlists',
  RECENTLY_PLAYED: '@echo:recently_played',
  MOST_PLAYED: '@echo:most_played',
  SONGS_CACHE: '@echo:songs_cache',
} as const;

// Permanent directory for ALL app-managed images.
// documentDirectory is never cleared by the OS — unlike cacheDirectory.
// Both subdirectories are created on first use by ensureDirectories().
export const ARTWORK_DIR = 'echo_artwork/';   // song cover art
export const PLAYLIST_DIR = 'playlists/';      // custom playlist covers