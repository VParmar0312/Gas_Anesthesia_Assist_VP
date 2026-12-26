import React, { useState, useMemo } from 'react';
import { View, ScrollView, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { Pressable } from '../../features/Pressable';
import { rowFill, textRoles } from '@/constants/theme';
import { V1Title, useTitleOnScroll, V1Text as Text } from '@/features/V1Frame';
import { V1Scroll } from '@/features/V1Scroll';
import Slider from '@/components/ui/AdaptiveSlider';
import { AlertCircle, Scale, Droplets, Heart, Syringe, Wind, Activity, FlaskConical, Pill } from '../../components/ui/icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { initialCalcTab } from '@/content/calculatorViews';
import { useLegacyStyles, LegacyColors } from '@/components/ui/legacyPalette';
import { localAnesthetics } from '@/content/appstore/drugs.v1';
import { Gender } from '@/content/appstore/types';
import { VOLATILE_AGENTS, VASOACTIVE_DRUGS, ANTIBIOTIC_PROCEDURES } from '@/content/appstore/calculators.v1';
import { localAdoptedV1, macViews, dripViews, fluidsView, bloodViewV1, type CalcView } from '@/content/calculatorViewsV1';
import { weightStepDose } from '@/content/antibioticProphylaxis';
import { CitationPanel } from '@/components/ui';
import { gridStacked } from '@/components/ui/clinical';
import { ACCESSIBILITY_SCALE } from '@/components/ui/Row';
import { bodyWeightV1, fluidsV1, bloodV1, EBV_BANDS_V1, localAnestheticV1, localVolumeV1, macV1, ponvV1, dripV1, dripFormulaV1, opioidV1, LBM_NOT_GIVEN, IBW_UNDER_60_IN, jamesPeakKg } from '@/utils/calculatorsV1';

type CalcTab = 'weight' | 'fluids' | 'blood' | 'local' | 'mac' | 'ponv' | 'drip' | 'abx';

function TabButton({ label, active, onPress, icon, textScale }: { label: string; active: boolean; onPress: () => void; icon: React.ReactNode; textScale: number }) {
  const { styles } = useLegacyStyles(makeStyles, CONTROLS);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      aria-pressed={active}
      style={[styles.tabBtn, textScale > 1 && styles.tabBtnGrown, textScale >= ACCESSIBILITY_SCALE && styles.tabBtnLarge, active && styles.tabBtnActive]}
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
    >
      {icon}
      <Text style={[styles.tabBtnText, (Platform.OS === 'web' || textScale > 1) && styles.tabBtnTextShrink, active && styles.tabBtnTextActive]}>{label}</Text>
    </Pressable>
  );
}

/**
 * A calculator result in the neutral numeral colour (textPrimary). A result's colour carried no meaning, and purple,
 * amber and red each have one elsewhere (D-60: purple is Suggested, red is crisis or destructive), so none is used here.
 */
function ResultRow({ label, value, unit, small }: { label: string; value: string; unit?: string; small?: boolean }) {
  const { styles } = useLegacyStyles(makeStyles, CONTROLS);
  // S-448, S-457: at a large text size the label keeps 60% of the row or the value goes under it, and the unit runs on
  // from its number in one text, so the two part only where the line ends.
  const large = gridStacked(useWindowDimensions().fontScale);
  return (
    <View style={[styles.resultRow, large && styles.resultRowLarge]}>
      <Text style={[styles.resultLabel, large && styles.resultLabelLarge, small && { ...textRoles.secondary }]}>{label}</Text>
      {large ? (
        <Text style={[styles.resultValue, styles.shrinks, small && { ...textRoles.body }]}>
          {value}
          {unit && <Text style={styles.resultUnit}> {unit}</Text>}
        </Text>
      ) : (
        <View style={styles.resultRight}>
          <Text style={[styles.resultValue, small && { ...textRoles.body }]}>{value}</Text>
          {unit && <Text style={styles.resultUnit}>{unit}</Text>}
        </View>
      )}
    </View>
  );
}

/** V-D52d (D-52): the adopted textbook view beside a v1 tab, with its sources; the v1 numbers above stay as shipped. */
function TextbookViews({ views }: { views: CalcView[] }) {
  const { styles } = useLegacyStyles(makeStyles, CONTROLS);
  if (views.length === 0) return null;
  const ids = [...new Set(views.flatMap((v) => v.sources))];
  return (
    <View>
      {views.map((v) => (
        <View key={v.title} style={styles.formulaCard}>
          <Text style={styles.formulaTitle}>{v.title}</Text>
          <Text style={styles.recommendText}>{v.body}</Text>
        </View>
      ))}
      <CitationPanel ids={ids} />
    </View>
  );
}

function SectionHeader({ title }: { title: string }) {
  const { styles } = useLegacyStyles(makeStyles, CONTROLS);
  return <Text style={styles.sectionHeader}>{title}</Text>;
}

