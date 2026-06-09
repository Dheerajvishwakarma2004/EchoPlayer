import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useLibraryStore } from '../store/libraryStore';
import { usePlayerStore } from '../store/playerStore';
import { usePlayer } from '../hooks/usePlayer';
import { SongItem } from '../components/songs/SongItem';
import { EmptyState } from '../components/common/EmptyState';
import { AddToPlaylistModal } from '../components/common/AddToPlaylistModal';
import { SongOptionsSheet } from '../components/songs/SongOptionsSheet';
import { Song } from '../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../utils/colors';
import { Heart } from 'lucide-react-native';

export function FavoritesScreen() {
  const nav = useNavigation<any>();
  const { getFavoriteSongs } = useLibraryStore();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const { play } = usePlayer();
  const [addSongModalVisible, setAddSongModalVisible] = useState(false);
  const [selectedSongId, setSelectedSongId] = useState<string | null>(null);

  const [optionsSong, setOptionsSong] = useState<Song | null>(null);
  const [optionsVisible, setOptionsVisible] = useState(false);

  const favs = getFavoriteSongs();

  const handleOpenAddPlaylist = useCallback((song: Song) => {
    setSelectedSongId(song.id);
    setAddSongModalVisible(true);
  }, []);

  const handleShowOptions = useCallback((song: Song) => {
    setOptionsSong(song);
    setOptionsVisible(true);
  }, []);

  const handlePlay = useCallback(
    (song: Song) => {
      play(song, favs, { type: 'favorites', label: 'Favorites' }, true);
    },
    [favs, play],
  );

  const personalizedSubtitle = useMemo(() => {
    if (favs.length === 0) return 'Your handpicked soundtrack';
    if (favs.length < 5) return 'A clean, growing collection of your anthems.';
    if (favs.length < 15) return 'The soundtrack of your daily highlights.';
    return 'Your absolute favorite heavy rotation list.';
  }, [favs.length]);

  return (
    <SafeAreaView style={styles.root}>
      {favs.length > 0 && <View style={styles.ambientGlow} />}

      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>Favorites</Text>
          <View style={styles.heartPulseContainer}>
            <Heart size={20} color={Colors.error} fill={Colors.error} />
          </View>
        </View>
        
        <Text style={styles.subtitle}>{personalizedSubtitle}</Text>
        
        {favs.length > 0 && (
          <View style={styles.countPill}>
            <Text style={styles.countText}>
              {favs.length} {favs.length === 1 ? 'track' : 'tracks'}
            </Text>
          </View>
        )}
      </View>

      {favs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <EmptyState
            icon={
              <View style={styles.heartCircle}>
                <Heart size={38} color={Colors.error} fill="rgba(239, 68, 68, 0.1)" />
              </View>
            }
            title="Keep a seat warm..."
            subtitle="Your favorite tracks will live here. Tap the heart icon on the player screen or in any song's options menu to start building your personal sanctuary."
            action={{
              label: 'Explore Songs',
              onPress: () => nav.navigate('Home'),
            }}
          />
        </View>
      ) : (
        <FlatList
          data={favs}
          keyExtractor={(item) => item.id}
          extraData={currentSong?.id}
          renderItem={({ item }) => (
            <SongItem
              song={item}
              onPress={() => handlePlay(item)}
              isActive={currentSong?.id === item.id}
              onShowOptions={handleShowOptions}
            />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.list}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
        />
      )}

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
  ambientGlow: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '40%',
    height: '25%',
    backgroundColor: 'rgba(239, 68, 68, 0.04)',
    borderBottomLeftRadius: 999,
  },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  titleRow: {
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
  heartPulseContainer: {
    padding: 6,
    borderRadius: BorderRadius.md,
    backgroundColor: 'rgba(239, 68, 68, 0.06)',
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
    lineHeight: 18,
  },
  countPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
  },
  countText: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  heartCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(239, 68, 68, 0.05)',
    borderWidth: 1.5,
    borderColor: 'rgba(239, 68, 68, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  list: {
    paddingBottom: 140,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
  },
});