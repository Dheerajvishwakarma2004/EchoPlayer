import React, { useCallback, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Image, PanResponder, Animated, ActivityIndicator,
} from 'react-native';
import { useNavigation }  from '@react-navigation/native';
import { usePlayer }      from '../../hooks/usePlayer';
import { Colors, Spacing, FontSize, BorderRadius } from '../../utils/colors';
import { Play, Pause, SkipForward, Music } from 'lucide-react-native';

export function MiniPlayer() {
  const nav = useNavigation<any>();
  const { currentSong, isPlaying, isLoading, togglePlay, next, previous, position, duration } = usePlayer();

  const open = useCallback(() => nav.navigate('Player'), [nav]);

  const bgAnim = useRef(new Animated.Value(0)).current;
  const prevSongId = useRef(currentSong?.id);

  useEffect(() => {
    if (currentSong?.id && currentSong.id !== prevSongId.current) {
      prevSongId.current = currentSong.id;
      Animated.sequence([
        Animated.timing(bgAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: false,
        }),
        Animated.timing(bgAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: false,
        }),
      ]).start();
    }
  }, [currentSong?.id, bgAnim]);

  const panX = useRef(new Animated.Value(0)).current;

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        return Math.abs(gestureState.dx) > 20 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy);
      },
      onPanResponderGrant: () => {
        panX.setOffset(0);
        panX.setValue(0);
      },
      onPanResponderMove: Animated.event([null, { dx: panX }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > 60) {
          previous();
        } else if (gestureState.dx < -60) {
          next();
        }
        Animated.spring(panX, {
          toValue: 0,
          useNativeDriver: true,
          speed: 40,
          bounciness: 12,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(panX, {
          toValue: 0,
          useNativeDriver: true,
          speed: 40,
        }).start();
      },
    })
  ).current;

  if (!currentSong) return null;

  const pct = duration > 0 ? Math.min(position / duration, 1) : 0;

  const animBgColor = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [Colors.miniPlayer, Colors.accentDim],
  });

  return (
    <Animated.View
      style={[
        styles.root,
        { backgroundColor: animBgColor, transform: [{ translateX: panX }] }
      ]}
      {...panResponder.panHandlers}
    >
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${pct * 100}%` }]} />
      </View>
      <View style={styles.body}>
        <TouchableOpacity style={styles.mainClickable} onPress={open} activeOpacity={0.95}>
          <View style={styles.artWrap}>
            {currentSong.artwork ? (
              <Image source={{ uri: currentSong.artwork }} style={styles.art} />
            ) : (
              <View style={[styles.art, styles.artFallback]}>
                <Music size={16} color={Colors.textTertiary} />
              </View>
            )}
          </View>
          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={1}>{currentSong.title}</Text>
            <Text style={styles.artist} numberOfLines={1}>{currentSong.artist}</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={togglePlay} style={styles.btn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={Colors.textPrimary} />
          ) : isPlaying ? (
            <Pause size={22} color={Colors.textPrimary} fill={Colors.textPrimary} />
          ) : (
            <Play  size={22} color={Colors.textPrimary} fill={Colors.textPrimary} />
          )}
        </TouchableOpacity>
        <TouchableOpacity
          onPress={next} style={styles.btn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <SkipForward size={20} color={Colors.textPrimary} fill={Colors.textPrimary} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    marginHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  track: {
    height: 3,
    backgroundColor: Colors.border,
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderTopRightRadius: 1.5,
    borderBottomRightRadius: 1.5,
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.sm,
    gap: Spacing.sm,
  },
  mainClickable: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: Spacing.sm,
  },
  artWrap: {
    width: 46,
    height: 46,
  },
  art: {
    width: 46,
    height: 46,
    borderRadius: BorderRadius.sm,
  },
  artFallback: {
    backgroundColor: Colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  title: {
    fontSize: FontSize.base,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  artist: {
    fontSize: FontSize.xs,
    color: Colors.textSecondary,
  },
  dot: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
  },
  btn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});