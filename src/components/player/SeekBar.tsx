import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  View, StyleSheet, PanResponder,
  Animated, LayoutChangeEvent,
} from 'react-native';
import { Colors, BorderRadius } from '../../utils/colors';

const THUMB = 12;

interface Props {
  progress: number;
  duration: number;
  onSeek: (pos: number) => void;
  onScrub?: (pos: number) => void;
}

export function SeekBar({ progress, duration, onSeek, onScrub }: Props) {
  const [trackW, setTrackW] = useState(300);
  const [seeking, setSeeking] = useState(false);
  const [seekVal, setSeekVal] = useState(0);
  const [justSeeked, setJustSeeked] = useState(false);
  const trackWidthRef = useRef(300);
  const seekValueRef = useRef(0);
  const startSeekProgressRef = useRef(0);
  const thumbScale = useRef(new Animated.Value(1)).current;
  const seekTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (seekTimerRef.current) clearTimeout(seekTimerRef.current);
    };
  }, []);

  const onLayout = useCallback(
    (e: LayoutChangeEvent) => {
      const width = e.nativeEvent.layout.width;
      trackWidthRef.current = width;
      setTrackW(width);
    },
    [],
  );

  const pct = duration > 0
    ? Math.min(Math.max((seeking ? seekVal : (justSeeked ? seekValueRef.current : progress)) / duration, 0), 1)
    : 0;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder:  () => true,
      onPanResponderGrant: (e, gestureState) => {
        setSeeking(true);
        Animated.spring(thumbScale, { toValue: 1.4, useNativeDriver: true, speed: 40 }).start();
        
        const width = Math.max(trackWidthRef.current, 1);
        const touchX = e.nativeEvent.locationX;
        const initialSeek = (Math.max(0, Math.min(touchX, width)) / width) * duration;
        
        startSeekProgressRef.current = initialSeek;
        seekValueRef.current = initialSeek;
        setSeekVal(initialSeek);
        if (onScrub) onScrub(initialSeek);
      },
      onPanResponderMove: (e, gestureState) => {
        const width = Math.max(trackWidthRef.current, 1);
        const deltaX = gestureState.dx;
        const nextSeek = Math.max(0, Math.min(startSeekProgressRef.current + (deltaX / width) * duration, duration));
        
        seekValueRef.current = nextSeek;
        setSeekVal(nextSeek);
        if (onScrub) onScrub(nextSeek);
      },
      onPanResponderRelease: () => {
        onSeek(seekValueRef.current);
        setJustSeeked(true);
        setSeeking(false);
        
        if (seekTimerRef.current) clearTimeout(seekTimerRef.current);
        seekTimerRef.current = setTimeout(() => {
          setJustSeeked(false);
        }, 1000);

        Animated.spring(thumbScale, { toValue: 1, useNativeDriver: true, speed: 40 }).start();
      },
    }),
  ).current;

  return (
    <View style={styles.root} onLayout={onLayout} {...pan.panHandlers}>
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
  );
}

const styles = StyleSheet.create({
  root:  { height: 44, justifyContent: 'center', position: 'relative' },
  touchArea: { height: 44, justifyContent: 'center' },
  track: { height: 4, backgroundColor: Colors.surfaceElevated, borderRadius: BorderRadius.full, overflow: 'hidden' },
  fill:  { height: '100%', backgroundColor: Colors.accent, borderRadius: BorderRadius.full },
  thumb: {
    position: 'absolute', top: (44 - THUMB) / 2,
    width: THUMB, height: THUMB, borderRadius: THUMB / 2,
    backgroundColor: Colors.textPrimary, elevation: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4, shadowRadius: 4,
  },
});