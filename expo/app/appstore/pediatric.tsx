import React, { type ComponentRef, useState, useMemo, useRef } from 'react';
import { View, ScrollView, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { Pressable } from '../../features/Pressable';
import { textRoles } from '@/constants/theme';
import { V1Title, useTitleOnScroll, V1Text as Text } from '@/features/V1Frame';
import { NumberFields } from '@/features/NumberFields';
import Slider from '@/components/ui/AdaptiveSlider';
import * as Haptics from 'expo-haptics';
import { useLegacyStyles, LegacyColors } from '@/components/ui/legacyPalette';
import { pediatricV1 } from '@/utils/pediatricV1';
import { doseText } from '@/utils/calculations';
import { airwayRowLabel, infantAirwayBand, OUTSIDE_BAND } from '@/content/pediatricAirway';
import { VITAL_SIGNS } from '@/content/appstore/pediatricVitals.v1';
import { pediatricSuxView } from '@/content/calculatorViewsV1';
import { CitationPanel } from '@/components/ui';
import { gridStacked } from '@/components/ui/clinical';
import { AlertCircle } from '../../components/ui/icons';

function ResultCard({ label, value, unit, color, wide }: { label: string; value: string; unit?: string; color: string; wide?: boolean }) {
  const { styles } = useLegacyStyles(makeStyles, CONTROLS);
  // S-457: at a large text size a tile takes the whole row; in half of it "14.5" broke after the point.
  const large = gridStacked(useWindowDimensions().fontScale);
  return (
    <View style={[styles.resultCard, (wide || large) && styles.resultCardWide]}>
      <Text style={styles.resultLabel}>{label}</Text>
      <View style={styles.resultValueRow}>
        <Text style={[styles.resultValue, { color }]}>{value}</Text>
        {unit && <Text style={styles.resultUnit}>{unit}</Text>}
      </View>
    </View>
  );
}

function InfoRow({ label, value, color }: { label: string; value: string; color?: string }) {
  const { styles } = useLegacyStyles(makeStyles, CONTROLS);
  const large = gridStacked(useWindowDimensions().fontScale);
  return (
    <View style={large ? styles.infoStack : styles.infoRow}>
      <Text style={[styles.infoLabel, !large && styles.half]}>{label}</Text>
      <Text style={[styles.infoValue, !large && styles.valueHalf, color ? { color } : undefined]}>{value}</Text>
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  const { styles } = useLegacyStyles(makeStyles, CONTROLS);
  return <Text style={styles.sectionTitle}>{title}</Text>;
}
export default function PediatricSetupScreen() {
  const { Colors, styles } = useLegacyStyles(makeStyles, CONTROLS);
  const titleScroll = useTitleOnScroll('Pediatric sizing and doses');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const large = gridStacked(useWindowDimensions().fontScale);
  const [age, setAge] = useState<number>(5);
  const [weight, setWeight] = useState<number>(20);
  const [activeSection, setActiveSection] = useState<'airway' | 'drugs' | 'vitals'>('airway');

  // v1.0.0 formulas, unchanged, shared with the 2.0 pediatric workspace (utils/pediatricV1.ts, tested).
  const calculations = useMemo(() => pediatricV1(age, weight), [age, weight]);

  // B24: under 1 year Table 42-6 comes first; the app's own tube, blade and LMA numbers stay below it, named as such.
  const band = infantAirwayBand(age, weight);

  const vitalSigns = useMemo(() => {
    return VITAL_SIGNS.find(v => age >= v.minAge && age < v.maxAge) ?? VITAL_SIGNS[VITAL_SIGNS.length - 1];
  }, [age]);

  const sectionTabs = [
    { key: 'airway' as const, label: 'Airway' },
    { key: 'drugs' as const, label: 'Drug Doses' },
    { key: 'vitals' as const, label: 'Vitals' },
  ];

  return (
    <NumberFields scroll={scroll}>
    <ScrollView ref={scroll} style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} {...titleScroll}>
      <V1Title title="Pediatric sizing and doses" />
      {/* Inputs. S-401: the slider gives whole years and half kilograms itself; a typed weight is used exactly, and a typed
          age that is not a whole number is refused in the field (`whole`), never rounded here. */}
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Age</Text>
          <Text style={styles.inputValue}>{age === 0 ? 'Neonate' : `${age} yr`}</Text>
        </View>
        <Slider accessibilityLabel="Age (yr)" style={styles.slider} minimumValue={0} maximumValue={16} step={1} value={age} whole
          onValueChange={setAge}
          minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>

      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Weight</Text>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.inputValue}>{weight} <Text style={styles.inputUnit}>kg</Text></Text>
            <Text style={styles.aplsHint}>APLS est. ≈ {calculations.aplsWeight} kg</Text>
          </View>
        </View>
        <Slider accessibilityLabel="Weight (kg)" style={styles.slider} minimumValue={1} maximumValue={80} step={0.5} value={weight}
          onValueChange={setWeight}
          minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>

      {/* Section Tabs */}
      <View style={[styles.sectionTabRow, large && styles.stacked]}>
        {sectionTabs.map(t => (
          <Pressable
            key={t.key}
            accessibilityRole="button"
            accessibilityState={{ selected: activeSection === t.key }}
            aria-pressed={activeSection === t.key}
            style={[styles.sectionTab, !large && styles.half, activeSection === t.key && styles.sectionTabActive]}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setActiveSection(t.key);
            }}
          >
            <Text style={[styles.sectionTabText, activeSection === t.key && styles.sectionTabTextActive]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* ── Airway ── */}
      {activeSection === 'airway' && (
        <>
          {/* U2.3c (S-133, D-60): results and doses are not colour-coded by drug or by kind (purple is Suggested only,
              red crisis only, amber a caution with its icon); each row's name says what it is. Values unchanged (D-12). */}
          <SectionHeader title="ETT & Airway Sizing" />
          {band && (
            <>
              <View style={styles.infoCard}>
                <Text style={styles.formulaTitle}>{band.title}</Text>
                {band.rows.map((r) => <InfoRow key={r.label} label={r.label} value={r.value} />)}
                {band.outside && <Text style={styles.formulaText}>{OUTSIDE_BAND}</Text>}
              </View>
              <View style={{ marginBottom: 12 }}>
                <CitationPanel ids={['mm7-ch42']} />
              </View>
            </>
          )}
          <View style={styles.resultsGrid}>
            <ResultCard label={airwayRowLabel('ETT Uncuffed', 'ettUncuffed', band)} value={calculations.ettUncuffed} unit="mm" color={Colors.textPrimary} />
            <ResultCard label={airwayRowLabel('ETT Cuffed', 'ettCuffed', band)} value={calculations.ettCuffed} unit="mm" color={Colors.textPrimary} />
            <ResultCard label={airwayRowLabel('ETT Depth', 'ettDepth', band)} value={calculations.ettDepth} unit="cm" color={Colors.textPrimary} />
            <ResultCard label={airwayRowLabel('LMA Size', 'lmaSize', band)} value={calculations.lmaSize} color={Colors.textPrimary} />
          </View>

          <View style={styles.infoCard}>
            <InfoRow label={airwayRowLabel('Laryngoscope blade', 'bladeRec', band)} value={calculations.bladeRec} />
            <View style={styles.infoDivider} />
            <InfoRow label="Circuit" value={calculations.circuitType} />
            <View style={styles.infoDivider} />
            <InfoRow label="Maintenance fluids" value={`${calculations.maintenanceFluid} mL/hr`} />
          </View>

          <View style={styles.formulaCard}>
            <Text style={styles.formulaTitle}>Formulas</Text>
            <Text style={styles.formulaText}>ETT Uncuffed = (Age/4) + 4</Text>
            <Text style={styles.formulaText}>ETT Cuffed   = (Age/4) + 3.5</Text>
            <Text style={styles.formulaText}>ETT Depth    = (Age/2) + 12</Text>
            <Text style={styles.formulaText}>Weight (APLS) = 3×Age + 7 (1–12yr)</Text>
          </View>
        </>
      )}

      {/* ── Drug Doses ── */}
      {activeSection === 'drugs' && (
        <>
          <SectionHeader title="Induction & Airway" />
          <View style={styles.infoCard}>
            <InfoRow label="Propofol" value={`${calculations.propofol} mg IV`} />
            <View style={styles.infoDivider} />
            <InfoRow label="Ketamine" value={`${calculations.ketamine} mg IV`} />
            <View style={styles.infoDivider} />
            <InfoRow label="Succinylcholine" value={`${calculations.succinylcholine} mg IV (${weight < 2 ? '2' : '1.5'} mg/kg)`} />
            <View style={styles.infoDivider} />
            <InfoRow label="Rocuronium" value={`${calculations.rocuronium} mg IV (0.6 mg/kg)`} />
            <View style={styles.infoDivider} />
            <InfoRow label="Fentanyl" value={`${calculations.fentanyl} mcg IV (2 mcg/kg)`} />
          </View>

          {/* V-D52h (D-52): the adopted view beside the v1 succinylcholine rule, which D-30 keeps. */}
          <View style={styles.formulaCard}>
            <Text style={styles.formulaTitle}>{pediatricSuxView.title}</Text>
            <Text style={styles.viewBody}>{pediatricSuxView.body}</Text>
          </View>
          <CitationPanel ids={pediatricSuxView.sources} />

          <SectionHeader title="Resuscitation" />
          <View style={styles.infoCard}>
            <InfoRow label="Epinephrine (ACLS)" value={`${calculations.epiACLS} mg IV (0.01 mg/kg, max 1 mg)`} />
            <View style={styles.infoDivider} />
            <InfoRow label="Atropine" value={`${calculations.atropine} mg IV (min 0.1 mg)`} />
            <View style={styles.infoDivider} />
            <InfoRow label="Fluid bolus" value={`${calculations.fluidBolus10}–${calculations.fluidBolus20} mL (10–20 mL/kg)`} />
            <View style={styles.infoDivider} />
            <InfoRow label="Defibrillation" value={`${calculations.defibInitial} J initial → ${calculations.defibSubsequent} J (2 J/kg → 4 J/kg; later ≥ 4 J/kg, max 10 J/kg or adult dose)`} />
          </View>

          <SectionHeader title="Analgesia" />
          <View style={styles.infoCard}>
            <InfoRow label="Morphine" value={`${calculations.morphine} mg IV (0.1 mg/kg)`} />
            <View style={styles.infoDivider} />
            <InfoRow label="Acetaminophen IV" value={`${Math.round(weight * 15)} mg IV (15 mg/kg)`} />
            <View style={styles.infoDivider} />
            <InfoRow label="Ketorolac" value={`${doseText(weight * 0.5, 1)} mg IV (0.5 mg/kg, max 30 mg)`} />
          </View>

          <View style={[styles.formulaCard, { borderColor: Colors.warning }]}>
            {/* U2.3c (D-60): a caution, so amber with the caution icon. */}
            <View style={styles.cautionTitleRow}>
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
                <AlertCircle size={16} color={Colors.warning} strokeWidth={2} />
              </View>
              <Text style={[styles.formulaTitle, { color: Colors.warning, marginBottom: 0, flexShrink: 1 }]}>Safety Reminders</Text>
            </View>
            <Text style={styles.formulaText}>• Always verify weight — doses are weight-based</Text>
            <Text style={styles.formulaText}>• Check max adult dose caps (do not exceed)</Text>
            <Text style={styles.formulaText}>• Succinylcholine IM: 4 mg/kg if no IV access</Text>
            <Text style={styles.formulaText}>• Neonates: succinylcholine 2 mg/kg (higher dose)</Text>
          </View>
        </>
      )}

      {/* ── Vitals ── */}
      {activeSection === 'vitals' && (
        <>
          <View style={styles.infoCard}>
            <Text style={styles.vitalsAgeLabel}>{vitalSigns.ageLabel}</Text>
            <View style={[styles.vitalsGrid, large && styles.stacked]}>
              <View style={[styles.vitalsCell, !large && styles.vitalsHalf]}>
                <Text style={styles.vitalsLabel}>Heart Rate</Text>
                <Text style={styles.vitalsValue}>{vitalSigns.hr}</Text>
                <Text style={styles.vitalsUnit}>bpm</Text>
              </View>
              <View style={[styles.vitalsCell, !large && styles.vitalsHalf]}>
                <Text style={styles.vitalsLabel}>Resp Rate</Text>
                <Text style={styles.vitalsValue}>{vitalSigns.rr}</Text>
                <Text style={styles.vitalsUnit}>breaths/min</Text>
              </View>
              <View style={[styles.vitalsCell, !large && styles.vitalsHalf]}>
                <Text style={styles.vitalsLabel}>SBP</Text>
                <Text style={styles.vitalsValue}>{vitalSigns.sbp}</Text>
                <Text style={styles.vitalsUnit}>mmHg</Text>
              </View>
              <View style={[styles.vitalsCell, !large && styles.vitalsHalf]}>
                <Text style={styles.vitalsLabel}>DBP</Text>
                <Text style={styles.vitalsValue}>{vitalSigns.dbp}</Text>
                <Text style={styles.vitalsUnit}>mmHg</Text>
              </View>
            </View>
          </View>

          <SectionHeader title="Blood Pressure — Min Acceptable" />
          <View style={styles.infoCard}>
            <InfoRow label="Min SBP (5th percentile)" value={`${70 + (2 * age)} mmHg`} />
            <View style={styles.infoDivider} />
            <InfoRow label="Formula" value="70 + (2 × Age in years)" />
          </View>

          <SectionHeader title="All Age Groups" />
          {VITAL_SIGNS.map((v, idx) => (
            <View key={idx} style={[styles.vitalsAgeRow, vitalSigns.ageLabel === v.ageLabel && styles.vitalsAgeRowActive]}>
              <Text style={styles.vitalsAgeRowLabel}>{v.ageLabel}</Text>
              <Text style={styles.vitalsAgeRowValues}>HR {v.hr} · RR {v.rr} · BP {v.sbp}/{v.dbp}</Text>
            </View>
          ))}

          <View style={styles.formulaCard}>
            <Text style={styles.formulaTitle}>Key Pediatric Reminders</Text>
            <Text style={styles.formulaText}>SpO2 target: 95–99% (93–96% in premature/CHD)</Text>
            <Text style={styles.formulaText}>ETCO2 target: 35–45 mmHg</Text>
            <Text style={styles.formulaText}>Temp: maintain normothermia 36–37.5°C</Text>
            <Text style={styles.formulaText}>Glucose: monitor in neonates (target 70–100)</Text>
          </View>
        </>
      )}

      <View style={styles.bottomSpacer} />
    </ScrollView>
    </NumberFields>
  );
}

/** Tap targets sized by useLegacyStyles: 48 pt, or 64 pt in glove mode (B-11, B-28). */
const CONTROLS = ['sectionTab'] as const;

const makeStyles = (Colors: LegacyColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40 },
  inputSection: {
    backgroundColor: Colors.card, borderRadius: 12, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: Colors.border,
  },
  inputRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  inputLabel: { ...textRoles.cardTitle, color: Colors.textPrimary },
  inputValue: { ...textRoles.screenTitle, fontVariant: ['tabular-nums'], color: Colors.textPrimary },
  inputUnit: { ...textRoles.body, color: Colors.textSecondary },
  aplsHint: { ...textRoles.secondary, color: Colors.textTertiary, textAlign: 'right' as const, marginTop: 2 },
  slider: { width: '100%', height: 40 },
  sectionTabRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  sectionTab: {
    paddingVertical: 8, borderRadius: 8, backgroundColor: Colors.card,
    alignItems: 'center', borderWidth: 1, borderColor: Colors.border,
  },
  // S-457: at a large text size each tab, vital sign and dose has its own line. A column, not a wrapping row of full-width
  // items: the phone sizes those for the narrow width first and draws the next block over them.
  stacked: { flexDirection: 'column', flexWrap: 'nowrap' },
  vitalsHalf: { flex: 1, minWidth: '40%' },
  sectionTabActive: { backgroundColor: Colors.accentMuted, borderColor: Colors.accent },
  sectionTabText: { ...textRoles.label, color: Colors.textSecondary },
  sectionTabTextActive: { color: Colors.accent },
  sectionTitle: { ...textRoles.cardTitle, color: Colors.textSecondary, marginTop: 12, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  resultsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 8 },
  resultCard: {
    width: '48%', backgroundColor: Colors.card, borderRadius: 12, padding: 16,
    marginBottom: 8, borderWidth: 1, borderColor: Colors.border,
  },
  resultCardWide: { width: '100%' },
  resultLabel: { ...textRoles.label, color: Colors.textSecondary, marginBottom: 4 },
  resultValueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  resultValue: { ...textRoles.screenTitle, fontVariant: ['tabular-nums'] },
  resultUnit: { ...textRoles.label, color: Colors.textSecondary },
  infoCard: {
    backgroundColor: Colors.card, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: Colors.border, marginBottom: 8,
  },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  infoStack: { paddingVertical: 8, gap: 2 },
  half: { flex: 1 },
  valueHalf: { flex: 1, textAlign: 'right' as const },
  infoLabel: { ...textRoles.label, color: Colors.textSecondary },
  infoValue: { ...textRoles.cardTitle, fontVariant: ['tabular-nums'], color: Colors.textPrimary },
  infoDivider: { height: 1, backgroundColor: Colors.border, marginVertical: 2 },
  formulaCard: {
    backgroundColor: Colors.card, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: Colors.border, marginTop: 8, marginBottom: 8,
  },
  formulaTitle: { ...textRoles.label, color: Colors.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  cautionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  viewBody: { ...textRoles.body, color: Colors.textPrimary },
  formulaText: { ...textRoles.secondary, color: Colors.textTertiary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', marginBottom: 4 },
  vitalsAgeLabel: { ...textRoles.cardTitle, color: Colors.textPrimary, marginBottom: 16 },
  vitalsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  vitalsCell: { backgroundColor: Colors.surface, borderRadius: 12, padding: 12, alignItems: 'center' },
  vitalsLabel: { ...textRoles.label, color: Colors.textTertiary, textTransform: 'uppercase', marginBottom: 4 },
  vitalsValue: { ...textRoles.numeralLarge, color: Colors.textPrimary },
  vitalsUnit: { ...textRoles.secondary, color: Colors.textTertiary, marginTop: 2 },
  vitalsAgeRow: {
    backgroundColor: Colors.card, borderRadius: 8, padding: 12, marginBottom: 8,
    borderWidth: 1, borderColor: Colors.border,
  },
  // U2.3c (D-60): the current age group is marked by a stronger border and raised fill, not the action colour.
  vitalsAgeRowActive: { borderColor: Colors.textSecondary, borderWidth: 2, backgroundColor: Colors.cardElevated },
  vitalsAgeRowLabel: { ...textRoles.label, color: Colors.textPrimary, marginBottom: 4 },
  vitalsAgeRowValues: { ...textRoles.secondary, color: Colors.textTertiary },
  bottomSpacer: { height: 20 },
});
