import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Image } from 'react-native';
import { MediaScanner } from '../services/MediaScanner';
import { StorageService } from '../services/StorageService';
import { NotificationService } from '../services/NotificationService';
import { useLibraryStore } from '../store/libraryStore';
import { usePlaylistStore } from '../store/playlistStore';
import { Colors, FontSize, Spacing } from '../utils/colors';

interface Props {
  onReady: () => void;
}

const delay = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function SplashScreen({ onReady }: Props) {
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.88)).current;
  const progress = useRef(new Animated.Value(0)).current;

  const [statusText, setStatusText] = useState('Starting up...');

  const {
    setSongs,
    setPermission,
    setFavorites,
    setRecentlyPlayed,
    setMostPlayed,
  } = useLibraryStore();

  const { loadPlaylists } = usePlaylistStore();

  useEffect(() => {
    // Entrance animation
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        tension: 55,
        friction: 9,
        useNativeDriver: true,
      }),
    ]).start();

    // Progress bar animation — decorative, runs in parallel with init
    Animated.timing(progress, {
      toValue: 1,
      duration: 2800,
      useNativeDriver: false,
    }).start();

    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const init = async () => {
    try {
      setStatusText('Initializing audio engine...');

      // No-op after Fix #3 — TrackPlayer handles notification permission
      await NotificationService.requestPermission();

      const granted = await MediaScanner.requestPermission();
      setPermission(granted);

      setStatusText('Gathering your local vinyls...');

      // All 5 promises explicitly destructured — no silent dropped results
      const [
        favs,
        recent,
        played,
        cachedSongs,
        // loadPlaylists returns void — result intentionally unused
        // but we await it so playlists are ready before navigating
      ] = await Promise.all([
        StorageService.loadFavorites(),           // Set<string>
        StorageService.loadRecent(),              // Song[]
        StorageService.loadMostPlayed(),          // Map<string, number>
        StorageService.loadSongs(),               // Song[]
        loadPlaylists(),                          // void
      ] as const);

      setFavorites(favs);
      setRecentlyPlayed(recent);
      setMostPlayed(played);

      const hasCached = cachedSongs.length > 0;

      if (hasCached) {
        // Show cached songs instantly for fast startup
        setSongs(cachedSongs);
        setStatusText('Checking for new local tracks...');
        // Background sync — does NOT block navigation
        useLibraryStore.getState().syncSongs().catch(console.warn);
      } else if (granted) {
        setStatusText('Scanning your device storage...');
        const scanned = await MediaScanner.scanSongs();
        setSongs(scanned);
        await StorageService.saveSongs(scanned);
      }

      setStatusText('All set...');
      await delay(hasCached ? 500 : 1200);
    } catch (e) {
      console.warn('[Splash] init error', e);
      setStatusText('Almost there...');
      await delay(800);
    }

    // Fade out then signal ready
    Animated.timing(fade, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => onReady());
  };

  const barWidth = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={styles.root}>
      <Animated.View
        style={[styles.center, { opacity: fade, transform: [{ scale }] }]}
      >
        <View style={styles.logoWrap}>
          <View style={styles.logoGlow} />
          <View style={styles.logoRing}>
            <Image
              source={require('../../assets/icon.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
        </View>
        <Text style={styles.appName}>Echo</Text>
        <Text style={styles.tagline}>Your music, your way</Text>
      </Animated.View>

      <Animated.View style={[styles.bottom, { opacity: fade }]}>
        <View style={styles.barTrack}>
          <Animated.View style={[styles.barFill, { width: barWidth }]} />
        </View>
        <Text style={styles.hint}>{statusText}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
  },
  logoWrap: {
    width: 148,
    height: 148,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  logoGlow: {
    position: 'absolute',
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: Colors.accentDim,
    shadowColor: Colors.accentGlow,
    shadowOpacity: 0.9,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  logoRing: {
    width: 128,
    height: 128,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(134,247,182,0.18)',
    backgroundColor: '#070707',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: 114,
    height: 114,
  },
  appName: {
    fontSize: FontSize.xxxl,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: 2,
  },
  tagline: {
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginTop: 6,
    letterSpacing: 0.4,
  },
  bottom: {
    position: 'absolute',
    bottom: 56,
    left: 40,
    right: 40,
    alignItems: 'center',
  },
  barTrack: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 1,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: Colors.accent,
    borderRadius: 1,
  },
  hint: {
    fontSize: FontSize.xs,
    color: Colors.textTertiary,
    marginTop: 10,
    letterSpacing: 0.3,
  },
});