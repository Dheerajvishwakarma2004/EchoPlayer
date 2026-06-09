import React from 'react';
import {
  Modal, View, Text, StyleSheet, TouchableOpacity,
  FlatList, TouchableWithoutFeedback
} from 'react-native';
import { usePlaylistStore } from '../../store/playlistStore';
import { useLibraryStore } from '../../store/libraryStore';
import { Colors, Spacing, FontSize, BorderRadius } from '../../utils/colors';
import { Plus, X, ListMusic, Check } from 'lucide-react-native';

interface AddToPlaylistModalProps {
  visible: boolean;
  songId: string;
  onClose: () => void;
}

export function AddToPlaylistModal({ visible, songId, onClose }: AddToPlaylistModalProps) {
  const { playlists, addSong } = usePlaylistStore();
  const { songs } = useLibraryStore();

  const handleAdd = (playlistId: string) => {
    addSong(playlistId, songId);
    onClose();
  };

  // Create a fast lookup set for valid library songs
  const validSongsSet = React.useMemo(() => new Set(songs.map(s => s.id)), [songs]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.content}>
              <View style={styles.header}>
                <Text style={styles.title}>Add to Playlist</Text>
                <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                  <X size={24} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>

              {playlists.length === 0 ? (
                <View style={styles.empty}>
                  <ListMusic size={48} color={Colors.textTertiary} style={{ marginBottom: 12 }} />
                  <Text style={styles.emptyText}>You don't have any playlists yet.</Text>
                  <Text style={styles.emptySubtext}>Create one from the Playlists tab.</Text>
                </View>
              ) : (
                <FlatList
                  data={playlists}
                  keyExtractor={item => item.id}
                  showsVerticalScrollIndicator={false}
                  renderItem={({ item }) => {
                    const isAdded = item.songIds.includes(songId);
                    const validSongCount = item.songIds.filter(id => validSongsSet.has(id)).length;
                    
                    return (
                      <TouchableOpacity
                        style={styles.item}
                        onPress={() => !isAdded && handleAdd(item.id)}
                        activeOpacity={isAdded ? 1 : 0.7}
                      >
                        <View style={styles.iconContainer}>
                          <ListMusic size={20} color={isAdded ? Colors.textTertiary : Colors.accent} />
                        </View>
                        <View style={styles.itemInfo}>
                          <Text style={[styles.itemName, isAdded && styles.addedText]}>
                            {item.name}
                          </Text>
                          <Text style={styles.itemCount}>
                            {validSongCount} {validSongCount === 1 ? 'song' : 'songs'}
                          </Text>
                        </View>
                        {isAdded ? (
                          <Check size={20} color={Colors.textTertiary} />
                        ) : (
                          <Plus size={20} color={Colors.accent} />
                        )}
                      </TouchableOpacity>
                    );
                  }}
                  contentContainerStyle={styles.list}
                />
              )}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  content: {
    backgroundColor: Colors.surfaceElevated,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.xxl,
    maxHeight: '70%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    marginBottom: Spacing.md,
  },
  title: {
    fontSize: FontSize.lg,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  empty: {
    padding: Spacing.xl,
    alignItems: 'center',
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: FontSize.md,
    fontWeight: '600',
    marginBottom: 4,
  },
  emptySubtext: {
    color: Colors.textTertiary,
    fontSize: FontSize.sm,
  },
  list: {
    paddingHorizontal: Spacing.md,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    gap: Spacing.md,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  itemInfo: {
    flex: 1,
    gap: 4,
  },
  itemName: {
    fontSize: FontSize.base,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  itemCount: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  addedText: {
    color: Colors.textTertiary,
  },
});
