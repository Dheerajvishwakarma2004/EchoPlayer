import React, { memo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  Animated,
} from 'react-native';
import { Song } from '../../types';
import { Colors, Spacing, FontSize, BorderRadius } from '../../utils/colors';
import { formatDuration } from '../../utils/formatTime';
import { Music, MoreVertical } from 'lucide-react-native';
import { usePlayerStore } from '../../store/playerStore';

interface Props {
  song: Song;
  onPress: () => void;
  isActive?: boolean;
  onShowOptions?: (song: Song) => void;
}

const EqualizerIndicator = memo(function EqualizerIndicator({ animating }: { animating: boolean }) {
  const t1 = useRef(new Animated.Value(6)).current;
  const t2 = useRef(new Animated.Value(0)).current;
  const t3 = useRef(new Animated.Value(8)).current;

  useEffect(() => {
    if (animating) {
      const createLoop = (val: Animated.Value, toVal: number, fromVal: number, duration: number) => {
        return Animated.loop(
          Animated.sequence([
            Animated.timing(val, { toValue: toVal, duration, useNativeDriver: true }),
            Animated.timing(val, { toValue: fromVal, duration, useNativeDriver: true }),
          ])
        );
      };

      const anim1 = createLoop(t1, 0, 6, 450);
      const anim2 = createLoop(t2, 8, 0, 550);
      const anim3 = createLoop(t3, 2, 8, 350);

      Animated.parallel([anim1, anim2, anim3]).start();

      return () => {
        anim1.stop();
        anim2.stop();
        anim3.stop();
      };
    } else {
      t1.setValue(6);
      t2.setValue(6);
      t3.setValue(6);
    }
  }, [animating, t1, t2, t3]);

  return (
    <View style={styles.eqContainer}>
      <Animated.View style={[styles.eqBar, { transform: [{ translateY: t1 }] }]} />
      <Animated.View style={[styles.eqBar, { transform: [{ translateY: t2 }] }]} />
      <Animated.View style={[styles.eqBar, { transform: [{ translateY: t3 }] }]} />
    </View>
  );
});

export const SongItem = memo(function SongItem({
  song,
  onPress,
  isActive = false,
  onShowOptions,
}: Props) {
  const isPlaying = usePlayerStore((s) => s.isPlaying && s.currentSong?.id === song.id);
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleLongPress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 120, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1.0, duration: 120, useNativeDriver: true }),
    ]).start(() => {
      onShowOptions?.(song);
    });
  };

  const handleOptions = (e: any) => {
    e.stopPropagation();
    onShowOptions?.(song);
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
      <TouchableOpacity
        style={[styles.root, isActive && styles.active]}
        onPress={onPress}
        onLongPress={handleLongPress}
        delayLongPress={300}
        activeOpacity={0.7}
      >
        <View style={styles.artWrap}>
          {song.artwork ? (
            <Image source={{ uri: song.artwork }} style={styles.art} />
          ) : (
            <View style={[styles.art, styles.artFallback]}>
              <Music size={18} color={Colors.textTertiary} />
            </View>
          )}

          {isActive && (
            <EqualizerIndicator animating={isPlaying} />
          )}
        </View>

        <View style={styles.info}>
          <Text style={[styles.title, isActive && styles.titleActive]} numberOfLines={1}>
            {song.title}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {song.artist}
          </Text>
        </View>

        <View style={styles.rightActions}>
          <Text style={styles.dur}>{formatDuration(song.duration)}</Text>
          <TouchableOpacity
            onPress={handleOptions}
            style={styles.optionsBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <MoreVertical size={18} color={Colors.textTertiary} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: 10,
    gap: Spacing.md,
  },
  active: {
    backgroundColor: Colors.accentDim,
  },
  artWrap: {
    position: 'relative',
    width: 50,
    height: 50,
  },
  art: {
    width: 50,
    height: 50,
    borderRadius: BorderRadius.md,
  },
  artFallback: {
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  eqContainer: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 20,
    height: 16,
    borderRadius: BorderRadius.xs,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
    paddingBottom: 2,
    overflow: 'hidden',
  },
  eqBar: {
    width: 3,
    height: 14,
    backgroundColor: Colors.accent,
    borderRadius: 1,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: FontSize.base,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  titleActive: {
    color: Colors.accentLight,
  },
  artist: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dur: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
  },
  optionsBtn: {
    padding: 8,
  },
});