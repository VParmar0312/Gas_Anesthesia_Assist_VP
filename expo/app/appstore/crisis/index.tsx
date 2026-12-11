import React, { useState, useCallback } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Animated, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Flame, ShieldAlert, Wind, Droplets, AlertTriangle, Syringe, Phone, Zap, HeartPulse } from '../../../components/ui/icons';
import * as Haptics from 'expo-haptics';
import { useLegacyStyles, LegacyColors } from '@/components/ui/legacyPalette';
import { fillBehind, resolveV1Color } from '@/constants/legacyPalette';
import { crisisProtocols } from '@/content/appstore/crisisProtocols.v1';
import { useReducedMotion } from '@/components/ui/useReducedMotion';

const iconMap: Record<string, React.ComponentType<{ size: number; color: string }>> = {
  Flame,
  Syringe,
  ShieldAlert,
  Wind,
  Droplets,
  AlertTriangle,
  Zap,
  HeartPulse,
};

function CrisisCard({ id, title, subtitle, color, icon, onPress }: {
  id: string;
  title: string;
  subtitle: string;
  color: string;
  icon: string;
  onPress: () => void;
}) {
  const { Colors, styles } = useLegacyStyles(makeStyles);
  const [scale] = useState(() => new Animated.Value(1));
  const IconComponent = iconMap[icon] || AlertTriangle;
  // B-13: no press shrink when Reduce Motion is on; the haptic and the navigation still confirm the tap.
  const reducedMotion = useReducedMotion();

  const handlePressIn = useCallback(() => {
    if (reducedMotion) return;
    Animated.timing(scale, { toValue: 0.96, duration: 60, useNativeDriver: true }).start();
  }, [scale, reducedMotion]);

  const handlePressOut = useCallback(() => {
    Animated.timing(scale, { toValue: 1, duration: 100, useNativeDriver: true }).start();
  }, [scale]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        accessibilityRole="button"
        style={[styles.crisisCard, { borderLeftColor: color, borderLeftWidth: 4 }]}
        onPress={() => {
          if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
          onPress();
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        testID={`crisis-card-${id}`}
      >
        <View style={[styles.crisisIcon, { backgroundColor: fillBehind(color, Colors) }]}>
          <IconComponent size={28} color={color} />
        </View>
        <View style={styles.crisisContent}>
          <Text style={styles.crisisTitle}>{title}</Text>
          <Text style={styles.crisisSubtitle}>{subtitle}</Text>
        </View>
        <View style={[styles.goBtn, { backgroundColor: fillBehind(color, Colors) }]}>
          <Text style={[styles.goBtnText, { color }]}>GO</Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export default function CrisisScreen() {
  const { Colors, styles } = useLegacyStyles(makeStyles);
  const router = useRouter();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.warningBanner}>
        <AlertTriangle size={20} color={Colors.warning} />
        <Text style={styles.warningText}>
          One-tap access to OR emergency protocols
        </Text>
      </View>

      <View style={styles.hotlineCard}>
        <Phone size={18} color={Colors.emergency} />
        <View style={styles.hotlineContent}>
          <Text style={styles.hotlineTitle}>MH Hotline</Text>
          <Text style={styles.hotlineNumber}>1-800-644-9737</Text>
        </View>
      </View>

      {crisisProtocols.map((protocol) => (
        <CrisisCard
          key={protocol.id}
          id={protocol.id}
          title={protocol.title}
          subtitle={protocol.subtitle}
          color={resolveV1Color(protocol.color, Colors)}
          icon={protocol.icon}
          onPress={() => router.push(`/appstore/crisis/${protocol.id}` as any)}
        />
      ))}

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

const makeStyles = (Colors: LegacyColors) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.warningMuted,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.warning,
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.warning,
  },
  hotlineCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.emergencyMuted,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.emergency,
  },
  hotlineContent: {
    flex: 1,
  },
  hotlineTitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '500' as const,
  },
  hotlineNumber: {
    fontSize: 17,
    fontWeight: '800' as const,
    color: Colors.emergency,
    letterSpacing: 1,
  },
  crisisCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  crisisIcon: {
    width: 52,
    height: 52,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  crisisContent: {
    flex: 1,
  },
  crisisTitle: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: Colors.textPrimary,
  },
  crisisSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  goBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  goBtnText: {
    fontSize: 15,
    fontWeight: '800' as const,
  },
  bottomSpacer: {
    height: 20,
  },
});
