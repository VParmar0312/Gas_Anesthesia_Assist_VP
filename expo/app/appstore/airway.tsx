import React, { useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { ScrollView } from '@/components/ui/ScrollView';
import { Pressable } from '../../features/Pressable';
import { rowFill, textRoles } from '@/constants/theme';
import { V1Title, useTitleOnScroll, V1Text as Text } from '@/features/V1Frame';
import { AlertCircle, CheckCircle2, AlertTriangle, ShieldAlert } from '../../components/ui/icons';
import * as Haptics from 'expo-haptics';
import { airwayRiskV1, stopBangRiskV1 } from '@/utils/calculatorsV1';
import { useLegacyStyles, LegacyColors } from '@/components/ui/legacyPalette';
import { ACCESSIBILITY_SCALE } from '@/components/ui/Row';
import { usePageWidth } from '@/components/ui/usePageWidth';
import { capAt } from '@/components/ui/Txt';
import { wordFitCap } from '@/content/toolLive';

const STOP_BANG_QUESTIONS = [
  { label: 'S – Snoring', detail: 'Do you snore loudly (louder than talking or heard through closed doors)?' },
  { label: 'T – Tired', detail: 'Do you feel tired, fatigued, or sleepy during the daytime?' },
  { label: 'O – Observed', detail: 'Has anyone observed you stop breathing during sleep?' },
  { label: 'P – Pressure', detail: 'Do you have or are being treated for high blood pressure?' },
  { label: 'B – BMI', detail: 'BMI > 35 kg/m²?' },
  { label: 'A – Age', detail: 'Age > 50 years?' },
  { label: 'N – Neck', detail: 'Neck circumference > 40 cm?' },
  { label: 'G – Gender', detail: 'Male gender?' },
];

// U2.3c (S-133, D-60): the same tiers as the v1 calculators: low is green, moderate plain text, high amber with the
// caution icon (a risk is a caution, not a crisis). Words and grades unchanged (D-12).
const mallampatiDescriptions = (Colors: LegacyColors) => [
  { grade: 'Class I', detail: 'Soft palate, fauces, entire uvula, and tonsillar pillars visible', risk: 'Lowest difficulty', color: Colors.success },
  { grade: 'Class II', detail: 'Soft palate, fauces, and upper portion of uvula visible', risk: 'Low difficulty', color: Colors.success },
  { grade: 'Class III', detail: 'Soft palate and base of uvula visible only', risk: 'Moderate difficulty', color: Colors.textPrimary },
  { grade: 'Class IV', detail: 'Only hard palate visible — soft palate not visible at all', risk: 'High difficulty', color: Colors.warning, high: true },
];

/** The caution icon before an amber (high risk) line, hidden from screen readers; the words carry the meaning. */
function CautionIcon({ size, color }: { size: number; color: string }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <AlertCircle size={size} color={color} strokeWidth={2} />
    </View>
  );
}

const LEMON_CRITERIA = [
  {
    label: 'L – Look externally',
    detail: 'Facial trauma, beard, obesity, large tongue, buck teeth, short/thick neck, receding chin',
    key: 'lemon_look',
  },
  {
    label: 'E – Evaluate 3-3-2',
    detail: 'Mouth opening < 3 finger-breadths, chin-to-hyoid < 3 fingers, hyoid-to-thyroid notch < 2 fingers',
    key: 'lemon_332',
  },
  {
    label: 'M – Mallampati ≥ III',
    detail: 'Mallampati class III or IV from assessment above',
    key: 'lemon_mp',
  },
  {
    label: 'O – Obstruction',
    detail: 'Epiglottitis, peritonsillar abscess, trauma, tumor, foreign body, Ludwig\'s angina',
    key: 'lemon_obs',
  },
  {
    label: 'N – Neck mobility',
    detail: 'Limited neck extension (cervical spondylosis, halo collar, rheumatoid arthritis, ankylosing spondylitis)',
    key: 'lemon_neck',
  },
];

/** S-713: what a card's own title leaves of the page: page sides 40, card padding and border 35, the icon and its gap 24. */
const CARD_TITLE_SIDES = 99;

