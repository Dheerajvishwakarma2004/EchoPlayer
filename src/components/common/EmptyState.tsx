import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { Colors, FontSize, Spacing, BorderRadius } from '../../utils/colors';

interface Props {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  action?: { label: string; onPress: () => void; };
}

export function EmptyState({ icon, title, subtitle, action }: Props) {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1,    duration: 1200, useNativeDriver: true }),
      ])
    ).start();
  }, [pulseAnim]);

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.icon, { transform: [{ scale: pulseAnim }] }]}>
        {icon}
      </Animated.View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.sub}>{subtitle}</Text>
      {action && (
        <TouchableOpacity style={styles.btn} onPress={action.onPress} activeOpacity={0.8}>
          <Text style={styles.btnTxt}>{action.label}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root:  { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 48, paddingBottom: 80 },
  icon:  { marginBottom: Spacing.xl },
  title: { fontSize: FontSize.lg, fontWeight: '700', color: Colors.textPrimary, textAlign: 'center', marginBottom: Spacing.sm },
  sub:   { fontSize: FontSize.sm, color: Colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  btn: {
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.xl,
    paddingVertical: 12,
    backgroundColor: Colors.accent,
    borderRadius: BorderRadius.full,
  },
  btnTxt: {
    color: Colors.background,
    fontWeight: '700',
    fontSize: FontSize.base,
  }
});