export default function CalculatorsScreen() {
  const { Colors, styles } = useLegacyStyles(makeStyles, CONTROLS);
  const titleScroll = useTitleOnScroll('Clinical calculators');
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  // U4.7 (S-091): a link may name the view to open first (?tab=drip, from Tools); a missing or unknown value opens Weight.
  const [activeTab, setActiveTab] = useState<CalcTab>(initialCalcTab(tab));
  // S-128: the tab chips size themselves by the system text size (see tabBtn).
  const { fontScale } = useWindowDimensions();
  const large = gridStacked(fontScale);

  // Shared inputs
  const [weight, setWeight] = useState<number>(70);
  const [height, setHeight] = useState<number>(170);
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState<number>(40);

  // Fluid calc
  const [npoHours, setNpoHours] = useState<number>(8);

  // Blood calc
  const [hctInitial, setHctInitial] = useState<number>(40);
  const [hctMinimum, setHctMinimum] = useState<number>(25);

  // Local anesthetic
  const [selectedLA, setSelectedLA] = useState<number>(0);
  const [useEpi, setUseEpi] = useState<boolean>(false);

  // MAC calculator
  const [selectedAgent, setSelectedAgent] = useState<number>(0);
  const [n2oPercent, setN2oPercent] = useState<number>(0);
  const [opioidMACSavings, setOpioidMACSavings] = useState<number>(0);

  // PONV
  const [ponvFemale, setPonvFemale] = useState(false);
  const [ponvNonSmoker, setPonvNonSmoker] = useState(false);
  const [ponvHistory, setPonvHistory] = useState(false);
  const [ponvOpioids, setPonvOpioids] = useState(false);

  // Vasoactive
  const [selectedDrip, setSelectedDrip] = useState<number>(0);
  const [dripDose, setDripDose] = useState<number>(0.1);

  // Antibiotic
  const [selectedProcedure, setSelectedProcedure] = useState<number>(0);
  const [hasPCNAllergy, setHasPCNAllergy] = useState<boolean>(false);

  // Opioid converter
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept verbatim from the App Store v1.0.0 screen (opioid tab state is not rendered there)
  const [selectedFromOpioid, setSelectedFromOpioid] = useState<number>(0);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept verbatim from the App Store v1.0.0 screen (opioid tab state is not rendered there)
  const [opioidDose, setOpioidDose] = useState<number>(10);

  // ── Body Weight ──────────────────────────────────────────────────────────
  const bodyWeightMetrics = useMemo(() => bodyWeightV1(weight, height, gender), [weight, height, gender]);

  // ── Fluids ───────────────────────────────────────────────────────────────
  const fluidCalcs = useMemo(() => fluidsV1(weight, npoHours), [weight, npoHours]);

  // ── Blood ────────────────────────────────────────────────────────────────
  const bloodCalcs = useMemo(
    () => bloodV1(weight, age, gender, hctInitial, hctMinimum),
    [weight, age, gender, hctInitial, hctMinimum],
  );

  // ── Local Anesthetic ─────────────────────────────────────────────────────
  const laCalcs = useMemo(() => localAnestheticV1(localAnesthetics[selectedLA], useEpi, weight), [selectedLA, useEpi, weight]);

  // ── MAC ──────────────────────────────────────────────────────────────────
  const macCalcs = useMemo(
    () => macV1(selectedAgent, age, n2oPercent, opioidMACSavings),
    [selectedAgent, age, n2oPercent, opioidMACSavings],
  );

  // ── PONV ─────────────────────────────────────────────────────────────────
  const ponvCalcs = useMemo(() => {
    const result = ponvV1([ponvFemale, ponvNonSmoker, ponvHistory, ponvOpioids]);
    // U2.3c (S-133, D-60): a risk tier is a caution, not a crisis: High is amber with the caution icon, Moderate is plain
    // text; the tiers' words and numbers are unchanged (D-12).
    const levelColor = result.level === 'Low' ? Colors.success : result.level === 'Moderate' ? Colors.textPrimary : Colors.warning;
    return { ...result, levelColor };
  }, [ponvFemale, ponvNonSmoker, ponvHistory, ponvOpioids, Colors]);

  // ── Vasoactive Drip ──────────────────────────────────────────────────────
  const dripCalcs = useMemo(() => dripV1(VASOACTIVE_DRUGS[selectedDrip], dripDose, weight), [selectedDrip, dripDose, weight]);

  // ── Opioid Converter ─────────────────────────────────────────────────────
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- kept verbatim from the App Store v1.0.0 screen (opioid tab state is not rendered there)
  const opioidCalcs = useMemo(() => opioidV1(selectedFromOpioid, opioidDose), [selectedFromOpioid, opioidDose]);

  // ── Render helpers ───────────────────────────────────────────────────────

  const renderWeightCalc = () => (
    <View>
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Weight</Text>
          <Text style={styles.inputValue}>{weight} <Text style={styles.inputUnit}>kg</Text></Text>
        </View>
        <Slider accessibilityLabel="Weight (kg)" style={styles.slider} minimumValue={20} maximumValue={200} step={1} value={weight} onValueChange={setWeight} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Height</Text>
          <Text style={styles.inputValue}>{height} <Text style={styles.inputUnit}>cm</Text></Text>
        </View>
        <Slider accessibilityLabel="Height (cm)" style={styles.slider} minimumValue={100} maximumValue={220} step={1} value={height} onValueChange={setHeight} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>
      <View style={[styles.genderRow, large && styles.stacked]}>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: gender === 'male' }} aria-pressed={gender === 'male'} style={[styles.genderBtn, !large && styles.half, gender === 'male' && styles.genderBtnActive]} onPress={() => setGender('male')}>
          <Text style={[styles.genderText, gender === 'male' && styles.genderTextActive]}>Male</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: gender === 'female' }} aria-pressed={gender === 'female'} style={[styles.genderBtn, !large && styles.half, gender === 'female' && styles.genderBtnActive]} onPress={() => setGender('female')}>
          <Text style={[styles.genderText, gender === 'female' && styles.genderTextActive]}>Female</Text>
        </Pressable>
      </View>
      <View style={styles.resultsCard}>
        <ResultRow label="BMI" value={bodyWeightMetrics.bmi} unit={`kg/m² (${bodyWeightMetrics.bmiCategory})`} />
        <View style={styles.divider} />
        <ResultRow label="Ideal Body Weight" value={bodyWeightMetrics.ibw} unit="kg" />
        <View style={styles.divider} />
        <ResultRow label="Lean Body Mass" value={bodyWeightMetrics.lbm} unit={bodyWeightMetrics.lbm === LBM_NOT_GIVEN ? undefined : 'kg'} />
        {weight > jamesPeakKg(height, gender) && (
          <Text style={styles.sliderHint}>{`Above ${Math.round(jamesPeakKg(height, gender))} kg at this height the James equation falls as weight rises, so it reads too low.`}</Text>
        )}
        <View style={styles.divider} />
        <ResultRow label="Adjusted Body Weight" value={bodyWeightMetrics.abw} unit="kg" />
      </View>
      <View style={styles.formulaCard}>
        <Text style={styles.formulaTitle}>Formulas (Devine; LBM James)</Text>
        <Text style={styles.formulaText}>IBW ♂: 50 + 2.3 × (height_in − 60)</Text>
        <Text style={styles.formulaText}>IBW ♀: 45.5 + 2.3 × (height_in − 60)</Text>
        <Text style={styles.formulaText}>{IBW_UNDER_60_IN}</Text>
        <Text style={styles.formulaText}>ABW: IBW + 0.4 × (actual − IBW)</Text>
        <Text style={styles.formulaText}>LBM ♂: 1.1 × kg − 128 × (kg / cm)²</Text>
        <Text style={styles.formulaText}>LBM ♀: 1.07 × kg − 148 × (kg / cm)²</Text>
      </View>
    </View>
  );

  const renderFluidsCalc = () => (
    <View>
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Weight</Text>
          <Text style={styles.inputValue}>{weight} <Text style={styles.inputUnit}>kg</Text></Text>
        </View>
        <Slider accessibilityLabel="Weight (kg)" style={styles.slider} minimumValue={5} maximumValue={200} step={1} value={weight} onValueChange={setWeight} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>NPO Duration</Text>
          <Text style={styles.inputValue}>{npoHours} <Text style={styles.inputUnit}>hours</Text></Text>
        </View>
        <Slider accessibilityLabel="NPO Duration (hours)" style={styles.slider} minimumValue={1} maximumValue={24} step={1} value={npoHours} onValueChange={setNpoHours} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>
      <View style={styles.resultsCard}>
        <ResultRow label="Maintenance Rate (4-2-1)" value={String(fluidCalcs.hourlyRate)} unit="mL/hr" />
        <View style={styles.divider} />
        <ResultRow label="NPO Deficit" value={String(fluidCalcs.npoDeficit)} unit="mL" />
        <View style={styles.divider} />
        <ResultRow label="1st Hour (50% deficit + maint)" value={String(fluidCalcs.firstHour)} unit="mL" />
        <View style={styles.divider} />
        <ResultRow label="2nd Hour (25% deficit + maint)" value={String(fluidCalcs.secondHour)} unit="mL" />
      </View>
      <View style={styles.formulaCard}>
        <Text style={styles.formulaTitle}>4-2-1 Rule</Text>
        <Text style={styles.formulaText}>First 10 kg: 4 mL/kg/hr</Text>
        <Text style={styles.formulaText}>Next 10 kg: 2 mL/kg/hr</Text>
        <Text style={styles.formulaText}>Each additional kg: 1 mL/kg/hr</Text>
      </View>
      <TextbookViews views={[fluidsView]} />
    </View>
  );

  const renderBloodCalc = () => (
    <View>
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Weight</Text>
          <Text style={styles.inputValue}>{weight} <Text style={styles.inputUnit}>kg</Text></Text>
        </View>
        <Slider accessibilityLabel="Weight (kg)" style={styles.slider} minimumValue={5} maximumValue={200} step={1} value={weight} onValueChange={setWeight} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Age</Text>
          <Text style={styles.inputValue}>{age < 1 ? '<1' : age} <Text style={styles.inputUnit}>yr</Text></Text>
        </View>
        <Slider accessibilityLabel="Age (yr)" style={styles.slider} minimumValue={0} maximumValue={90} step={1} value={age} onValueChange={setAge} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>
      <View style={[styles.genderRow, large && styles.stacked]}>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: gender === 'male' }} aria-pressed={gender === 'male'} style={[styles.genderBtn, !large && styles.half, gender === 'male' && styles.genderBtnActive]} onPress={() => setGender('male')}>
          <Text style={[styles.genderText, gender === 'male' && styles.genderTextActive]}>Male</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: gender === 'female' }} aria-pressed={gender === 'female'} style={[styles.genderBtn, !large && styles.half, gender === 'female' && styles.genderBtnActive]} onPress={() => setGender('female')}>
          <Text style={[styles.genderText, gender === 'female' && styles.genderTextActive]}>Female</Text>
        </Pressable>
      </View>
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Initial Hct</Text>
          <Text style={styles.inputValue}>{hctInitial}<Text style={styles.inputUnit}>%</Text></Text>
        </View>
        <Slider accessibilityLabel="Initial Hct (%)" style={styles.slider} minimumValue={15} maximumValue={60} step={1} value={hctInitial} onValueChange={setHctInitial} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Min Acceptable Hct</Text>
          <Text style={styles.inputValue}>{hctMinimum}<Text style={styles.inputUnit}>%</Text></Text>
        </View>
        <Slider accessibilityLabel="Min Acceptable Hct (%)" style={styles.slider} minimumValue={15} maximumValue={40} step={1} value={hctMinimum} onValueChange={setHctMinimum} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>
      <View style={styles.resultsCard}>
        <ResultRow label="Estimated Blood Volume" value={String(bloodCalcs.ebv)} unit="mL" />
        <View style={styles.divider} />
        <ResultRow label="Allowable Blood Loss" value={String(bloodCalcs.abl)} unit="mL" />
        <View style={styles.divider} />
        <ResultRow label="Hgb Transfusion Trigger" value={bloodCalcs.transfusionTrigger} unit="g/dL" />
      </View>
      <View style={styles.formulaCard}>
        <Text style={styles.formulaTitle}>EBV (mL/kg)</Text>
        {EBV_BANDS_V1.map((line) => <Text key={line} style={styles.formulaText}>{line}</Text>)}
        <Text style={styles.formulaText}>ABL = EBV × (Hct_i − Hct_min) / Hct_i</Text>
      </View>
      <TextbookViews views={[bloodViewV1(bloodCalcs.ebv, hctInitial, hctMinimum)].filter((v): v is CalcView => v !== null)} />
    </View>
  );

  const renderLocalCalc = () => (
    <View>
      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Weight</Text>
          <Text style={styles.inputValue}>{weight} <Text style={styles.inputUnit}>kg</Text></Text>
        </View>
        <Slider accessibilityLabel="Weight (kg)" style={styles.slider} minimumValue={5} maximumValue={200} step={1} value={weight} onValueChange={setWeight} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>
      <Text style={styles.subSectionTitle}>Select Agent</Text>
      <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {localAnesthetics.map((la, idx) => (
          <Pressable key={la.name} accessibilityRole="button" accessibilityState={{ selected: idx === selectedLA }} aria-pressed={idx === selectedLA} style={[styles.chip, idx === selectedLA && styles.chipActive]} onPress={() => setSelectedLA(idx)}>
            <Text style={[styles.chipText, idx === selectedLA && styles.chipTextActive]}>{la.name}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <View style={[styles.genderRow, large && styles.stacked]}>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: !useEpi }} aria-pressed={!useEpi} style={[styles.genderBtn, !large && styles.half, !useEpi && styles.genderBtnActive]} onPress={() => setUseEpi(false)}>
          <Text style={[styles.genderText, !useEpi && styles.genderTextActive]}>Without Epi</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ selected: useEpi }} aria-pressed={useEpi} style={[styles.genderBtn, !large && styles.half, useEpi && styles.genderBtnActive]} onPress={() => setUseEpi(true)}>
          <Text style={[styles.genderText, useEpi && styles.genderTextActive]}>With Epi</Text>
        </Pressable>
      </View>
      <View style={styles.resultsCard}>
        <ResultRow label="Agent" value={laCalcs.name} />
        <View style={styles.divider} />
        <ResultRow label="Max Dose" value={String(laCalcs.maxPerKg)} unit="mg/kg" />
        <View style={styles.divider} />
        <ResultRow label="Total Max for Patient" value={String(laCalcs.totalMax)} unit="mg" />
      </View>
      <View style={styles.concentrationCard}>
        <Text style={styles.formulaTitle}>Volume by Concentration</Text>
        {laCalcs.concentrations.map(conc => {
          const { mgPerMl, maxVol } = localVolumeV1(laCalcs.totalMax, conc);
          return (
            <View key={conc} style={styles.concRow}>
              <Text style={styles.concLabel}>{conc} ({mgPerMl} mg/mL)</Text>
              <Text style={styles.concValue}>{maxVol} mL max</Text>
            </View>
          );
        })}
      </View>
      <TextbookViews views={[localAdoptedV1(laCalcs.name, useEpi, weight)].filter((v): v is CalcView => v !== null)} />
    </View>
  );

  const renderMACCalc = () => (
    <View>
      <SectionHeader title="Volatile Agent" />
      <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
        {VOLATILE_AGENTS.map((a, idx) => (
          <Pressable key={a.name} accessibilityRole="button" accessibilityState={{ selected: idx === selectedAgent }} aria-pressed={idx === selectedAgent} style={[styles.chip, idx === selectedAgent && styles.chipActive]} onPress={() => setSelectedAgent(idx)}>
            <Text style={[styles.chipText, idx === selectedAgent && styles.chipTextActive]}>{a.name}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Patient Age</Text>
          <Text style={styles.inputValue}>{age} <Text style={styles.inputUnit}>yr</Text></Text>
        </View>
        <Slider accessibilityLabel="Patient Age (yr)" style={styles.slider} minimumValue={0} maximumValue={90} step={1} value={age} onValueChange={setAge} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>

      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>N₂O adjunct</Text>
          <Text style={styles.inputValue}>{n2oPercent}<Text style={styles.inputUnit}>%</Text></Text>
        </View>
        <Slider accessibilityLabel="N₂O adjunct (%)" style={styles.slider} minimumValue={0} maximumValue={70} step={5} value={n2oPercent} onValueChange={setN2oPercent} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
      </View>

      <View style={styles.inputSection}>
        <View style={styles.inputRow}>
          <Text style={styles.inputLabel}>Opioid MAC savings</Text>
          <Text style={styles.inputValue}>{opioidMACSavings}<Text style={styles.inputUnit}>%</Text></Text>
        </View>
        <Slider accessibilityLabel="Opioid MAC savings (%)" style={styles.slider} minimumValue={0} maximumValue={50} step={5} value={opioidMACSavings} onValueChange={setOpioidMACSavings} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
        <Text style={styles.sliderHint}>Typical opioid infusion reduces MAC by 10–30%</Text>
      </View>

      <View style={styles.resultsCard}>
        <ResultRow label={`${VOLATILE_AGENTS[selectedAgent].name} Base MAC`} value={macCalcs.baseMac} unit="%" small />
        <View style={styles.divider} />
        <ResultRow label={`Age-Adjusted MAC (${age} yr)`} value={macCalcs.ageMac} unit="%" />
        <View style={styles.divider} />
        <ResultRow label="Final Adjusted MAC" value={macCalcs.finalMac} unit="%" />
        <View style={styles.divider} />
        <ResultRow label="MAC-Awake" value={macCalcs.macAwake} unit="% (≈ emergence)" small />
        <View style={styles.divider} />
        <ResultRow label="MAC-BAR" value={macCalcs.macBar} unit="% (blocks stress response)" small />
        <View style={styles.divider} />
        <ResultRow label="Blood:Gas coefficient" value={String(macCalcs.bloodGas)} unit="(lower = faster)" small />
      </View>

      <View style={styles.formulaCard}>
        <Text style={styles.formulaTitle}>MAC Age Adjustment</Text>
        <Text style={styles.formulaText}>MAC ↓ ~6% per decade after age 40</Text>
        <Text style={styles.formulaText}>N₂O is additive (MAC 104%)</Text>
        <Text style={styles.formulaText}>MAC-awake ≈ 0.3× MAC (Sevo ~0.6%)</Text>
      </View>
      <TextbookViews views={macViews} />
    </View>
  );

  const renderPONV = () => {
    const factors = [
      { label: 'Female sex', value: ponvFemale, set: setPonvFemale },
      { label: 'Non-smoker', value: ponvNonSmoker, set: setPonvNonSmoker },
      { label: 'History of PONV or motion sickness', value: ponvHistory, set: setPonvHistory },
      { label: 'Postop opioids planned', value: ponvOpioids, set: setPonvOpioids },
    ];
    return (
      <View>
        <SectionHeader title="Apfel Score — Risk Factors" />
        {factors.map(f => (
          <Pressable
            key={f.label}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: !!(f.value) }}
            aria-checked={!!(f.value)}
            style={[styles.checkRow, f.value && styles.checkRowActive]}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              f.set(!f.value);
            }}
          >
            <View style={[styles.checkbox, f.value && styles.checkboxActive]}>
              {f.value && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={[styles.checkLabel, f.value && styles.checkLabelActive]}>{f.label}</Text>
          </Pressable>
        ))}

        <View style={[styles.riskBadge, { borderColor: ponvCalcs.levelColor === Colors.textPrimary ? Colors.border : ponvCalcs.levelColor }]}>
          <Text style={[styles.riskScore, { color: ponvCalcs.levelColor }]}>{ponvCalcs.score} / 4</Text>
          <View style={styles.riskLevelRow}>
            {ponvCalcs.level === 'High' && (
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
                <AlertCircle size={18} color={Colors.warning} strokeWidth={2} />
              </View>
            )}
            <Text style={[styles.riskLevel, { color: ponvCalcs.levelColor, marginTop: 0 }]}>{ponvCalcs.level} Risk</Text>
          </View>
          <Text style={styles.riskPercent}>{ponvCalcs.risk}% PONV incidence</Text>
        </View>

        <View style={styles.resultsCard}>
          <Text style={styles.recommendTitle}>Recommendation</Text>
          <Text style={styles.recommendText}>{ponvCalcs.recommendation}</Text>
        </View>

        <View style={styles.formulaCard}>
          <Text style={styles.formulaTitle}>Apfel Score Risks</Text>
          <Text style={styles.formulaText}>0 factors: ~10%</Text>
          <Text style={styles.formulaText}>1 factor:  ~20%</Text>
          <Text style={styles.formulaText}>2 factors: ~40%</Text>
          <Text style={styles.formulaText}>3 factors: ~60%</Text>
          <Text style={styles.formulaText}>4 factors: ~80%</Text>
        </View>
      </View>
    );
  };

  const renderDrip = () => {
    const drug = VASOACTIVE_DRUGS[selectedDrip];
    return (
      <View>
        <SectionHeader title="Select Drug" />
        <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {VASOACTIVE_DRUGS.map((d, idx) => (
            <Pressable
              key={d.name}
              accessibilityRole="button"
              accessibilityState={{ selected: idx === selectedDrip }}
              aria-pressed={idx === selectedDrip}
              style={[styles.chip, idx === selectedDrip && styles.chipActive]}
              onPress={() => {
                setSelectedDrip(idx);
                setDripDose(VASOACTIVE_DRUGS[idx].defaultDose);
              }}
            >
              <Text style={[styles.chipText, idx === selectedDrip && styles.chipTextActive]}>{d.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.inputSection}>
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Weight</Text>
            <Text style={styles.inputValue}>{weight} <Text style={styles.inputUnit}>kg</Text></Text>
          </View>
          <Slider accessibilityLabel="Weight (kg)" style={styles.slider} minimumValue={20} maximumValue={200} step={1} value={weight} onValueChange={setWeight} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
        </View>

        <View style={styles.inputSection}>
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Dose</Text>
            <Text style={styles.inputValue}>{/* S-401: a typed 0.0125 is shown as typed; the slider's own steps have at most 3 decimals. */}{dripDose.toFixed(6).replace(/\.?0+$/, '')} <Text style={styles.inputUnit}>{drug.unit}</Text></Text>
          </View>
          <Slider accessibilityLabel={`Dose (${drug.unit})`}
            style={styles.slider}
            minimumValue={drug.minDose}
            maximumValue={drug.maxDose}
            step={drug.step}
            value={dripDose}
            onValueChange={setDripDose}
            minimumTrackTintColor={Colors.accent}
            maximumTrackTintColor={Colors.border}
            thumbTintColor={Colors.accent}
          />
          <Text style={styles.sliderHint}>Typical range: {drug.range} {drug.unit}</Text>
        </View>

        <View style={styles.resultsCard}>
          <ResultRow label="Infusion Rate" value={dripCalcs.rateMLPerHr} unit="mL/hr" />
          <View style={styles.divider} />
          {dripCalcs.mcgPerMin && (
            <>
              <ResultRow label="Total Dose" value={dripCalcs.mcgPerMin} unit={dripCalcs.totalUnit} small />
              <View style={styles.divider} />
            </>
          )}
          <ResultRow label="Standard Mix" value={dripCalcs.stdMix} small />
          <View style={styles.divider} />
          <ResultRow label="Concentration" value={dripCalcs.concDisplay} small />
        </View>

        <View style={styles.formulaCard}>
          <Text style={styles.formulaTitle}>Rate Formula</Text>
          {dripFormulaV1(drug).map((line) => <Text key={line} style={styles.formulaText}>{line}</Text>)}
        </View>
        <TextbookViews views={dripViews[drug.name] ? [dripViews[drug.name]] : []} />
      </View>
    );
  };

  const renderABX = () => {
    const proc = ANTIBIOTIC_PROCEDURES[selectedProcedure];
    const step = weightStepDose(proc.firstLine, weight);
    return (
      <View>
        <SectionHeader title="Procedure Type" />
        <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {ANTIBIOTIC_PROCEDURES.map((p, idx) => (
            <Pressable key={idx} accessibilityRole="button" accessibilityState={{ selected: idx === selectedProcedure }} aria-pressed={idx === selectedProcedure} style={[styles.chip, idx === selectedProcedure && styles.chipActive]} onPress={() => setSelectedProcedure(idx)}>
              <Text style={[styles.chipText, idx === selectedProcedure && styles.chipTextActive]}>{p.label}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <View style={styles.inputSection}>
          <View style={styles.inputRow}>
            <Text style={styles.inputLabel}>Weight</Text>
            <Text style={styles.inputValue}>{weight} <Text style={styles.inputUnit}>kg</Text></Text>
          </View>
          <Slider accessibilityLabel="Weight (kg)" style={styles.slider} minimumValue={20} maximumValue={200} step={1} value={weight} onValueChange={setWeight} minimumTrackTintColor={Colors.accent} maximumTrackTintColor={Colors.border} thumbTintColor={Colors.accent} />
        </View>

        <View style={[styles.genderRow, large && styles.stacked]}>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: !hasPCNAllergy }} aria-pressed={!hasPCNAllergy} style={[styles.genderBtn, !large && styles.half, !hasPCNAllergy && styles.genderBtnActive]} onPress={() => setHasPCNAllergy(false)}>
            <Text style={[styles.genderText, !hasPCNAllergy && styles.genderTextActive]}>No PCN Allergy</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: hasPCNAllergy }} aria-pressed={hasPCNAllergy} style={[styles.genderBtn, !large && styles.half, hasPCNAllergy && styles.genderBtnActive]} onPress={() => setHasPCNAllergy(true)}>
            <Text style={[styles.genderText, hasPCNAllergy && styles.genderTextActive]}>PCN Allergy</Text>
          </Pressable>
        </View>

        <View style={styles.resultsCard}>
          <View style={styles.abxRow}>
            <Text style={styles.abxLabel}>Agent</Text>
            <Text style={styles.abxValue}>{hasPCNAllergy ? proc.altPCN.split(' ')[0] : proc.firstLine}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.abxRow}>
            <Text style={styles.abxLabel}>Dose</Text>
            <Text style={styles.abxValue}>{hasPCNAllergy ? proc.altPCN : `${proc.dose}${step ? ` → use ${step} dose` : ''}`}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.abxRow}>
            <Text style={styles.abxLabel}>Timing</Text>
            <Text style={styles.abxValue}>{proc.timing}</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.abxRow}>
            <Text style={styles.abxLabel}>Re-dosing</Text>
            <Text style={[styles.abxValue, { ...textRoles.secondary, color: Colors.textSecondary }]}>{proc.redosing}</Text>
          </View>
        </View>

        {weight >= 120 && (
          <View style={[styles.formulaCard, { borderColor: Colors.warning }]}>
            <View style={styles.alertTitleRow}>
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
                <AlertCircle size={16} color={Colors.warning} strokeWidth={2} />
              </View>
              <Text style={[styles.formulaTitle, { color: Colors.warning, marginBottom: 0, flexShrink: 1 }]}>Weight-based alert: ≥120 kg</Text>
            </View>
            <Text style={styles.formulaText}>Use 3g cefazolin for patients ≥120 kg</Text>
            <Text style={styles.formulaText}>Vancomycin: 15–20 mg/kg (max 3g/dose)</Text>
          </View>
        )}

        <View style={styles.formulaCard}>
          <Text style={styles.formulaTitle}>Key Principles (ASHP/SHEA/IDSA)</Text>
          <Text style={styles.formulaText}>• Administer within 60 min before incision</Text>
          <Text style={styles.formulaText}>• Vancomycin/fluoro: start 60–120 min pre-incision</Text>
          <Text style={styles.formulaText}>• Re-dose cefazolin every 4h or with {'>'}1.5L blood loss</Text>
          <Text style={styles.formulaText}>• Discontinue within 24h of surgery end</Text>
        </View>
      </View>
    );
  };

  const TAB_ROW_1: { key: CalcTab; label: string; icon: React.ReactNode }[] = [
    { key: 'weight', label: 'Weight', icon: <Scale size={14} color={activeTab === 'weight' ? Colors.textInverse : Colors.textSecondary} /> },
    { key: 'fluids', label: 'Fluids', icon: <Droplets size={14} color={activeTab === 'fluids' ? Colors.textInverse : Colors.textSecondary} /> },
    { key: 'blood', label: 'Blood', icon: <Heart size={14} color={activeTab === 'blood' ? Colors.textInverse : Colors.textSecondary} /> },
    { key: 'local', label: 'Local', icon: <Syringe size={14} color={activeTab === 'local' ? Colors.textInverse : Colors.textSecondary} /> },
  ];

  const TAB_ROW_2: { key: CalcTab; label: string; icon: React.ReactNode }[] = [
    { key: 'mac', label: 'MAC', icon: <Wind size={14} color={activeTab === 'mac' ? Colors.textInverse : Colors.textSecondary} /> },
    { key: 'ponv', label: 'PONV', icon: <Activity size={14} color={activeTab === 'ponv' ? Colors.textInverse : Colors.textSecondary} /> },
    { key: 'drip', label: 'Drip', icon: <FlaskConical size={14} color={activeTab === 'drip' ? Colors.textInverse : Colors.textSecondary} /> },
    { key: 'abx', label: 'Antibiotic', icon: <Pill size={14} color={activeTab === 'abx' ? Colors.textInverse : Colors.textSecondary} /> },
  ];

  return (
    <V1Scroll style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} {...titleScroll}>
      <V1Title title="Clinical calculators" />
      {/* S-128: one wrapping row. Eight equal chips sit 4 x 2 at the default text size; at larger text a chip is as
          wide as its label and the row wraps, instead of the label splitting or running over its neighbour. */}
      <View style={styles.tabRow}>
        {[...TAB_ROW_1, ...TAB_ROW_2].map(t => (
          <TabButton key={t.key} label={t.label} active={activeTab === t.key} onPress={() => setActiveTab(t.key)} icon={t.icon} textScale={fontScale} />
        ))}
      </View>

      {activeTab === 'weight' && renderWeightCalc()}
      {activeTab === 'fluids' && renderFluidsCalc()}
      {activeTab === 'blood' && renderBloodCalc()}
      {activeTab === 'local' && renderLocalCalc()}
      {activeTab === 'mac' && renderMACCalc()}
      {activeTab === 'ponv' && renderPONV()}
      {activeTab === 'drip' && renderDrip()}
      {activeTab === 'abx' && renderABX()}

      <View style={styles.bottomSpacer} />
    </V1Scroll>
  );
}

