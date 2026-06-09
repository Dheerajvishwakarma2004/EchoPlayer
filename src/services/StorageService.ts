import AsyncStorage from '@react-native-async-storage/async-storage';
import { Song, Playlist } from '../types';
import { STORAGE_KEYS } from '../utils/constants';

export class StorageService {

  // ─── Favorites ────────────────────────────────────────────────────────────

  static async saveFavorites(ids: string[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(ids));
    } catch (e) {
      console.warn('[StorageService] saveFavorites failed', e);
    }
  }

  static async loadFavorites(): Promise<Set<string>> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.FAVORITES);
      return raw ? new Set(JSON.parse(raw)) : new Set();
    } catch {
      return new Set();
    }
  }

  // ─── Playlists ────────────────────────────────────────────────────────────

  static async savePlaylists(list: Playlist[]): Promise<void> {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(list));
    } catch (e) {
      console.warn('[StorageService] savePlaylists failed', e);
    }
  }

  static async loadPlaylists(): Promise<Playlist[]> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.PLAYLISTS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  // ─── Recently Played ──────────────────────────────────────────────────────

  static async saveRecent(songs: Song[]): Promise<void> {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.RECENTLY_PLAYED,
        JSON.stringify(songs),
      );
    } catch (e) {
      console.warn('[StorageService] saveRecent failed', e);
    }
  }

  static async loadRecent(): Promise<Song[]> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.RECENTLY_PLAYED);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  // ─── Most Played ──────────────────────────────────────────────────────────

  static async saveMostPlayed(counts: Record<string, number>): Promise<void> {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.MOST_PLAYED,
        JSON.stringify(counts),
      );
    } catch (e) {
      console.warn('[StorageService] saveMostPlayed failed', e);
    }
  }

  static async loadMostPlayed(): Promise<Map<string, number>> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.MOST_PLAYED);
      return raw ? new Map(Object.entries(JSON.parse(raw))) : new Map();
    } catch {
      return new Map();
    }
  }

  // ─── Songs Cache ──────────────────────────────────────────────────────────

  static async saveSongs(songs: Song[]): Promise<void> {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEYS.SONGS_CACHE,
        JSON.stringify(songs),
      );
    } catch (e) {
      console.warn('[StorageService] saveSongs failed', e);
    }
  }

  static async loadSongs(): Promise<Song[]> {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEYS.SONGS_CACHE);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  // ─── Nuclear clear ────────────────────────────────────────────────────────

  static async clearAll(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(Object.values(STORAGE_KEYS));
    } catch (e) {
      console.warn('[StorageService] clearAll failed', e);
    }
  }
}