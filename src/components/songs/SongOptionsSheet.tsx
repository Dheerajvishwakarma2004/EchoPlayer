import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  Animated,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../../utils/colors';
import { Song } from '../../types';
import { useLibraryStore } from '../../store/libraryStore';
import { usePlayerStore } from '../../store/playerStore';
import { useToastStore } from '../../store/toastStore';
import { showCustomAlert } from '../../store/alertStore';
import { navigate } from '../../utils/navigationRef';
import { Heart, PlusCircle, MinusCircle, ListMusic, Info, Trash2, Music } from 'lucide-react-native';

interface Props {
  visible: boolean;
  song: Song | null;
  onClose: () => void;
  onAddToPlaylist: (song: Song) => void;
  onRemoveFromPlaylist?: (song: Song) => void;
  onRemoveFromQueue?: (song: Song) => void;
  onPlayNext?: (song: Song) => void;
  hideDelete?: boolean;
}

export function SongOptionsSheet({ visible, song, onClose, onAddToPlaylist, onRemoveFromPlaylist, onRemoveFromQueue, onPlayNext, hideDelete }: Props) {
  const { toggleFavorite, isFavorite, deleteSong } = useLibraryStore();
  const { addToQueueNext, addToQueueLast } = usePlayerStore();
  const toast = useToastStore();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(anim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(anim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, anim]);

  if (!song) return null;

  const handleClose = () => {
    Animated.timing(anim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(onClose);
  };

  const isFav = isFavorite(song.id);

  const handleToggleFavorite = () => {
    toggleFavorite(song.id);
    toast.show(isFav ? 'Removed from favorites' : 'Added to favorites');
    handleClose();
  };

  const handlePlayNext = () => {
    if (onPlayNext) {
      onPlayNext(song);
    } else {
      addToQueueNext(song);
    }
    toast.show('Playing next');
    handleClose();
  };

  const handleAddToQueue = () => {
    addToQueueLast(song);
    toast.show('Added to queue');
    handleClose();
  };

  const handleAddToPlaylistOption = () => {
    handleClose();
    setTimeout(() => {
      onAddToPlaylist(song);
    }, 250);
  };

  const handleRemoveFromPlaylistOption = () => {
    handleClose();
    setTimeout(() => {
      if (onRemoveFromPlaylist) {
        onRemoveFromPlaylist(song);
      }
    }, 250);
  };

  const handleRemoveFromQueueOption = () => {
    handleClose();
    setTimeout(() => {
      if (onRemoveFromQueue) {
        onRemoveFromQueue(song);
      }
    }, 250);
  };


  const handleDelete = () => {
    showCustomAlert(
      'Delete Song',
      `Are you sure you want to permanently delete "${song.title}"? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            handleClose();
            try {
              await deleteSong(song.id);
              toast.show('Deleted song');
            } catch (err) {
              toast.show('Failed to delete');
            }
          },
        },
      ]
    );
  };

  const backdropOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.7],
  });

  const sheetTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [600, 0],
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <TouchableWithoutFeedback onPress={handleClose}>
          <Animated.View style={[styles.backdrop, { opacity: backdropOpacity }]} />
        </TouchableWithoutFeedback>

        <Animated.View
          style={[
            styles.sheet,
            { transform: [{ translateY: sheetTranslateY }] },
          ]}
        >
          <View style={styles.dragPill} />

          <View style={styles.header}>
            {song.artwork ? (
              <Image source={{ uri: song.artwork }} style={styles.artwork} />
            ) : (
              <View style={styles.artworkFallback}>
                <Music size={24} color={Colors.textTertiary} />
              </View>
            )}
            <View style={styles.headerText}>
              <Text style={styles.title} numberOfLines={1}>
                {song.title}
              </Text>
              <Text style={styles.artist} numberOfLines={1}>
                {song.artist}
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.options}>
            <TouchableOpacity style={styles.row} onPress={handleToggleFavorite} activeOpacity={0.7}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(239,68,68,0.08)' }]}>
                <Heart size={20} color={Colors.error} fill={isFav ? Colors.error : 'transparent'} />
              </View>
              <Text style={styles.rowText}>
                {isFav ? 'Remove from Favorites' : 'Add to Favorites'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.row} onPress={handlePlayNext} activeOpacity={0.7}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(168,85,247,0.08)' }]}>
                <ListMusic size={20} color="#a855f7" />
              </View>
              <Text style={styles.rowText}>Play Next</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.row} onPress={handleAddToQueue} activeOpacity={0.7}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(168,85,247,0.08)' }]}>
                <ListMusic size={20} color="#a855f7" />
              </View>
              <Text style={styles.rowText}>Add to Queue</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.row} onPress={handleAddToPlaylistOption} activeOpacity={0.7}>
              <View style={[styles.iconWrap, { backgroundColor: 'rgba(45,232,208,0.08)' }]}>
                <PlusCircle size={20} color={Colors.accent} />
              </View>
              <Text style={styles.rowText}>Add to Playlist</Text>
            </TouchableOpacity>

            {onRemoveFromPlaylist && (
              <TouchableOpacity style={styles.row} onPress={handleRemoveFromPlaylistOption} activeOpacity={0.7}>
                <View style={[styles.iconWrap, { backgroundColor: 'rgba(239,68,68,0.08)' }]}>
                  <MinusCircle size={20} color={Colors.error} />
                </View>
                <Text style={styles.rowText}>Remove from this Playlist</Text>
              </TouchableOpacity>
            )}

            {onRemoveFromQueue && (
              <TouchableOpacity style={styles.row} onPress={handleRemoveFromQueueOption} activeOpacity={0.7}>
                <View style={[styles.iconWrap, { backgroundColor: 'rgba(239,68,68,0.08)' }]}>
                  <MinusCircle size={20} color={Colors.error} />
                </View>
                <Text style={styles.rowText}>Remove from Queue</Text>
              </TouchableOpacity>
            )}

            {!hideDelete && (
              <TouchableOpacity style={styles.row} onPress={handleDelete} activeOpacity={0.7}>
                <View style={[styles.iconWrap, { backgroundColor: 'rgba(239,68,68,0.08)' }]}>
                  <Trash2 size={20} color={Colors.error} />
                </View>
                <Text style={styles.rowText}>Delete from Device</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.bottomSpacer} />
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xxl,
    borderTopRightRadius: BorderRadius.xxl,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
    borderBottomWidth: 0,
  },
  dragPill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.border,
    alignSelf: 'center',
    marginBottom: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  artwork: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
  },
  artworkFallback: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  artist: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: Spacing.sm,
  },
  options: {
    gap: 2,
  },
  row: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    fontSize: FontSize.base,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  bottomSpacer: {
    height: 40,
  },
});
