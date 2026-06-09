import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, Modal, Animated,
  TouchableWithoutFeedback, Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { usePlayerStore } from '../store/playerStore';
import { useToastStore } from '../store/toastStore';
import { MediaScanner } from '../services/MediaScanner';
import { StorageService } from '../services/StorageService';


import { AudioService } from '../services/AudioService';
import { showCustomAlert } from '../store/alertStore';
import { Colors, Spacing, FontSize, BorderRadius } from '../utils/colors';
import {
  Library, RefreshCw, Music2, Info,
  ChevronRight, Settings, Trash2, Timer, Heart, ListMusic,
} from 'lucide-react-native';
import TrackPlayer from 'react-native-track-player';
import * as FileSystemLegacy from 'expo-file-system/legacy';
import { ARTWORK_DIR, PLAYLIST_DIR } from '../utils/constants';

const { width } = Dimensions.get('window');

function getDocDir(): string {
  const base = FileSystemLegacy.documentDirectory ?? '';
  return base.endsWith('/') ? base : base + '/';
}

export function SettingsScreen() {
  const { songs, setSongs, setScanning } = useLibraryStore();
  const [isRescanning, setIsRescanning] = useState(false);

  const playlists = usePlaylistStore((s) => s.playlists);
  const favorites = useLibraryStore((s) => s.favorites);
  const mostPlayed = useLibraryStore((s) => s.mostPlayed);
  const topSong = useLibraryStore((s) => s.getMostPlayedSongs(1)[0] ?? null);

  const toast = useToastStore();



  const rescan = async () => {
    if (isRescanning) return;
    try {
      setIsRescanning(true);
      setScanning(true);
      const fresh = await MediaScanner.scanSongs();
      setSongs(fresh);
      await StorageService.saveSongs(fresh);
      showCustomAlert(
        'Scan Complete',
        `Found ${fresh.length} ${fresh.length === 1 ? 'track' : 'tracks'} on your device.`,
      );
    } catch (err) {
      console.warn('[Settings] rescan failed', err);
      showCustomAlert(
        'Scan Failed',
        'Something went wrong while scanning. Please check media permissions.',
      );
    } finally {
      setScanning(false);
      setIsRescanning(false);
    }
  };

  const handleClearData = () => {
    showCustomAlert(
      'Clear App Data',
      'This will permanently delete your playlists, favorites, history and cache. Your music files will NOT be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear Data',
          style: 'destructive',
          onPress: async () => {
            try {
              await TrackPlayer.reset();
              await StorageService.clearAll();

              useLibraryStore.setState({
                songs: [],
                favorites: new Set(),
                recentlyPlayed: [],
                mostPlayed: new Map(),
              });
              usePlaylistStore.setState({ playlists: [] });
              usePlayerStore.setState({
                currentSong: null,
                isPlaying: false,
                position: 0,
                duration: 0,
                queue: [],
                queueIndex: 0,
                isLoading: false,
                isMiniPlayerVisible: false,
                playbackRate: 1.0,
              });

              const docDir = getDocDir();

              const playlistDir = docDir + PLAYLIST_DIR;
              const plDirInfo = await FileSystemLegacy.getInfoAsync(playlistDir);
              if (plDirInfo.exists) {
                await FileSystemLegacy.deleteAsync(playlistDir, { idempotent: true }).catch(() => { });
              }

              const artDir = docDir + ARTWORK_DIR;
              const artDirInfo = await FileSystemLegacy.getInfoAsync(artDir);
              if (artDirInfo.exists) {
                await FileSystemLegacy.deleteAsync(artDir, { idempotent: true }).catch(() => { });
              }

              showCustomAlert('Data Cleared', 'All application data has been successfully cleared.');
            } catch (err) {
              console.warn('[Settings] clearAll error', err);
              showCustomAlert('Error', 'Failed to clear application data.');
            }
          },
        },
      ],
    );
  };



  // Telemetry metrics
  const totalPlayCount = Array.from(mostPlayed.values()).reduce((a, b) => a + b, 0);
  const avgDuration = songs.length > 0
    ? songs.reduce((acc, s) => acc + s.duration, 0) / songs.length
    : 0;
  const totalListeningSeconds = avgDuration * totalPlayCount;
  const listeningHours = (totalListeningSeconds / 3600).toFixed(1);

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.ambientGlow} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTitleRow}>
            <Text style={styles.title}>Settings</Text>
            <View style={styles.settingsIconBg}>
              <Settings size={20} color={Colors.accent} />
            </View>
          </View>
          <Text style={styles.headerDesc}>
            Customize and manage your local offline listening center.
          </Text>
        </View>

        {/* Media Source */}
        <Text style={styles.sectionLabel}>MEDIA SOURCE</Text>
        <View style={styles.glassCard}>
          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: Colors.accentDim }]}>
              <Library size={18} color={Colors.accent} />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Total Indexed Tracks</Text>
              <Text style={styles.rowSub}>Audio files synchronized in storage</Text>
            </View>
            <Text style={styles.rowValue}>
              {songs.length} {songs.length === 1 ? 'track' : 'tracks'}
            </Text>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity
            style={styles.row}
            onPress={rescan}
            disabled={isRescanning}
            activeOpacity={0.8}
          >
            <View style={[styles.rowIcon, { backgroundColor: Colors.accentDim }]}>
              {isRescanning ? (
                <ActivityIndicator size="small" color={Colors.accent} />
              ) : (
                <RefreshCw size={18} color={Colors.accent} />
              )}
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Rescan Device Storage</Text>
              <Text style={styles.rowSub}>
                {isRescanning ? 'Scanning folders...' : 'Search device for new audio tracks'}
              </Text>
            </View>
            <ChevronRight size={16} color={Colors.textTertiary} />
          </TouchableOpacity>
        </View>



        {/* Telemetry */}
        <Text style={styles.sectionLabel}>TELEMETRY & STATISTICS</Text>
        <View style={styles.statsGrid}>
          <View style={styles.statsCard}>
            <View style={[styles.statsIconBg, { backgroundColor: Colors.accentDim }]}>
              <Library size={16} color={Colors.accent} />
            </View>
            <Text style={styles.statsVal}>{songs.length}</Text>
            <Text style={styles.statsLabel}>Indexed Tracks</Text>
          </View>

          <View style={styles.statsCard}>
            <View style={[styles.statsIconBg, { backgroundColor: Colors.accentDim }]}>
              <ListMusic size={16} color={Colors.accent} />
            </View>
            <Text style={styles.statsVal}>{playlists.length}</Text>
            <Text style={styles.statsLabel}>Playlists</Text>
          </View>

          <View style={styles.statsCard}>
            <View style={[styles.statsIconBg, { backgroundColor: 'rgba(239,68,68,0.08)' }]}>
              <Heart size={16} color={Colors.error} />
            </View>
            <Text style={styles.statsVal}>{favorites.size}</Text>
            <Text style={styles.statsLabel}>Favorites</Text>
          </View>

          <View style={styles.statsCard}>
            <View style={[styles.statsIconBg, { backgroundColor: Colors.accentDim }]}>
              <Timer size={16} color={Colors.accent} />
            </View>
            <Text style={styles.statsVal}>{listeningHours}h</Text>
            <Text style={styles.statsLabel}>Listening Time</Text>
          </View>
        </View>

        {topSong && (
          <View style={[styles.glassCard, { marginTop: Spacing.md }]}>
            <View style={styles.topSongRow}>
              <View style={styles.rowInfo}>
                <Text style={styles.topSongSub}>Most Played Track</Text>
                <Text style={styles.topSongTitle} numberOfLines={1}>
                  {topSong.title}
                </Text>
                <Text style={styles.topSongArtist} numberOfLines={1}>
                  {topSong.artist || 'Unknown Artist'}
                </Text>
              </View>
              <View style={styles.topSongCountBadge}>
                <Text style={styles.topSongCountVal}>{mostPlayed.get(topSong.id)}</Text>
                <Text style={styles.topSongCountLbl}>plays</Text>
              </View>
            </View>
          </View>
        )}

        {/* Audio Architecture */}
        <Text style={styles.sectionLabel}>AUDIO ARCHITECTURE</Text>
        <View style={styles.glassCard}>
          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: Colors.accentDim }]}>
              <Music2 size={18} color={Colors.accent} />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Player Core</Text>
              <Text style={styles.rowSub}>React Native Track Player Engine</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: Colors.accentDim }]}>
              <Info size={18} color={Colors.accent} />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Platform Integration</Text>
              <Text style={styles.rowSub}>Expo 54 Core SDK · Android MediaStore API</Text>
            </View>
          </View>
        </View>

        {/* System Storage */}
        <Text style={styles.sectionLabel}>SYSTEM STORAGE</Text>
        <View style={styles.glassCard}>
          <TouchableOpacity
            style={styles.row}
            onPress={handleClearData}
            activeOpacity={0.8}
          >
            <View style={[styles.rowIcon, { backgroundColor: 'rgba(239,68,68,0.08)' }]}>
              <Trash2 size={18} color={Colors.error} />
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Clear App Data</Text>
              <Text style={styles.rowSub}>
                Reset playlists, library cache and settings
              </Text>
            </View>
            <ChevronRight size={16} color={Colors.textTertiary} />
          </TouchableOpacity>
        </View>

        {/* About */}
        <Text style={styles.sectionLabel}>ABOUT</Text>
        <View style={styles.glassCard}>
          <View style={styles.row}>
            <View style={styles.rowIcon}>
              <Text style={styles.avatarTxt}>EP</Text>
            </View>
            <View style={styles.rowInfo}>
              <Text style={styles.rowLabel}>Echo Player</Text>
              <Text style={styles.rowSub}>Premium Minimalist Design</Text>
            </View>
            <View style={styles.versionBadge}>
              <Text style={styles.versionBadgeText}>v1.0.0</Text>
            </View>
          </View>
        </View>

        <Text style={styles.footer}>
          Crafted locally for pure high fidelity listening
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  ambientGlow: {
    position: 'absolute',
    top: 0,
    left: '25%',
    width: '50%',
    height: '20%',
    backgroundColor: Colors.accent,
    opacity: 0.04,
    borderRadius: 999,
  },
  scroll: {
    paddingBottom: 140,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  settingsIconBg: {
    padding: 6,
    borderRadius: BorderRadius.md,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  headerDesc: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  sectionLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textTertiary,
    letterSpacing: 1.2,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    marginTop: Spacing.md,
  },
  glassCard: {
    marginHorizontal: Spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.03)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    gap: Spacing.md,
  },
  rowIcon: {
    width: 38,
    height: 38,
    borderRadius: BorderRadius.lg,
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  rowInfo: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: FontSize.base,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  rowValue: {
    fontSize: FontSize.sm,
    color: Colors.accent,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  avatarTxt: {
    fontSize: FontSize.xs,
    fontWeight: '800',
    color: Colors.accent,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    marginHorizontal: Spacing.md,
  },
  timerBadge: {
    backgroundColor: 'rgba(45,232,208,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(45,232,208,0.2)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
    marginRight: 4,
  },
  timerBadgeText: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.accent,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
    justifyContent: 'space-between',
  },
  statsCard: {
    width: (width - Spacing.lg * 2 - Spacing.md) / 2,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.03)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  statsIconBg: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statsVal: {
    fontSize: FontSize.lg,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  statsLabel: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  topSongRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  topSongSub: {
    fontSize: 9,
    fontWeight: '800',
    color: Colors.accent,
    letterSpacing: 1.2,
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  topSongTitle: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  topSongArtist: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  topSongCountBadge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.md,
  },
  topSongCountVal: {
    fontSize: FontSize.base,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  topSongCountLbl: {
    fontSize: 9,
    fontWeight: '600',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
  },
  versionBadge: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 3,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  versionBadgeText: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textTertiary,
  },
  footer: {
    textAlign: 'center',
    color: Colors.textTertiary,
    fontSize: FontSize.xs,
    fontWeight: '500',
    marginTop: Spacing.xxl + 10,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
});