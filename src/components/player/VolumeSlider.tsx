import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  View, StyleSheet, PanResponder,
  Animated, LayoutChangeEvent,
} from 'react-native';
import { Colors, BorderRadius, Spacing } from '../../utils/colors';
import { Volume1, Volume2 } from 'lucide-react-native';

const THUMB = 14;

interface Props {
  volume: number;
  onVolumeChange: (val: number) => void;
  onVolumeScrub?: (val: number) => void;
}

export function VolumeSlider({ volume, onVolumeChange, onVolumeScrub }: Props) {
  const [trackW, setTrackW] = useState(200);
  const [seeking, setSeeking] = useState(false);
  const [seekVal, setSeekVal] = useState(volume);
  const trackWidthRef = useRef(200);
  const seekValueRef = useRef(volume);
  const startSeekVolumeRef = useRef(volume);
  const thumbScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!seeking) {
      setSeekVal(volume);
      seekValueRef.current = volume;
    }
  }, [volume, seeking]);

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const width = e.nativeEvent.layout.width;
      trackWidthRef.current = width;
      setTrackW(width);
    },
    [],
  );

  const pct = Math.min(Math.max(seeking ? seekVal : volume, 0), 1);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderGrant: (e, gestureState) => {
        setSeeking(true);
        Animated.spring(thumbScale, { toValue: 1.4, useNativeDriver: true, speed: 45 }).start();
        
        const width = Math.max(trackWidthRef.current, 1);
        const touchX = e.nativeEvent.locationX;
        const initialVol = Math.max(0, Math.min(touchX, width)) / width;
        
        startSeekVolumeRef.current = initialVol;
        seekValueRef.current = initialVol;
        setSeekVal(initialVol);
        if (onVolumeScrub) onVolumeScrub(initialVol);
      },
      onPanResponderMove: (e, gestureState) => {
        const width = Math.max(trackWidthRef.current, 1);
        const deltaX = gestureState.dx;
        const nextVol = Math.max(0, Math.min(startSeekVolumeRef.current + (deltaX / width), 1));
        
        seekValueRef.current = nextVol;
        setSeekVal(nextVol);
        if (onVolumeScrub) onVolumeScrub(nextVol);
      },
      onPanResponderRelease: () => {
        onVolumeChange(seekValueRef.current);
        setSeeking(false);
        Animated.spring(thumbScale, { toValue: 1, useNativeDriver: true, speed: 45 }).start();
      },
    }),
  ).current;

  return (
    <View style={styles.root}>
      <Volume1 size={16} color={Colors.textTertiary} style={styles.icon} />
      
      <View style={styles.sliderContainer} onLayout={onLayout} {...pan.panHandlers}>
        <View style={styles.touchArea} pointerEvents="none">
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${pct * 100}%` }]} />
          </View>
        </View>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            { left: Math.max(0, pct * trackW - THUMB / 2), transform: [{ scale: thumbScale }] },
          ]}
        />
      </View>

      <Volume2 size={16} color={Colors.textTertiary} style={styles.icon} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    height: 36,
  },
  icon: {
    opacity: 0.7,
  },
  sliderContainer: {
    flex: 1,
    height: 36,
    justifyContent: 'center',
    position: 'relative',
  },
  touchArea: {
    height: 36,
    justifyContent: 'center',
  },
  track: {
    height: 3.5,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderRadius: BorderRadius.full,
  },
  thumb: {
    position: 'absolute',
    top: (36 - THUMB) / 2,
    width: THUMB,
    height: THUMB,
    borderRadius: THUMB / 2,
    backgroundColor: Colors.textPrimary,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
  },
});
