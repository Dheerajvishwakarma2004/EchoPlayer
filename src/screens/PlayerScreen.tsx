import React, { useState, useCallback, useEffect, useRef, useMemo, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Dimensions,
  ScrollView,
  PanResponder,
  Animated,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import TrackPlayer from 'react-native-track-player';
import { usePlayer } from '../hooks/usePlayer';
import { usePlayerStore } from '../store/playerStore';
import { useLibraryStore } from '../store/libraryStore';
import { Song } from '../types';
import { SeekBar } from '../components/player/SeekBar';
import { VolumeSlider } from '../components/player/VolumeSlider';
import { AddToPlaylistModal } from '../components/common/AddToPlaylistModal';
import { SongOptionsSheet } from '../components/songs/SongOptionsSheet';
import { AudioService } from '../services/AudioService';
import { Colors, Spacing, FontSize, BorderRadius } from '../utils/colors';
import { formatDuration } from '../utils/formatTime';
import {
  ChevronDown,
  Heart,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Music,
  MoreVertical,
  Mic,
  ListMusic,
} from 'lucide-react-native';

const { width } = Dimensions.get('window');
const ART_SIZE = width - Spacing.xl * 2.5;

// Removed MetadataCard as requested by user

export function PlayerScreen() {
  const nav = useNavigation<any>();

  const {
    currentSong,
    isPlaying,
    isLoading,
    position,
    duration,
    shuffleMode,
    repeatMode,
    next,
    previous,
    seekTo,
    togglePlay,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();

  const { isFavorite, toggleFavorite } = useLibraryStore();

  const volume = usePlayerStore((s) => s.volume);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const queue = usePlayerStore((s) => s.queue);

  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showLyrics, setShowLyrics] = useState(false);
  const [scrubTime, setScrubTime] = useState<number | null>(null);

  const [optionsVisible, setOptionsVisible] = useState(false);

  const handleOpenAddPlaylist = useCallback(() => {
    setShowPlaylistModal(true);
  }, []);

  // Swipe state removed

  // Sync initial volume from TrackPlayer
  useEffect(() => {
    TrackPlayer.getVolume()
      .then((v) => setVolume(v))
      .catch(() => { });
  }, [setVolume]);

  const handleVolumeChange = useCallback(
    (vol: number) => {
      setVolume(vol);
      AudioService.setVolume(vol).catch(() => { });
    },
    [setVolume],
  );

  const handleScrub = useCallback((s: number) => setScrubTime(s), []);
  const handleSeek = useCallback(
    async (s: number) => {
      await seekTo(s);
      setScrubTime(null);
    },
    [seekTo],
  );

  // Reset page when track changes removed

  if (!currentSong) {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.emptyWrap}>
          <View style={styles.emptyIconCircle}>
            <Music size={32} color={Colors.accent} />
          </View>
          <Text style={styles.emptyTitle}>Your stage is empty</Text>
          <Text style={styles.emptySubtitle}>
            Select a track from your library or search to start playing.
          </Text>
        </SafeAreaView>
      </View>
    );
  }

  const fav = isFavorite(currentSong.id);
  const activeDuration = duration > 0 ? duration : (currentSong.duration ?? 0);

  return (
    <View style={styles.root}>
      {/* Ambient background blur */}
      {currentSong.artwork && (
        <View style={StyleSheet.absoluteFillObject}>
          <Image
            source={{ uri: currentSong.artwork }}
            style={[StyleSheet.absoluteFillObject, { opacity: 0.15 }]}
            blurRadius={Platform.OS === 'ios' ? 40 : 20}
            resizeMode="cover"
          />
          <View style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(0,0,0,0.82)' }]} />
        </View>
      )}

      <SafeAreaView style={styles.safe}>

        {/* ── Top bar ── */}
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => nav.goBack()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.headerBtn}
            activeOpacity={0.7}
          >
            <ChevronDown size={24} color={Colors.textPrimary} />
          </TouchableOpacity>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.nowPlayingLabel}>Now Playing</Text>
          </View>

          <View style={styles.headerRightActions}>
            <TouchableOpacity
              onPress={() => nav.navigate('Queue')}
              hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
              style={styles.headerBtn}
              activeOpacity={0.7}
            >
              <ListMusic size={20} color={Colors.textPrimary} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setOptionsVisible(true)}
              hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
              style={styles.headerBtn}
              activeOpacity={0.7}
            >
              <MoreVertical size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* ── Artwork Section ── */}
        <View style={styles.artSection}>
          <View style={styles.swiperContainer}>
            {/* Page 0: Artwork or Lyrics */}
            <View style={styles.artPage}>
              <View style={styles.artOuterRing}>
                {showLyrics ? (
                  <View style={[styles.art, styles.lyricsContainer]}>
                    <ScrollView
                      showsVerticalScrollIndicator={false}
                      contentContainerStyle={styles.lyricsScrollContent}
                    >
                      {currentSong.lyrics ? (
                        <Text style={styles.lyricsText}>{currentSong.lyrics}</Text>
                      ) : (
                        <View style={styles.noLyricsWrap}>
                          <Mic
                            size={36}
                            color={Colors.textTertiary}
                            style={{ marginBottom: Spacing.xs }}
                          />
                          <Text style={styles.noLyricsText}>
                            No lyrics available for this song
                          </Text>
                        </View>
                      )}
                    </ScrollView>
                  </View>
                ) : currentSong.artwork ? (
                  <Image source={{ uri: currentSong.artwork }} style={styles.art} />
                ) : (
                  <View style={[styles.art, styles.artPlaceholder]}>
                    <Music size={64} color={Colors.accent} />
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>

        {/* ── Song metadata row ── */}
        <View style={styles.metadataSection}>
          <View style={styles.songMeta}>
            <Text style={styles.songTitle} numberOfLines={1}>
              {currentSong.title}
            </Text>
            <Text style={styles.songArtist} numberOfLines={1}>
              {currentSong.artist ?? 'Unknown Artist'}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setShowLyrics(!showLyrics)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={[
              styles.metaActionBtn,
              showLyrics && styles.metaActionBtnActive,
            ]}
            activeOpacity={0.7}
          >
            <Mic size={22} color={showLyrics ? Colors.accent : Colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => toggleFavorite(currentSong.id)}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={styles.metaActionBtn}
            activeOpacity={0.7}
          >
            <Heart
              size={24}
              color={fav ? Colors.error : Colors.textSecondary}
              fill={fav ? Colors.error : 'transparent'}
            />
          </TouchableOpacity>
        </View>

        {/* ── Control panel ── */}
        <View style={styles.controlPanel}>
          {/* SeekBar */}
          <View style={styles.seekWrap}>
            <SeekBar
              progress={position}
              duration={activeDuration}
              onSeek={handleSeek}
              onScrub={handleScrub}
            />
            <View style={styles.timeRow}>
              <Text style={styles.timeText}>
                {formatDuration(scrubTime !== null ? scrubTime : position)}
              </Text>
              <Text style={styles.timeText}>{formatDuration(activeDuration)}</Text>
            </View>
          </View>

          {/* Transport controls */}
          <View style={styles.controls}>
            {/* Shuffle */}
            <TouchableOpacity
              style={styles.sideBtn}
              onPress={toggleShuffle}
              activeOpacity={0.7}
            >
              <Shuffle
                size={20}
                color={shuffleMode === 'on' ? Colors.accent : Colors.textSecondary}
              />
              {/* Indicator dot below icon — not overlapping anything */}
              {shuffleMode === 'on' && <View style={styles.modeDot} />}
            </TouchableOpacity>

            {/* Skip back */}
            <TouchableOpacity
              style={styles.skipBtn}
              onPress={previous}
              activeOpacity={0.75}
            >
              <SkipBack size={28} color={Colors.textPrimary} fill={Colors.textPrimary} />
            </TouchableOpacity>

            {/* Play / Pause */}
            <TouchableOpacity
              style={styles.playBtn}
              onPress={togglePlay}
              activeOpacity={0.9}
            >
              {isLoading ? (
                <ActivityIndicator size="small" color={Colors.background} />
              ) : isPlaying ? (
                <Pause size={28} color={Colors.background} fill={Colors.background} />
              ) : (
                <Play size={28} color={Colors.background} fill={Colors.background} />
              )}
            </TouchableOpacity>

            {/* Skip forward */}
            <TouchableOpacity
              style={styles.skipBtn}
              onPress={next}
              activeOpacity={0.75}
            >
              <SkipForward size={28} color={Colors.textPrimary} fill={Colors.textPrimary} />
            </TouchableOpacity>

            {/* Repeat */}
            <TouchableOpacity
              style={styles.sideBtn}
              onPress={cycleRepeat}
              activeOpacity={0.7}
            >
              {repeatMode === 'track' ? (
                <Repeat1 size={20} color={Colors.accent} />
              ) : (
                <Repeat
                  size={20}
                  color={repeatMode === 'queue' ? Colors.accent : Colors.textSecondary}
                />
              )}
              {repeatMode !== 'off' && <View style={styles.modeDot} />}
            </TouchableOpacity>
          </View>

          {/* Volume */}
          <View style={styles.volumeWrap}>
            <VolumeSlider 
              volume={volume} 
              onVolumeChange={handleVolumeChange} 
              onVolumeScrub={(vol) => setVolume(vol)}
            />
          </View>
        </View>

      </SafeAreaView>

      <AddToPlaylistModal
        visible={showPlaylistModal}
        songId={currentSong.id}
        onClose={() => setShowPlaylistModal(false)}
      />

      <SongOptionsSheet
        visible={optionsVisible}
        song={currentSong}
        onClose={() => setOptionsVisible(false)}
        onAddToPlaylist={handleOpenAddPlaylist}
        hideDelete={true}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  safe: {
    flex: 1,
    justifyContent: 'space-between',
  },

  // ── Empty state ──
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.md,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: Spacing.sm,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  emptySubtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    paddingHorizontal: Spacing.lg,
  },

  // ── Top bar ──
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    position: 'relative',
  },
  headerRightActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  headerTitleContainer: {
    alignItems: 'center',
  },
  nowPlayingLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 2,
  },


  // ── Art section ──
  artSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
  },
  swiperContainer: {
    width: width,
    height: ART_SIZE + 12,
    position: 'relative',
    overflow: 'hidden',
  },
  artPage: {
    width: width,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    top: 0,
    bottom: 0,
  },
  artOuterRing: {
    padding: 6,
    borderRadius: BorderRadius.xl + 4,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  art: {
    width: ART_SIZE,
    height: ART_SIZE,
    borderRadius: BorderRadius.xl,
  },
  artPlaceholder: {
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  lyricsContainer: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  lyricsScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.sm,
  },
  lyricsText: {
    fontSize: FontSize.base - 1,
    lineHeight: 24,
    color: Colors.textPrimary,
    textAlign: 'center',
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  noLyricsWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
  },
  noLyricsText: {
    fontSize: FontSize.sm,
    color: Colors.textTertiary,
    textAlign: 'center',
    fontWeight: '500',
  },
  metadataCard: {
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: Spacing.md,
    borderRadius: BorderRadius.xl,
    width: ART_SIZE,
    height: ART_SIZE,
    justifyContent: 'center',
  },
  cardHeader: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textTertiary,
    letterSpacing: 1.2,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  cardScroll: {
    gap: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  cardRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  cardLabel: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  cardVal: {
    fontSize: FontSize.sm,
    color: Colors.textPrimary,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
    marginLeft: Spacing.md,
  },

  // ── Dots ──
  dotsIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    marginTop: Spacing.md,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.textTertiary,
  },
  dotActive: {
    backgroundColor: Colors.accent,
    width: 14,
  },

  // ── Metadata row ──
  metadataSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl + 6,
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  songMeta: {
    flex: 1,
    gap: 3,
  },
  songTitle: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  songArtist: {
    fontSize: FontSize.base,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  metaActionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaActionBtnActive: {
    borderColor: Colors.accent,
    backgroundColor: 'rgba(45,232,208,0.05)',
  },

  // ── Control panel ──
  controlPanel: {
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.05)',
    borderRadius: BorderRadius.xl + 6,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 6,
  },
  seekWrap: {
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.xs,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  timeText: {
    fontSize: FontSize.xs,
    fontWeight: '500',
    color: Colors.textTertiary,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xs,
  },

  // sideBtn: fixed height, no overflow, dot sits cleanly below icon
  sideBtn: {
    width: 44,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  // Replaces activeDot — sits inside sideBtn gap, never overlaps neighbours
  modeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.accent,
  },
  skipBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.02)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  volumeWrap: {
    marginTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.04)',
    paddingTop: Spacing.sm,
  },
});