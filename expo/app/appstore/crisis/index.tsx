import React, { useState, useCallback } from 'react';
import { View, StyleSheet, Animated, Platform } from 'react-native';
import { ScrollView } from '@/components/ui/ScrollView';
import { Pressable } from '../../../features/Pressable';
import { V1Text as Text } from '@/features/V1Frame';
import { textRoles } from '@/constants/theme';
import { useRouter } from 'expo-router';
import { Flame, ShieldAlert, Wind, Droplets, AlertTriangle, Syringe, Phone, Zap, HeartPulse } from '../../../components/ui/icons';
import * as Haptics from 'expo-haptics';
import { useLegacyStyles, LegacyColors } from '@/components/ui/legacyPalette';
import { fillBehind } from '@/constants/legacyPalette';
import { crisisProtocols } from '@/content/appstore/crisisProtocols.v1';
import { StaticScope } from '@/components/ui/StaticScope';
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

/**
 * C3.1 (design rule 12): nothing of the kit moves on a crisis page, whatever engine the root installed. The card's own
 * press, above, is v1.0.0's and stays as it was (D-12): React Native's Animated, with no engine.
 */
export default function CrisisScreen() {
  return (
    <StaticScope>
      <CrisisCards />
    </StaticScope>
  );
}

function CrisisCards() {
  const { Colors, styles } = useLegacyStyles(makeStyles);
  const router = useRouter();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.warningBanner}>
        <AlertTriangle size={20} color={Colors.textSecondary} />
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
          // U2.3c (S-133, D-60): every protocol here is a crisis, so every card is the crisis colour; v1 coloured them
          // red, orange or yellow by protocol, and amber means a caution elsewhere. protocol.color stays in the content.
          color={Colors.emergency}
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
    // U2.3c (D-60): the banner says what the list is, not a caution: slate.
    backgroundColor: Colors.cardElevated,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  warningText: {
    ...textRoles.label,
    flex: 1,
    color: Colors.textPrimary,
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
    ...textRoles.label,
    color: Colors.textSecondary,
  },
  hotlineNumber: {
    ...textRoles.cardTitle,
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
    ...textRoles.cardTitle,
    color: Colors.textPrimary,
  },
  crisisSubtitle: {
    ...textRoles.secondary,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  goBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  goBtnText: {
    ...textRoles.cardTitle,
  },
  bottomSpacer: {
    height: 20,
  },
});