/** Tap targets sized by useLegacyStyles: 48 pt, or 64 pt in glove mode (B-11, B-28). */
const CONTROLS = ['tabBtn', 'genderBtn', 'chip', 'checkRow'] as const;

const makeStyles = (Colors: LegacyColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 },
  tabRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, rowGap: 2, marginBottom: 8 },
  // S-128: an equal 22% basis that grows gives four equal chips a row (4 x 22% + 3 gaps fits from 320 pt up). It
  // never shrinks. minWidth 'auto' is the label's own width on the web (the browser's flex minimum), so there a chip
  // widens with its label and the row wraps; native has no such minimum and uses tabBtnGrown and tabBtnLarge. No
  // horizontal padding: Antibiotic has about 2 pt to spare at 375 pt.
  tabBtn: {
    flexGrow: 1,
    flexShrink: 0,
    // S-247: on the phone the 22% is a minimum, not a basis: React Native keeps the first percent basis it works out, so
    // folding an iPhone Duo with this page open left the chips as wide as the open page's, one a row.
    flexBasis: Platform.OS === 'web' ? '22%' : 'auto',
    width: Platform.OS === 'web' ? 'auto' : 0,
    minWidth: Platform.OS === 'web' ? 'auto' : '22%',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  // Native, text larger than the default: the chip takes its label's width, at least a quarter-row cell.
  tabBtnGrown: { flexBasis: 'auto', width: 'auto', minWidth: '22%' },
  // Native, accessibility text sizes (the threshold Row and Segmented use): two chips a row.
  tabBtnLarge: { minWidth: '48%' },
  tabBtnActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  // Y-02b, S-009: the label role (12 pt) fits four tabs across on an iPhone SE with a 2 pt icon gap (measured).
  tabBtnText: { ...textRoles.label, color: Colors.textSecondary },
  // S-128: the label may shrink only where the chip is as wide as its label (the web, and native above the default
  // text size). In the fixed quarter-row chip on native at the default size it keeps its own width, as before: a
  // label that Yoga shrinks is broken inside the word.
  tabBtnTextShrink: { flexShrink: 1 },
  tabBtnTextActive: { color: Colors.textInverse },
  inputSection: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  // S-448: a value too wide to stand beside its label goes under it.
  inputRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8 },
  inputLabel: { ...textRoles.cardTitle, color: Colors.textPrimary },
  inputValue: { ...textRoles.numeralLarge, color: Colors.textPrimary },
  inputUnit: { ...textRoles.label, color: Colors.textSecondary },
  slider: { width: '100%', height: 36 },
  sliderHint: { ...textRoles.secondary, color: Colors.textTertiary, marginTop: 2 },
  genderRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  genderBtn: {
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: Colors.card,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  // S-457: at a large text size each choice has its own line, so no word breaks inside. A column, not a wrapping row of
  // full-width buttons: the phone sizes those for the narrow width first and draws the next block over them.
  half: rowFill,
  stacked: { flexDirection: 'column', flexWrap: 'nowrap' },
  genderBtnActive: { backgroundColor: Colors.accentMuted, borderColor: Colors.accent },
  genderText: { ...textRoles.cardTitle, color: Colors.textSecondary },
  genderTextActive: { color: Colors.accent },
  resultsCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  resultRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  resultLabel: { ...textRoles.label, color: Colors.textSecondary, flex: 1 },
  resultRowLarge: { flexWrap: 'wrap', columnGap: 8 },
  resultLabelLarge: { minWidth: '60%' },
  shrinks: { flexShrink: 1 },
  resultRight: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  resultValue: { ...textRoles.numeralLarge, color: Colors.textPrimary },
  resultUnit: { ...textRoles.label, color: Colors.textTertiary, maxWidth: 120 },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 4 },
  formulaCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 4,
    marginBottom: 8,
  },
  formulaTitle: { ...textRoles.label, color: Colors.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  formulaText: { ...textRoles.secondary, color: Colors.textTertiary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', marginBottom: 4 },
  subSectionTitle: { ...textRoles.label, color: Colors.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionHeader: { ...textRoles.label, color: Colors.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  chipScroll: { marginBottom: 12 },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: Colors.accentMuted, borderColor: Colors.accent },
  chipText: { ...textRoles.label, color: Colors.textSecondary },
  chipTextActive: { color: Colors.accent },
  concentrationCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 8,
  },
  // S-457: a volume too wide to stand beside its concentration goes under it; it ran off the screen.
  concRow: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 8, justifyContent: 'space-between', paddingVertical: 4 },
  concLabel: { ...textRoles.secondary, color: Colors.textSecondary },
  concValue: { ...textRoles.cardTitle, fontVariant: ['tabular-nums'], color: Colors.textPrimary },
  // PONV
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  checkRowActive: { borderColor: Colors.accent, backgroundColor: Colors.accentMuted },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: { borderColor: Colors.accent, backgroundColor: Colors.accent },
  checkmark: { ...textRoles.label, color: Colors.textInverse },
  checkLabel: { ...textRoles.body, color: Colors.textSecondary, flex: 1 },
  checkLabelActive: { color: Colors.textPrimary },
  riskBadge: {
    borderRadius: 12,
    borderWidth: 2,
    padding: 20,
    alignItems: 'center',
    marginVertical: 16,
    backgroundColor: Colors.card,
  },
  riskScore: { ...textRoles.screenTitle, fontVariant: ['tabular-nums'] },
  riskLevel: { ...textRoles.cardTitle, marginTop: 4 },
  riskLevelRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  alertTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  riskPercent: { ...textRoles.secondary, color: Colors.textTertiary, marginTop: 4 },
  recommendTitle: { ...textRoles.label, color: Colors.textSecondary, marginBottom: 8, textTransform: 'uppercase' },
  recommendText: { ...textRoles.body, color: Colors.textPrimary },
  // Antibiotic
  abxRow: { paddingVertical: 8 },
  abxLabel: { ...textRoles.label, color: Colors.textTertiary, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 2 },
  abxValue: { ...textRoles.cardTitle, fontVariant: ['tabular-nums'], color: Colors.textPrimary },
  bottomSpacer: { height: 20 },
});
