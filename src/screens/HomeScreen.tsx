import React, { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Linking,
  SectionList,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { usePlayer } from '../hooks/usePlayer';
import { SongItem } from '../components/songs/SongItem';
import { SongCard } from '../components/songs/SongCard';
import { EmptyState } from '../components/common/EmptyState';
import { AddToPlaylistModal } from '../components/common/AddToPlaylistModal';
import { SongOptionsSheet } from '../components/songs/SongOptionsSheet';
import { Song } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../utils/colors';
import { Clock, TrendingUp, Music2, Heart, Mic2, Disc, Timer, ArrowUpDown } from 'lucide-react-native';
import { getGreeting } from '../utils/formatTime';

type SectionItem = Song | Song[] | null;

interface HomeSection {
  key: 'header' | 'recent' | 'mostPlayed' | 'allSongs';
  data: readonly SectionItem[];
}

export function HomeScreen() {
  const nav = useNavigation<any>();
  const { play } = usePlayer();

  const {
    songs,
    recentlyPlayed,
    getMostPlayedSongs,
    getFavoriteSongs,
    hasPermission,
    isScanning,
    syncSongs,
    sortMode,
    setSortMode,
    getSortedSongs,
    mostPlayed: storeMostPlayed,
    favorites: storeFavorites,
  } = useLibraryStore();

  const currentSong = usePlayerStore((s) => s.currentSong);

  const [addSongModalVisible, setAddSongModalVisible] = useState(false);
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);

  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  // ── Memoized derived data ─────────────────────────────────────────────────

  const mostPlayed = useMemo(
    () => getMostPlayedSongs(10),
    [songs, storeMostPlayed],
  );

  const favorites = useMemo(
    () => getFavoriteSongs(),
    [songs, storeFavorites],
  );

  const sortedSongs = useMemo(
    () => getSortedSongs(),
    [songs, sortMode, getSortedSongs],
  );

  const sections: HomeSection[] = useMemo(() => {
    const list: HomeSection[] = [{ key: 'header', data: [null] }];

    if (recentlyPlayed.length > 0) {
      list.push({ key: 'recent', data: [recentlyPlayed.slice(0, 10)] });
    }
    if (mostPlayed.length > 0) {
      list.push({ key: 'mostPlayed', data: [mostPlayed] });
    }
    list.push({ key: 'allSongs', data: sortedSongs });

    return list;
  }, [sortedSongs, recentlyPlayed, mostPlayed]);

  // ── Sync on mount ─────────────────────────────────────────────────────────

  const syncRef = useRef(syncSongs);
  syncRef.current = syncSongs;

  useEffect(() => {
    if (hasPermission) {
      syncRef.current().catch(console.warn);
    }
  }, [hasPermission]);

  // ── Handlers ──────────────────────────────────────────────────────────────

  const handleOpenAddPlaylist = useCallback((song: Song) => {
    setSelectedSongId(song.id);
    setAddSongModalVisible(true);
  }, []);

  const handlePlay = useCallback(
    (song: Song, queue: Song[], contextType: string = 'library', contextLabel: string = 'All Songs') => {
      play(song, queue, { type: contextType as any, label: contextLabel }, true);
    },
    [play],
  );

  const handleShowOptions = useCallback((song: Song) => {
    setOptionsSong(song);
    setOptionsVisible(true);
  }, []);

  // ── Permission / empty states ─────────────────────────────────────────────

  if (!hasPermission) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <Text style={styles.title}>Your Library</Text>
        </View>
        <EmptyState
          icon={<Music2 size={48} color={Colors.textTertiary} />}
          title="Storage access needed"
          subtitle="Echo needs permission to find your music files."
          action={{
            label: 'Open Settings',
            onPress: () => Linking.openSettings(),
          }}
        />
      </SafeAreaView>
    );
  }

  if (songs.length === 0 && !isScanning) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.header}>
          <Text style={styles.greeting}>{getGreeting()}</Text>
          <Text style={styles.title}>Your Library</Text>
        </View>
        <EmptyState
          icon={<Music2 size={48} color={Colors.textTertiary} />}
          title="No songs found"
          subtitle="Add audio files to your device and pull down to refresh."
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root}>
      <SectionList<SectionItem, HomeSection>
        sections={sections}
        extraData={currentSong?.id}
        maxToRenderPerBatch={10}
        windowSize={5}
        initialNumToRender={12}
        removeClippedSubviews={true}
        keyExtractor={(item, index) => {
          if (item === null) return `header-${index}`;
          if (Array.isArray(item)) return `carousel-${index}`;
          return (item as Song).id;
        }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl
            refreshing={isScanning}
            onRefresh={syncSongs}
            colors={[Colors.accent]}
            tintColor={Colors.accent}
            progressBackgroundColor={Colors.card}
          />
        }
        renderSectionHeader={({ section }) => {
          switch (section.key) {
            case 'header':
              return (
                <View>
                  <View style={styles.header}>
                    <View>
                      <Text style={styles.greeting}>{getGreeting()}</Text>
                      <Text style={styles.title}>Your Library</Text>
                    </View>
                    <View style={styles.badge}>
                      <Text style={styles.badgeNum}>{songs.length}</Text>
                      <Text style={styles.badgeLbl}>songs</Text>
                    </View>
                  </View>

                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.sortScroll}
                  >
                      <Text style={styles.sortLabel}>Sort By</Text>
                      {(
                        [
                          { id: 'title', label: 'Title', icon: ArrowUpDown },
                          { id: 'artist', label: 'Artist', icon: Mic2 },
                          { id: 'album', label: 'Album', icon: Disc },
                          { id: 'dateAdded', label: 'Added', icon: Clock },
                          { id: 'duration', label: 'Duration', icon: Timer },
                        ] as const
                      ).map((opt) => {
                        const isSortedActive = sortMode === opt.id;
                        const IconComponent = opt.icon;
                        return (
                          <TouchableOpacity
                            key={opt.id}
                            style={[
                              styles.sortPill,
                              isSortedActive && styles.sortPillActive,
                            ]}
                            onPress={() => setSortMode(opt.id)}
                            activeOpacity={0.7}
                          >
                            <IconComponent size={12} color={isSortedActive ? Colors.background : Colors.textSecondary} />
                            <Text
                              style={[
                                styles.sortPillText,
                                isSortedActive && styles.sortPillTextActive,
                              ]}
                            >
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </ScrollView>
                </View>
              );

            case 'recent':
              return (
                <View style={styles.sectionHeaderRow}>
                  <Clock size={14} color={Colors.accent} />
                  <Text style={styles.sectionTitle}>Recently Played</Text>
                </View>
              );

            case 'mostPlayed':
              return (
                <View style={styles.sectionHeaderRow}>
                  <TrendingUp size={14} color={Colors.accent} />
                  <Text style={styles.sectionTitle}>Most Played</Text>
                </View>
              );

            case 'allSongs':
              return (
                <View style={styles.sectionHeaderRow}>
                  <Music2 size={14} color={Colors.accent} />
                  <Text style={styles.sectionTitle}>All Songs</Text>
                </View>
              );

            default:
              return null;
          }
        }}
        renderItem={({ item, section }) => {
          if (section.key === 'header') return null;

          if (section.key === 'recent' || section.key === 'mostPlayed') {
            const list = item as unknown as Song[];
            const carouselQ = section.key === 'recent' ? recentlyPlayed : mostPlayed;
            return (
              <FlatList
                horizontal
                data={list}
                keyExtractor={(s) => `${section.key}-${s.id}`}
                showsHorizontalScrollIndicator={false}
                extraData={currentSong?.id}
                renderItem={({ item: song }) => (
                  <SongCard
                    song={song}
                    onPress={() => handlePlay(
                      song, 
                      carouselQ, 
                      section.key === 'recent' ? 'recent' : 'mostPlayed', 
                      section.key === 'recent' ? 'Recently Played' : 'Most Played'
                    )}
                    isActive={currentSong?.id === song.id}
                  />
                )}
                contentContainerStyle={styles.hList}
                initialNumToRender={5}
                maxToRenderPerBatch={5}
                windowSize={3}
              />
            );
          }

          if (item === null) return null;

          const song = item as Song;

          return (
            <SongItem
              song={song}
              onPress={() => handlePlay(song, sortedSongs, 'library', 'All Songs')}
              isActive={currentSong?.id === song.id}
              onShowOptions={handleShowOptions}
            />
          );
        }}
      />

      {selectedSongId && (
        <AddToPlaylistModal
          visible={addSongModalVisible}
          songId={selectedSongId}
          onClose={() => {
            setAddSongModalVisible(false);
            setSelectedSongId(null);
          }}
        />
      )}

      <SongOptionsSheet
        visible={optionsVisible}
        song={optionsSong}
        onClose={() => {
          setOptionsVisible(false);
          setOptionsSong(null);
        }}
        onAddToPlaylist={handleOpenAddPlaylist}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scroll: {
    paddingBottom: 140,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.lg,
  },
  greeting: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginBottom: 4,
  },
  title: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  badge: {
    alignItems: 'center',
    backgroundColor: Colors.accentDim,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.accent + '33',
  },
  badgeNum: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.accent,
  },
  badgeLbl: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  sortScroll: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.sm,
    gap: Spacing.xs,
    alignItems: 'center',
  },
  sortLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textTertiary,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginRight: Spacing.sm,
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255,255,255,0.02)',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sortPillActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
  },
  sortPillText: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  sortPillTextActive: {
    color: Colors.background,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  hList: {
    paddingHorizontal: Spacing.lg,
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
  },
});