/** S-713: the title of a plan card, drawn in capitals; it grows no further than its longest word fits the card. */
function CardTitle({ title, color }: { title: string; color: string }) {
  const { styles } = useLegacyStyles(makeStyles);
  const drawn = title.toUpperCase();
  const spacing = Math.max(...drawn.split(' ').map((w) => w.length)) * 0.4;
  const cap = wordFitCap([drawn], usePageWidth() - CARD_TITLE_SIDES, textRoles.label.fontSize, spacing * 2);
  return <Text {...capAt(cap)} style={[styles.backupTitle, { color }]}>{title}</Text>;
}

function SegmentedControl({ options, selected, onChange, color }: {
  options: string[];
  selected: number;
  onChange: (idx: number) => void;
  color: string;
}) {
  const { styles } = useLegacyStyles(makeStyles, CONTROLS);
  return (
    <View style={styles.segmented}>
      {options.map((opt, idx) => (
        <Pressable
          key={opt}
          accessibilityRole="button"
          accessibilityState={{ selected: idx === selected }}
          aria-pressed={idx === selected}
          style={[styles.segmentItem, idx === selected && { backgroundColor: color }]}
          onPress={() => {
            if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onChange(idx);
          }}
        >
          <Text style={[styles.segmentText, idx === selected && styles.segmentTextActive]}>{opt}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Every row of the physical examination has two answers, the normal one first. */
const ABNORMAL = 1;

function ToggleRow({ label, options, selected, onChange }: {
  label: string;
  options: string[];
  selected: number;
  onChange: (idx: number) => void;
}) {
  const { Colors, styles } = useLegacyStyles(makeStyles, CONTROLS);
  // S-320: at large text the options stack at full width, as Row does; side by side "Adequate" ran out of its box.
  const stacked = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE;
  // S-141: an abnormal answer is a caution, so it is amber with the caution icon and stands out from the normal ones.
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <View style={[styles.toggleOptions, stacked && styles.toggleOptionsStacked]}>
        {options.map((opt, idx) => {
          const abnormal = idx === selected && idx === ABNORMAL;
          return (
            <Pressable
              key={opt}
              accessibilityRole="button"
              accessibilityState={{ selected: idx === selected }}
              aria-pressed={idx === selected}
              style={[
                styles.toggleBtn,
                stacked ? styles.toggleBtnStacked : styles.toggleBtnShared,
                idx === selected && styles.toggleBtnActive,
                abnormal && styles.toggleBtnAbnormal,
              ]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onChange(idx);
              }}
            >
              {abnormal && <CautionIcon size={16} color={Colors.warning} />}
              <Text style={[
                styles.toggleBtnText,
                idx === selected && styles.toggleBtnTextActive,
                abnormal && styles.toggleBtnTextAbnormal,
              ]}>
                {opt}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// U2.3c final: a plain (Moderate) tier draws its title in ink, but its card keeps the hairline border; only a
// coloured tier (High amber, Low green) outlines its card in that colour, so Moderate never outranks High.
function tierBorder(Colors: LegacyColors, color: string): string {
  return color === Colors.textPrimary ? Colors.border : color;
}

export default function AirwayAssessmentScreen() {
  const { Colors, styles } = useLegacyStyles(makeStyles, CONTROLS);
  const titleScroll = useTitleOnScroll('Airway assessment');
  const MALLAMPATI_DESCRIPTIONS = useMemo(() => mallampatiDescriptions(Colors), [Colors]);
  const [mallampati, setMallampati] = useState<number>(0);
  const [thyromental, setThyromental] = useState<number>(0);
  const [mouthOpening, setMouthOpening] = useState<number>(0);
  const [neckMobility, setNeckMobility] = useState<number>(0);
  const [interincisor, setInterincisor] = useState<number>(0);
  const [stopBang, setStopBang] = useState<boolean[]>(new Array(8).fill(false));
  const [lemon, setLemon] = useState<boolean[]>(new Array(5).fill(false));
  const [activeSection, setActiveSection] = useState<'airway' | 'lemon' | 'osa'>('airway');

  const toggleStopBang = useCallback((idx: number) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setStopBang(prev => { const next = [...prev]; next[idx] = !next[idx]; return next; });
  }, []);

  const toggleLemon = useCallback((idx: number) => {
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setLemon(prev => { const next = [...prev]; next[idx] = !next[idx]; return next; });
  }, []);

  const stopBangScore = useMemo(() => stopBang.filter(Boolean).length, [stopBang]);
  const lemonScore = useMemo(() => lemon.filter(Boolean).length, [lemon]);

  const airwayRisk = useMemo(
    () => airwayRiskV1({ mallampati, thyromental, mouthOpening, neckMobility, interincisor, lemonScore }),
    [mallampati, thyromental, mouthOpening, neckMobility, interincisor, lemonScore],
  );
  const difficultyFactors = airwayRisk.difficultyFactors;

  const riskLevel = useMemo(() => {
    // U2.3c (S-133, D-60): high is amber with the caution icon, moderate plain, low green (as the v1 calculators).
    const color = airwayRisk.level === 'HIGH RISK' ? Colors.warning : airwayRisk.level === 'MODERATE' ? Colors.textPrimary : Colors.success;
    return { level: airwayRisk.level, color, numericScore: airwayRisk.numericScore };
  }, [airwayRisk, Colors]);

  const backupPlan = useMemo(() => {
    if (riskLevel.level === 'HIGH RISK') {
      return {
        title: 'Recommended Preparation',
        items: [
          'Video laryngoscope available and preferred as first attempt',
          'Supraglottic airway (LMA) immediately available',
          'Awake fiber-optic intubation (FOI) if multiple high-risk features',
          'Surgical airway (cricothyrotomy) kit opened and on field',
          'Senior/attending anesthesiologist at bedside',
          'Notify surgeon of difficult airway plan',
        ],
      };
    }
    if (riskLevel.level === 'MODERATE') {
      return {
        title: 'Recommended Preparation',
        items: [
          'Video laryngoscope in room and ready',
          'Bougie available on intubation tray',
          'Supraglottic airway (LMA) backup at bedside',
          'Communicate plan to OR team',
        ],
      };
    }
    return {
      title: 'Standard Preparation',
      items: [
        'Standard intubation tray with bougie',
        'Video laryngoscope available if desired',
        'Proceed with routine airway management',
      ],
    };
  }, [riskLevel]);

  const stopBangRisk = useMemo(() => {
    const r = stopBangRiskV1(stopBang);
    const color = r.level === 'High Risk OSA' ? Colors.warning : r.level === 'Intermediate Risk' ? Colors.textPrimary : Colors.success;
    return { ...r, color, high: r.level === 'High Risk OSA' };
  }, [stopBang, Colors]);

  const tabs = [
    { key: 'airway' as const, label: 'Airway Exam' },
    { key: 'lemon' as const, label: 'LEMON Score' },
    { key: 'osa' as const, label: 'STOP-BANG' },
  ];

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} {...titleScroll}>
      <V1Title title="Airway assessment" />
      {/* Overall Risk Banner */}
      <View style={[styles.riskBanner, { borderColor: tierBorder(Colors, riskLevel.color) }]}>
        {riskLevel.level === 'HIGH RISK'
          ? <AlertCircle size={22} color={riskLevel.color} />
          : riskLevel.level === 'MODERATE'
            ? <AlertTriangle size={22} color={riskLevel.color} />
            : <CheckCircle2 size={22} color={riskLevel.color} />}
        <View style={{ flex: 1 }}>
          <Text style={[styles.riskText, { color: riskLevel.color }]}>Airway: {riskLevel.level}</Text>
          <Text style={styles.riskSubtext}>
            {difficultyFactors} exam factor{difficultyFactors !== 1 ? 's' : ''} · LEMON {lemonScore}/5 · STOP-BANG {stopBangScore}/8
          </Text>
        </View>
      </View>

      {/* Section Tabs */}
      <View style={styles.sectionTabRow}>
        {tabs.map(t => (
          <Pressable
            key={t.key}
            accessibilityRole="button"
            accessibilityState={{ selected: activeSection === t.key }}
            aria-pressed={activeSection === t.key}
            style={[styles.sectionTab, activeSection === t.key && styles.sectionTabActive]}
            onPress={() => setActiveSection(t.key)}
          >
            <Text style={[styles.sectionTabText, activeSection === t.key && styles.sectionTabTextActive]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* ─── Airway Exam ───────────────────────────────────────── */}
      {activeSection === 'airway' && (
        <>
          <Text style={styles.sectionTitle}>Mallampati Score</Text>
          {/* U2.3c (D-60): the selected segment is a control's state, so it is the accent, as the section tabs are. */}
          <SegmentedControl options={['I', 'II', 'III', 'IV']} selected={mallampati} onChange={setMallampati} color={Colors.accent} />
          <View style={[styles.mpDescCard, { borderColor: tierBorder(Colors, MALLAMPATI_DESCRIPTIONS[mallampati].color) }]}>
            <View style={styles.tierTitleRow}>
              {MALLAMPATI_DESCRIPTIONS[mallampati].high && <CautionIcon size={18} color={Colors.warning} />}
              <Text style={[styles.mpGrade, { color: MALLAMPATI_DESCRIPTIONS[mallampati].color }]}>
                {MALLAMPATI_DESCRIPTIONS[mallampati].grade}
              </Text>
            </View>
            <Text style={styles.mpDetail}>{MALLAMPATI_DESCRIPTIONS[mallampati].detail}</Text>
            <Text style={[styles.mpRisk, { color: MALLAMPATI_DESCRIPTIONS[mallampati].color }]}>
              {MALLAMPATI_DESCRIPTIONS[mallampati].risk}
            </Text>
          </View>

          <Text style={styles.sectionTitle}>Physical Examination</Text>
          <View style={styles.examCard}>
            <ToggleRow label="Thyromental distance" options={['Normal (>6 cm)', 'Short (<6 cm)']} selected={thyromental} onChange={setThyromental} />
            <View style={styles.rowDivider} />
            <ToggleRow label="Mouth opening (interincisor)" options={['Adequate (>3 cm)', 'Limited (<3 cm)']} selected={mouthOpening} onChange={setMouthOpening} />
            <View style={styles.rowDivider} />
            <ToggleRow label="Neck mobility / extension" options={['Full ROM', 'Limited']} selected={neckMobility} onChange={setNeckMobility} />
            <View style={styles.rowDivider} />
            <ToggleRow label="Upper lip bite test / prognathism" options={['Class I/II (can bite lip)', 'Class III (cannot)']} selected={interincisor} onChange={setInterincisor} />
          </View>

          {/* Backup Plan */}
          <View style={[styles.backupCard, { borderColor: tierBorder(Colors, riskLevel.color) }]}>
            <View style={styles.backupHeader}>
              {riskLevel.level === 'HIGH RISK'
                ? <CautionIcon size={16} color={riskLevel.color} />
                : <ShieldAlert size={16} color={riskLevel.color} />}
              <CardTitle title={backupPlan.title} color={riskLevel.color} />
            </View>
            {backupPlan.items.map((item, idx) => (
              <View key={idx} style={styles.backupItem}>
                <Text style={[styles.backupBullet, { color: riskLevel.color }]}>•</Text>
                <Text style={styles.backupText}>{item}</Text>
              </View>
            ))}
          </View>
        </>
      )}

      {/* ─── LEMON Score ───────────────────────────────────────── */}
      {activeSection === 'lemon' && (
        <>
          <View style={styles.scoreHeaderRow}>
            <Text style={styles.sectionTitle}>LEMON Airway Assessment</Text>
            {/* U2.3c (S-133, D-60): ≥ 3 is amber with the caution icon, 2 plain, below 2 green; the thresholds and words are
                v1's (D-12). */}
            <View style={[styles.scoreBadge, lemonScore >= 3 ? { backgroundColor: Colors.warning } : lemonScore >= 2 ? styles.scoreBadgePlain : { backgroundColor: Colors.success }]}>
              {lemonScore >= 3 && <CautionIcon size={16} color={Colors.textInverse} />}
              <Text style={[styles.scoreBadgeText, lemonScore === 2 && styles.scoreBadgeTextPlain]}>{lemonScore}/5</Text>
            </View>
          </View>
          <Text style={styles.lemonSubtitle}>
            {lemonScore >= 3 ? 'HIGH probability of difficult laryngoscopy'
              : lemonScore >= 2 ? 'MODERATE probability of difficulty'
              : 'Low probability — proceed routinely'}
          </Text>
          {LEMON_CRITERIA.map((item, idx) => (
            <Pressable
              key={item.key}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: !!(lemon[idx]) }}
              aria-checked={!!(lemon[idx])}
              style={[styles.lemonItem, lemon[idx] && styles.lemonItemActive]}
              onPress={() => toggleLemon(idx)}
            >
              <View style={[styles.lemonCheck, lemon[idx] && styles.lemonCheckActive]}>
                {lemon[idx] && <Text style={styles.lemonCheckMark}>✓</Text>}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.lemonLabel, lemon[idx] && styles.lemonLabelActive]}>{item.label}</Text>
                <Text style={styles.lemonDetail}>{item.detail}</Text>
              </View>
            </Pressable>
          ))}
          <View style={styles.formulaCard}>
            <Text style={styles.formulaTitle}>LEMON Tool</Text>
            <Text style={styles.formulaText}>Score ≥ 2 = anticipate difficult laryngoscopy</Text>
            <Text style={styles.formulaText}>Originally validated in Emergency Medicine</Text>
            <Text style={styles.formulaText}>Sensitivity ~85%, Specificity ~65%</Text>
          </View>
        </>
      )}

      {/* ─── STOP-BANG ─────────────────────────────────────────── */}
      {activeSection === 'osa' && (
        <>
          <View style={styles.scoreHeaderRow}>
            <View style={styles.stopBangHeader}>
              <Text style={styles.sectionTitle}>STOP-BANG Questionnaire</Text>
            </View>
            <View style={[styles.scoreBadge, stopBangRisk.level === 'Intermediate Risk' ? styles.scoreBadgePlain : { backgroundColor: stopBangRisk.color }]}>
              {stopBangRisk.high && <CautionIcon size={16} color={Colors.textInverse} />}
              <Text style={[styles.scoreBadgeText, stopBangRisk.level === 'Intermediate Risk' && styles.scoreBadgeTextPlain]}>{stopBangScore}/8</Text>
            </View>
          </View>
          <View style={styles.tierSubtitleRow}>
            {stopBangRisk.high && <CautionIcon size={16} color={stopBangRisk.color} />}
            <Text style={[styles.lemonSubtitle, styles.tierSubtitle, { color: stopBangRisk.color }]}>{stopBangRisk.level}</Text>
          </View>

          {STOP_BANG_QUESTIONS.map((q, idx) => (
            <Pressable
              key={idx}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: !!(stopBang[idx]) }}
              aria-checked={!!(stopBang[idx])}
              style={[styles.stopBangItem, stopBang[idx] && styles.stopBangItemActive]}
              onPress={() => toggleStopBang(idx)}
            >
              <View style={[styles.stopBangCheck, stopBang[idx] && styles.stopBangCheckActive]}>
                {stopBang[idx] && <Text style={styles.stopBangCheckMark}>✓</Text>}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.stopBangLabel, stopBang[idx] && styles.stopBangLabelActive]}>{q.label}</Text>
                <Text style={styles.stopBangDetail}>{q.detail}</Text>
              </View>
            </Pressable>
          ))}

          <View style={[styles.backupCard, { borderColor: tierBorder(Colors, stopBangRisk.color), marginTop: 12 }]}>
            <View style={styles.backupHeader}>
              {stopBangRisk.high
                ? <CautionIcon size={16} color={stopBangRisk.color} />
                : <AlertTriangle size={16} color={stopBangRisk.color} />}
              <CardTitle title="Clinical Implication" color={stopBangRisk.color} />
            </View>
            <Text style={styles.backupText}>{stopBangRisk.implication}</Text>
          </View>

          <View style={styles.formulaCard}>
            <Text style={styles.formulaTitle}>STOP-BANG Risk Thresholds</Text>
            <Text style={styles.formulaText}>0–2: Low risk OSA (~10%)</Text>
            <Text style={styles.formulaText}>3–4: Intermediate risk (~30%)</Text>
            <Text style={styles.formulaText}>5–8: High risk OSA (~60–90%)</Text>
            <Text style={styles.formulaText}>Score ≥5 = 70% sensitive for severe OSA</Text>
          </View>
        </>
      )}

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

/** Tap targets sized by useLegacyStyles: 48 pt, or 64 pt in glove mode (B-11, B-28). */
const CONTROLS = ['lemonItem', 'sectionTab', 'segmentItem', 'stopBangItem', 'toggleBtn'] as const;

const makeStyles = (Colors: LegacyColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  riskBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    gap: 12,
    borderWidth: 1.5,
  },
  riskText: { ...textRoles.cardTitle },
  riskSubtext: { ...textRoles.secondary, color: Colors.textTertiary, marginTop: 2 },
  sectionTabRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  sectionTab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.card,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionTabActive: { backgroundColor: Colors.accentMuted, borderColor: Colors.accent },
  sectionTabText: { ...textRoles.label, color: Colors.textSecondary },
  sectionTabTextActive: { color: Colors.accent },
  sectionTitle: { ...textRoles.cardTitle, color: Colors.textPrimary, marginBottom: 8, marginTop: 4 },
  segmented: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentItem: { flex: 1, paddingVertical: 12, borderRadius: 8, alignItems: 'center' },
  segmentText: { ...textRoles.cardTitle, color: Colors.textSecondary },
  segmentTextActive: { color: Colors.textInverse },
  mpDescCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1.5,
    marginTop: 8,
    marginBottom: 16,
  },
  mpGrade: { ...textRoles.cardTitle },
  mpDetail: { ...textRoles.secondary, color: Colors.textSecondary, marginTop: 4 },
  mpRisk: { ...textRoles.label, marginTop: 8, textTransform: 'uppercase' },
  examCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
  },
  toggleRow: { paddingVertical: 8 },
  toggleLabel: { ...textRoles.cardTitle, color: Colors.textPrimary, marginBottom: 8 },
  toggleOptions: { flexDirection: 'row', gap: 8 },
  toggleOptionsStacked: { flexDirection: 'column' },
  toggleBtnShared: rowFill,
  toggleBtnStacked: { paddingHorizontal: 8 },
  toggleBtn: {
    minHeight: 44,
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  toggleBtnActive: { backgroundColor: Colors.accentMuted, borderColor: Colors.accent },
  toggleBtnAbnormal: { backgroundColor: Colors.warningMuted, borderColor: Colors.warning },
  toggleBtnText: { ...textRoles.label, color: Colors.textSecondary, textAlign: 'center' as const, flexShrink: 1 },
  toggleBtnTextActive: { color: Colors.accent },
  toggleBtnTextAbnormal: { color: Colors.warning },
  rowDivider: { height: 1, backgroundColor: Colors.border, marginVertical: 4 },
  backupCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1.5,
    marginTop: 4,
    marginBottom: 8,
  },
  backupHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 12 },
  backupTitle: { ...textRoles.label, textTransform: 'uppercase', letterSpacing: 0.4 },
  backupItem: { flexDirection: 'row', gap: 8, marginBottom: 8, alignItems: 'flex-start' },
  backupBullet: { ...textRoles.cardTitle, marginTop: 0 },
  backupText: { ...textRoles.secondary, color: Colors.textSecondary, flex: 1 },
  scoreHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  stopBangHeader: { flex: 1 },
  scoreBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 8 },
  scoreBadgeText: { ...textRoles.cardTitle, color: Colors.textInverse },
  scoreBadgePlain: { backgroundColor: Colors.card, borderWidth: 1, borderColor: Colors.border },
  scoreBadgeTextPlain: { color: Colors.textPrimary },
  tierTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  tierSubtitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  tierSubtitle: { flexShrink: 1, marginBottom: 0 },
  lemonSubtitle: { ...textRoles.secondary, color: Colors.textTertiary, marginBottom: 16 },
  lemonItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  // U2.3c (D-60): a ticked criterion is a selected control (the accent), as the toggles are.
  lemonItemActive: { backgroundColor: Colors.accentMuted, borderColor: Colors.accent },
  lemonCheck: {
    width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: Colors.border,
    backgroundColor: Colors.surface, alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  lemonCheckActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  lemonCheckMark: { ...textRoles.label, color: Colors.textInverse },
  lemonLabel: { ...textRoles.cardTitle, color: Colors.textPrimary, marginBottom: 2 },
  lemonLabelActive: { color: Colors.textPrimary },
  lemonDetail: { ...textRoles.secondary, color: Colors.textTertiary },
  stopBangItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stopBangItemActive: { backgroundColor: Colors.accentMuted, borderColor: Colors.accent },
  stopBangCheck: {
    width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: Colors.textTertiary,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  stopBangCheckActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  stopBangCheckMark: { ...textRoles.label, color: Colors.textInverse },
  stopBangLabel: { ...textRoles.cardTitle, color: Colors.textPrimary, marginBottom: 2 },
  stopBangLabelActive: { color: Colors.textPrimary },
  stopBangDetail: { ...textRoles.secondary, color: Colors.textTertiary },
  formulaCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 8,
    marginBottom: 8,
  },
  formulaTitle: { ...textRoles.label, color: Colors.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  formulaText: { ...textRoles.secondary, color: Colors.textTertiary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', marginBottom: 4 },
  bottomSpacer: { height: 20 },
});
