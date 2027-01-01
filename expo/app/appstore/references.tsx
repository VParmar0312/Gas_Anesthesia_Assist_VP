import React, { useState, useMemo } from 'react';
import { View, TextInput, StyleSheet, Platform } from 'react-native';
import { ScrollView } from '@/components/ui/ScrollView';
import { Pressable } from '../../features/Pressable';
import { textRoles } from '@/constants/theme';
import { V1Title, V1Text as Text } from '@/features/V1Frame';
import { V1Page } from '@/features/V1Scroll';
import { Search, ChevronDown, ChevronRight, ChevronUp, Clock, Pill, AlertCircle, AlertTriangle, Zap, Info, Activity } from '../../components/ui/icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useLegacyStyles, LegacyColors } from '@/components/ui/legacyPalette';
// Phase V: v1 monographs with checked corrections applied (content/drugChecks.ts).
import { checkedDrugs as allDrugs, drugCheckFor } from '@/content/drugChecks';
import { doseCiteLine } from '@/content/citeLabel';
import { anticoagulantTable as anticoagulants, asra5Citation } from '@/content/anticoagulants';
import { Drug } from '@/content/appstore/types';
import { drugPageFor, searchReferenceAnticoagulants, searchReferenceDrugs } from '@/services/referenceSearch';

type RefTab = 'drugs' | 'anticoag' | 'labs';

// U2.3c (S-133, D-60): a drug category is not a meaning, so every category is slate (secondary text on a raised fill)
// and told apart by its name, as in Gas 2.0 (constants/theme.ts categoryTone). v1 coded categories by colour, which
// put purple (Suggested only), red (crisis only) and amber (caution only) on ordinary drug groups. Words unchanged.
function getCategoryColor(_category: string, Colors: LegacyColors): string {
  return Colors.textSecondary;
}

function getCategoryMutedColor(_category: string, Colors: LegacyColors): string {
  return Colors.cardElevated;
}

function DrugCard({ drug, expanded, onToggle }: { drug: Drug; expanded: boolean; onToggle: () => void }) {
  const { Colors, styles } = useLegacyStyles(makeStyles, CONTROLS);
  const catColor = getCategoryColor(drug.category, Colors);
  const catMuted = getCategoryMutedColor(drug.category, Colors);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      aria-expanded={expanded}
      style={[styles.drugCard, { borderLeftColor: Colors.border }]}
      onPress={() => {
        if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onToggle();
      }}
    >
      <View style={styles.drugHeader}>
        <View style={styles.drugInfo}>
          <Text style={styles.drugName}>{drug.name}</Text>
          <View style={[styles.drugCatBadge, { backgroundColor: catMuted }]}>
            <Text style={[styles.drugCatText, { color: catColor }]}>{drug.category}</Text>
          </View>
        </View>
        {expanded ? <ChevronUp size={18} color={Colors.textTertiary} /> : <ChevronDown size={18} color={Colors.textTertiary} />}
      </View>

      <View style={styles.drugDoseRow}>
        <Pill size={13} color={catColor} />
        <Text style={[styles.drugDose, { color: Colors.textPrimary }]}>{drug.dose}</Text>
      </View>
      {drug.maxDose && <Text style={styles.drugMax}>{`Maximum: ${drug.maxDose}`}</Text>}
      {/* D-86: the dose's source in a few words, under the dose, collapsed or expanded. */}
      {doseCiteLine(drugCheckFor(drug.name)) && (
        <Text style={styles.drugCite}>{doseCiteLine(drugCheckFor(drug.name))}</Text>
      )}

      {expanded && (
        <View style={styles.drugExpanded}>
          {drug.mechanism && (
            <View style={styles.drugDetailRow}>
              <Zap size={13} color={Colors.textSecondary} />
              <Text style={styles.drugDetailLabel}>Mechanism:</Text>
              <Text style={[styles.drugDetailValue, { flex: 1 }]}>{drug.mechanism}</Text>
            </View>
          )}

          <View style={styles.drugDetailRow}>
            <Clock size={13} color={Colors.textSecondary} />
            <Text style={styles.drugDetailLabel}>Onset:</Text>
            <Text style={styles.drugDetailValue}>{drug.onset}</Text>
          </View>

          <View style={styles.drugDetailRow}>
            <Clock size={13} color={Colors.textSecondary} />
            <Text style={styles.drugDetailLabel}>Duration:</Text>
            <Text style={styles.drugDetailValue}>{drug.duration}</Text>
          </View>

          {drug.pediatricDose && (
            <View style={styles.drugDetailRow}>
              <Info size={13} color={Colors.textSecondary} />
              <Text style={styles.drugDetailLabel}>Peds dose:</Text>
              <Text style={[styles.drugDetailValue, { flex: 1 }]}>{drug.pediatricDose}</Text>
            </View>
          )}

          {drug.contraindications && (
            // U2.3c (S-133, D-60): Contraindications is the drug's caution (amber with the caution icon), as on the Gas
            // 2.0 drug page; Key Interactions is slate. Red is crisis or destructive only.
            <View style={[styles.contraCard, { borderColor: Colors.warning }]}>
              <View style={styles.contraHeader}>
                <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
                  <AlertCircle size={12} color={Colors.warning} />
                </View>
                <Text style={styles.contraTitle}>Contraindications</Text>
              </View>
              <Text style={styles.contraText}>{drug.contraindications}</Text>
            </View>
          )}

          {drug.interactions && (
            <View style={[styles.contraCard, { borderColor: Colors.border }]}>
              <View style={styles.contraHeader}>
                <AlertTriangle size={12} color={Colors.textSecondary} />
                <Text style={[styles.contraTitle, { color: Colors.textSecondary }]}>Key Interactions</Text>
              </View>
              <Text style={styles.contraText}>{drug.interactions}</Text>
            </View>
          )}

          <View style={styles.notesContainer}>
            <Text style={styles.drugNotes}>{drug.notes}</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

// Group drugs by category for section headers
function groupByCategory(drugs: Drug[]): { category: string; drugs: Drug[] }[] {
  const map = new Map<string, Drug[]>();
  for (const drug of drugs) {
    if (!map.has(drug.category)) map.set(drug.category, []);
    map.get(drug.category)!.push(drug);
  }
  return Array.from(map.entries()).map(([category, drugs]) => ({ category, drugs }));
}

// ─── ABG / Labs reference data ───────────────────────────────────────────────

const abgSteps = (Colors: LegacyColors) => [
  {
    step: '1. pH',
    normal: '7.35–7.45',
    interpretation: [
      { condition: '< 7.35', result: 'Acidosis' },
      { condition: '> 7.45', result: 'Alkalosis' },
    ],
  },
  {
    step: '2. PaCO₂ (respiratory)',
    normal: '35–45 mmHg',
    interpretation: [
      { condition: '> 45 + acidosis', result: 'Respiratory Acidosis (hypoventilation)' },
      { condition: '< 35 + alkalosis', result: 'Respiratory Alkalosis (hyperventilation)' },
    ],
  },
  {
    step: '3. HCO₃⁻ (metabolic)',
    normal: '22–26 mEq/L',
    interpretation: [
      { condition: '< 22 + acidosis', result: 'Metabolic Acidosis' },
      { condition: '> 26 + alkalosis', result: 'Metabolic Alkalosis' },
    ],
  },
  {
    step: '4. Compensation',
    normal: 'Expected compensation',
    interpretation: [
      { condition: 'Met acidosis → resp', result: 'PaCO₂ = 1.5×HCO₃ + 8 ± 2 (Winter\'s)' },
      { condition: 'Met alkalosis → resp', result: 'PaCO₂ = 0.7×HCO₃ + 21 ± 2' },
      { condition: 'Resp acidosis (acute)', result: 'HCO₃ rises 1 per 10 mmHg ↑PaCO₂' },
      { condition: 'Resp acidosis (chronic)', result: 'HCO₃ rises 3.5 per 10 mmHg ↑PaCO₂' },
    ],
  },
];

// U2.3c (S-133, D-60): the lab groups are sibling sections, so they are slate and told apart by their titles; v1
// coloured them red, amber, blue and orange with no meaning. The critical values below keep a caution: amber with the
// caution icon. Values and words unchanged (D-12).
const labSections = (Colors: LegacyColors) => [
  {
    title: 'Electrolytes — Critical Values',
    items: [
      { label: 'Sodium (Na⁺)', normal: '136–145 mEq/L', critical: '<120 or >160', notes: 'Hyponatremia: seizure risk <120. SIADH vs DI vs dehydration.' },
      { label: 'Potassium (K⁺)', normal: '3.5–5.0 mEq/L', critical: '<2.5 or >6.5', notes: 'Hyperkalemia → peaked T waves, wide QRS, VF. Succinylcholine raises K+ ~0.5 mEq/L.' },
      { label: 'Calcium ionized (iCa²⁺)', normal: '1.1–1.35 mmol/L', critical: '<0.8 or >1.6', notes: 'Hypocalcemia: tetany, QTc prolongation, depressed inotropy. Per 4 units blood transfused.' },
      { label: 'Magnesium (Mg²⁺)', normal: '1.7–2.2 mg/dL', critical: '<1.0 or >4.9', notes: 'Hypomagnesemia causes refractory hypokalemia. >4.9: loss of DTRs → respiratory arrest.' },
      { label: 'Phosphate (PO₄)', normal: '2.5–4.5 mg/dL', critical: '<1.0', notes: 'Severe hypophosphatemia: respiratory muscle weakness, hemolysis, encephalopathy.' },
    ],
  },
  {
    title: 'Hematology',
    items: [
      { label: 'Hemoglobin (Hgb)', normal: 'Male: 13.5–17.5 g/dL | Female: 12–16 g/dL', critical: '<7 g/dL (transfusion threshold)', notes: 'Transfuse if Hgb <7 (most patients) or <8 (cardiac/poor reserve). Consider symptoms and EBL.' },
      { label: 'Hematocrit (Hct)', normal: 'Male: 41–53% | Female: 36–46%', critical: '<21%', notes: 'Hgb ≈ Hct/3. Minimum acceptable Hct typically 20–25% depending on patient factors.' },
      { label: 'Platelets', normal: '150,000–400,000 /μL', critical: '<50,000 (bleeding risk), <100,000 (neuraxial)', notes: 'Neuraxial anesthesia: >100k recommended. Active bleeding: >50k minimum. Platelet transfusion if <50k + bleeding.' },
      { label: 'WBC', normal: '4,500–11,000 /μL', critical: '<1,000 (neutropenia)', notes: 'Leukocytosis >15k suggests systemic infection. Neutropenia <1k: high infection risk.' },
    ],
  },
  {
    title: 'Coagulation',
    items: [
      { label: 'INR (PT ratio)', normal: '0.8–1.2', critical: '>3.0 (spontaneous bleeding)', notes: 'Neuraxial: INR <1.5 (ASRA). Warfarin reversal: Vitamin K + 4F-PCC or FFP.' },
      { label: 'aPTT', normal: '25–35 sec', critical: '>70 sec', notes: 'Heparin monitoring. Therapeutic aPTT: 60–100 sec. Normal aPTT required before neuraxial.' },
      { label: 'Fibrinogen', normal: '200–400 mg/dL', critical: '<100 mg/dL (critical)', notes: 'MTP goal: fibrinogen >150 mg/dL. Treat with cryoprecipitate (each unit raises ~10 mg/dL). DIC: fibrinogen drops.' },
      { label: 'Anti-Xa level (LMWH)', normal: 'Therapeutic: 0.6–1.0 IU/mL (BID)', critical: '>1.5 IU/mL', notes: 'Useful in obesity, renal failure, pregnancy. Prophylactic target: 0.2–0.5 IU/mL.' },
    ],
  },
  {
    title: 'Renal Function',
    items: [
      { label: 'Creatinine (Cr)', normal: 'Male: 0.7–1.3 mg/dL | Female: 0.5–1.1 mg/dL', critical: 'AKI if rise ≥0.3 mg/dL in 48h', notes: 'eGFR <30: avoid NSAIDs, nephrotoxins, LMWH accumulation risk, renally-cleared NMBAs.' },
      { label: 'BUN', normal: '7–25 mg/dL', critical: '>100 mg/dL (uremia)', notes: 'BUN:Cr ratio >20: pre-renal. BUN:Cr <10: intrinsic renal or low protein intake.' },
      { label: 'eGFR', normal: '>60 mL/min/1.73m²', critical: '<15 mL/min (dialysis threshold)', notes: 'Adjust drug dosing for CrCl. Dabigatran: avoid if CrCl <30. Sugammadex complex: renally cleared.' },
      { label: 'Urine output', normal: '0.5–1 mL/kg/hr', critical: '<0.5 mL/kg/hr for >6h = AKI criterion', notes: 'Goal >1 mL/kg/hr intraoperatively for high-risk cases. Foley mandatory for >2h procedures.' },
    ],
  },
  {
    title: 'Liver Function',
    items: [
      { label: 'ALT / AST', normal: '<40 U/L', critical: '>10× normal = acute hepatitis', notes: 'Elevated in hepatotoxicity (halothane — historical, propofol rare, acetaminophen OD). Affects drug metabolism.' },
      { label: 'Total Bilirubin', normal: '<1.2 mg/dL', critical: '>10 mg/dL (severe)', notes: 'Conjugated (direct) = biliary obstruction. Unconjugated = hemolysis or liver failure.' },
      { label: 'Albumin', normal: '3.5–5.0 g/dL', critical: '<2.5 g/dL (severe hypoalbuminemia)', notes: 'Low albumin: increased free fraction of protein-bound drugs (propofol, bupivacaine, fentanyl). Reduce doses.' },
      { label: 'Cholinesterase (pseudocholinesterase)', normal: '2000–4000 U/L', critical: 'Low = prolonged succinylcholine effect', notes: 'Dibucaine number: normal >70%, heterozygous 40–60%, homozygous <30%. Prolonged sux block if homozygous.' },
    ],
  },
  {
    title: 'Cardiac Biomarkers',
    items: [
      { label: 'Troponin I/T (hs)', normal: 'hs-TnI: <26 ng/L (male), <16 ng/L (female)', critical: 'Any rise = myocardial injury', notes: 'Periop MI: MINS (Myocardial Injury after Noncardiac Surgery). Rises 3–6h, peaks 12–24h. Doubles in acute MI.' },
      { label: 'BNP / NT-proBNP', normal: 'BNP <100 pg/mL | NT-proBNP <125 pg/mL (<75yr)', critical: 'BNP >400 = HF likely', notes: 'Elevated preop: high periop cardiac risk. Rises with volume overload. Renal failure raises NT-proBNP independently.' },
      { label: 'CK-MB', normal: '<5% of total CK', critical: '>5% fraction = myocardial source', notes: 'Less specific than troponin. Useful for myocardial infarction timing in troponin-already-elevated patients.' },
    ],
  },
];

function LabsContent() {
  const { Colors, styles } = useLegacyStyles(makeStyles, CONTROLS);
  const ABG_STEPS = useMemo(() => abgSteps(Colors), [Colors]);
  const LAB_SECTIONS = useMemo(() => labSections(Colors), [Colors]);
  const [expandedABG, setExpandedABG] = useState(true);
  const [expandedSection, setExpandedSection] = useState<number | null>(null);

  return (
    <View>
      {/* ABG Interpretation */}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: expandedABG }}
        aria-expanded={expandedABG}
        style={styles.labSectionHeader}
        onPress={() => setExpandedABG(v => !v)}
      >
        <Activity size={16} color={Colors.textSecondary} />
        <Text style={styles.labSectionTitle}>ABG Interpretation — Step-by-Step</Text>
        {expandedABG ? <ChevronUp size={16} color={Colors.textTertiary} /> : <ChevronDown size={16} color={Colors.textTertiary} />}
      </Pressable>

      {expandedABG && (
        <View style={styles.abgCard}>
          {ABG_STEPS.map((step, idx) => (
            <View key={idx} style={[styles.abgStep, idx < ABG_STEPS.length - 1 && styles.abgStepBorder]}>
              <View style={styles.abgStepHeader}>
                <View style={styles.abgStepNum}>
                  <Text style={styles.abgStepNumText}>{idx + 1}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.abgStepTitle}>{step.step}</Text>
                  <Text style={styles.abgNormal}>Normal: {step.normal}</Text>
                </View>
              </View>
              {step.interpretation.map((interp, iIdx) => (
                <View key={iIdx} style={styles.abgInterpRow}>
                  <Text style={styles.abgCondition}>{interp.condition}</Text>
                  <Text style={styles.abgResult}>→ {interp.result}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      )}

      {/* Lab Value Sections */}
      {LAB_SECTIONS.map((section, sIdx) => (
        <View key={sIdx}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: expandedSection === sIdx }}
            aria-expanded={expandedSection === sIdx}
            style={styles.labSectionHeader}
            onPress={() => setExpandedSection(prev => prev === sIdx ? null : sIdx)}
          >
            <Text style={styles.labSectionTitle}>{section.title}</Text>
            {expandedSection === sIdx
              ? <ChevronUp size={16} color={Colors.textTertiary} />
              : <ChevronDown size={16} color={Colors.textTertiary} />}
          </Pressable>

          {expandedSection === sIdx && (
            <View style={styles.labItemsCard}>
              {section.items.map((item, iIdx) => (
                <View key={iIdx} style={[styles.labItem, iIdx < section.items.length - 1 && styles.labItemBorder]}>
                  <Text style={styles.labItemName}>{item.label}</Text>
                  <View style={styles.labItemRow}>
                    <Text style={styles.labNormalLabel}>Normal</Text>
                    <Text style={[styles.labNormalValue, { color: Colors.success }]}>{item.normal}</Text>
                  </View>
                  <View style={styles.labItemRow}>
                    <Text style={styles.labNormalLabel}>Critical</Text>
                    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
                      <AlertCircle size={13} color={Colors.warning} />
                    </View>
                    <Text style={[styles.labNormalValue, { color: Colors.warning }]}>{item.critical}</Text>
                  </View>
                  <Text style={styles.labItemNotes}>{item.notes}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

export default function ReferencesScreen() {
  const { Colors, styles } = useLegacyStyles(makeStyles, CONTROLS);
  const [activeTab, setActiveTab] = useState<RefTab>('drugs');
  const [search, setSearch] = useState<string>('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // S-407: brand names and a one-letter slip too (services/referenceSearch.ts).
  const filteredDrugs = useMemo(() => searchReferenceDrugs(allDrugs, search), [search]);
  const filteredAnticoag = useMemo(() => searchReferenceAnticoagulants(anticoagulants, search), [search]);

  // S-679: a drug with a page in the Library and no card here.
  const page = drugPageFor(search);
  const found = filteredDrugs.length + (page ? 1 : 0);

  const groupedDrugs = useMemo(() => {
    if (search.trim()) return null; // flat list when searching
    return groupByCategory(filteredDrugs);
  }, [filteredDrugs, search]);

  return (
    <V1Page>
    <View style={styles.container}>
      {/* S-009: the search stays fixed at the top, so the title sits above it (04 §3). */}
      <View style={styles.titleWrap}>
        <V1Title title="Drug reference" />
      </View>
      <View style={styles.searchContainer}>
        <Search size={18} color={Colors.textTertiary} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          autoCorrect={false}
          spellCheck={false}
          placeholder="Search drugs, category, mechanism..."
          placeholderTextColor={Colors.textTertiary}
        />
        {search.length > 0 && (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear search" onPress={() => setSearch('')}>
            <Text style={styles.clearBtn}>✕</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.tabRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: activeTab === 'drugs' }}
          aria-pressed={activeTab === 'drugs'}
          style={[styles.tabBtn, activeTab === 'drugs' && styles.tabBtnActive]}
          onPress={() => setActiveTab('drugs')}
        >
          <Pill size={14} color={activeTab === 'drugs' ? Colors.textInverse : Colors.textSecondary} />
          <Text style={[styles.tabBtnText, activeTab === 'drugs' && styles.tabBtnTextActive]}>Drugs</Text>
          <View style={[styles.countBadge, activeTab === 'drugs' && styles.countBadgeActive]}>
            <Text style={[styles.countBadgeText, activeTab === 'drugs' && styles.countBadgeTextActive]}>{allDrugs.length}</Text>
          </View>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: activeTab === 'anticoag' }}
          aria-pressed={activeTab === 'anticoag'}
          style={[styles.tabBtn, activeTab === 'anticoag' && styles.tabBtnActive]}
          onPress={() => setActiveTab('anticoag')}
        >
          <Clock size={14} color={activeTab === 'anticoag' ? Colors.textInverse : Colors.textSecondary} />
          <Text style={[styles.tabBtnText, activeTab === 'anticoag' && styles.tabBtnTextActive]}>Anticoag</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: activeTab === 'labs' }}
          aria-pressed={activeTab === 'labs'}
          style={[styles.tabBtn, activeTab === 'labs' && styles.tabBtnActive]}
          onPress={() => setActiveTab('labs')}
        >
          <Activity size={14} color={activeTab === 'labs' ? Colors.textInverse : Colors.textSecondary} />
          <Text style={[styles.tabBtnText, activeTab === 'labs' && styles.tabBtnTextActive]}>Labs / ABG</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {activeTab === 'drugs' && (
          <>
            {search.trim() ? (
              <>
                <Text style={styles.resultCount}>{found} result{found !== 1 ? 's' : ''}</Text>
                {page && (
                  <Pressable
                    accessibilityRole="button"
                    testID="drug-page"
                    style={[styles.drugCard, { borderLeftColor: Colors.border }]}
                    onPress={() => router.push(`/library/drug-${page.id}`)}
                  >
                    <View style={styles.drugHeader}>
                      <Text style={styles.drugName}>{page.name}</Text>
                      <ChevronRight size={18} color={Colors.textTertiary} />
                    </View>
                    <Text style={styles.drugNotes}>{`${page.aliases[0]}. Doses and cautions are on its own page.`}</Text>
                  </Pressable>
                )}
                {/* S-430: a drug found here must not hide the hold times in the other tab ("heparin" finds protamine). */}
                {filteredDrugs.length > 0 && filteredAnticoag.length > 0 && (
                  <Text style={styles.drugNotes}>{`The Anticoag tab has ${filteredAnticoag.length} for this search.`}</Text>
                )}
                {found === 0 && (
                  <Text style={styles.drugNotes}>
                    {filteredAnticoag.length > 0
                      ? `No drug matches. The Anticoag tab has ${filteredAnticoag.length}.`
                      : 'No drug matches. Try a generic name.'}
                  </Text>
                )}
                {filteredDrugs.map(drug => (
                  <DrugCard
                    key={drug.id}
                    drug={drug}
                    expanded={expandedId === drug.id}
                    onToggle={() => setExpandedId(prev => prev === drug.id ? null : drug.id)}
                  />
                ))}
              </>
            ) : (
              groupedDrugs?.map(group => (
                <View key={group.category}>
                  <View style={styles.categoryHeader}>
                    <View style={[styles.categoryDot, { backgroundColor: getCategoryColor(group.category, Colors) }]} />
                    <Text style={[styles.categoryTitle, { color: getCategoryColor(group.category, Colors) }]}>
                      {group.category}
                    </Text>
                    <Text style={styles.categoryCount}>{group.drugs.length} agents</Text>
                  </View>
                  {group.drugs.map(drug => (
                    <DrugCard
                      key={drug.id}
                      drug={drug}
                      expanded={expandedId === drug.id}
                      onToggle={() => setExpandedId(prev => prev === drug.id ? null : drug.id)}
                    />
                  ))}
                </View>
              ))
            )}
          </>
        )}

        {activeTab === 'labs' && <LabsContent />}

        {activeTab === 'anticoag' && (
          <>
            <Text style={styles.resultCount}>{filteredAnticoag.length} agents</Text>
            <Text style={styles.resultCount}>{`Source: ${asra5Citation}`}</Text>
            {filteredAnticoag.map((agent, idx) => (
              <View key={idx} style={styles.anticoagCard}>
                <Text style={styles.anticoagName}>{agent.name}</Text>
                <View style={styles.anticoagGrid}>
                  {/* U2.3c (S-133, D-60): hold and restart times are values, not a crisis or a success: plain text. */}
                  <View style={[styles.anticoagCell, { borderColor: Colors.border }]}>
                    <Text style={styles.anticoagLabel}>Hold Before</Text>
                    <Text style={[styles.anticoagValue, { color: Colors.textPrimary }]}>{agent.holdTime}</Text>
                  </View>
                  <View style={[styles.anticoagCell, { borderColor: Colors.border }]}>
                    <Text style={styles.anticoagLabel}>Restart After</Text>
                    <Text style={[styles.anticoagValue, { color: Colors.textPrimary }]}>{agent.restartTime}</Text>
                  </View>
                </View>
                <Text style={styles.anticoagNotes}>{agent.notes}</Text>
                <View style={styles.labRow}>
                  <Clock size={12} color={Colors.textSecondary} />
                  <Text style={styles.labLabel}>Lab Check:</Text>
                  <Text style={styles.labValue}>{agent.labCheck}</Text>
                </View>
              </View>
            ))}
            <View style={styles.asraNote}>
              <Text style={styles.asraNoteTitle}>ASRA Guidelines, Fifth Edition</Text>
              <Text style={styles.asraNoteText}>Hold times are minimum intervals before neuraxial anesthesia. Clinical judgment required based on procedure, coagulation status, and individual risk factors. When in doubt, obtain specialist consultation.</Text>
            </View>
          </>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
    </V1Page>
  );
}

/** Tap targets sized by useLegacyStyles: 48 pt, or 64 pt in glove mode (B-11, B-28). */
const CONTROLS = ['tabBtn', 'clearBtn', 'labSectionHeader'] as const;

const makeStyles = (Colors: LegacyColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderRadius: 12,
    marginHorizontal: 20,
    marginTop: 12,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  searchInput: { ...textRoles.body, flex: 1, paddingVertical: 16, color: Colors.textPrimary },
  clearBtn: { ...textRoles.body, color: Colors.textTertiary, paddingHorizontal: 4 },
  tabRow: { flexDirection: 'row', gap: 8, paddingHorizontal: 20, marginVertical: 12 },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    // S-368: on the narrowest phones the count goes under the name; on one line it squeezed the icon to a speck.
    flexWrap: 'wrap',
    alignContent: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 8,
    rowGap: 2,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tabBtnActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  tabBtnText: { ...textRoles.label, color: Colors.textSecondary },
  tabBtnTextActive: { color: Colors.textInverse },
  countBadge: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    minWidth: 24,
    alignItems: 'center',
  },
  countBadgeActive: { backgroundColor: 'rgba(8,9,14,0.3)' },
  countBadgeText: { ...textRoles.label, color: Colors.textTertiary },
  countBadgeTextActive: { color: Colors.textInverse },
  scrollContent: { paddingHorizontal: 20, paddingBottom: 40 },
  titleWrap: { paddingHorizontal: 20, paddingTop: 16, marginBottom: -4 },
  resultCount: { ...textRoles.label, color: Colors.textTertiary, marginBottom: 8 },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
    marginBottom: 8,
  },
  categoryDot: { width: 8, height: 8, borderRadius: 8 },
  categoryTitle: { ...textRoles.label, textTransform: 'uppercase', letterSpacing: 0.8, flex: 1 },
  categoryCount: { ...textRoles.secondary, color: Colors.textTertiary },
  drugCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
  },
  drugHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  drugInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  drugName: { ...textRoles.cardTitle, color: Colors.textPrimary },
  drugCatBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  drugCatText: { ...textRoles.label, textTransform: 'uppercase', letterSpacing: 0.3 },
  drugDoseRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginTop: 8 },
  drugDose: { ...textRoles.label, flex: 1 },
  drugMax: { ...textRoles.label, color: Colors.textPrimary, marginTop: 4, marginLeft: 20 },
  drugCite: { ...textRoles.secondary, color: Colors.textSecondary, marginTop: 4, marginLeft: 20 },
  drugExpanded: { marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border },
  drugDetailRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  drugDetailLabel: { ...textRoles.label, color: Colors.textSecondary },
  drugDetailValue: { ...textRoles.label, color: Colors.textPrimary },
  contraCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    backgroundColor: Colors.surface,
  },
  contraHeader: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4 },
  contraTitle: { ...textRoles.label, color: Colors.warning, textTransform: 'uppercase', letterSpacing: 0.4 },
  contraText: { ...textRoles.secondary, color: Colors.textSecondary },
  notesContainer: { marginTop: 4 },
  drugNotes: { ...textRoles.secondary, color: Colors.textSecondary },
  anticoagCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  anticoagName: { ...textRoles.cardTitle, color: Colors.textPrimary, marginBottom: 8 },
  anticoagGrid: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  anticoagCell: { flex: 1, backgroundColor: Colors.surface, borderRadius: 8, padding: 8, borderWidth: 1 },
  anticoagLabel: { ...textRoles.label, color: Colors.textTertiary, textTransform: 'uppercase', marginBottom: 4 },
  anticoagValue: { ...textRoles.label },
  anticoagNotes: { ...textRoles.secondary, color: Colors.textSecondary, marginBottom: 8 },
  labRow: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  labLabel: { ...textRoles.label, color: Colors.textTertiary },
  labValue: { ...textRoles.label, color: Colors.textPrimary },
  asraNote: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    borderLeftColor: Colors.textSecondary,
  },
  asraNoteTitle: { ...textRoles.label, color: Colors.textPrimary, marginBottom: 8 },
  asraNoteText: { ...textRoles.secondary, color: Colors.textSecondary },
  bottomSpacer: { height: 20 },
  // Labs
  labSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  labSectionTitle: { ...textRoles.cardTitle, color: Colors.textPrimary, flex: 1 },
  abgCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  abgStep: { paddingBottom: 16, marginBottom: 16 },
  abgStepBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  abgStepHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 8 },
  abgStepNum: {
    width: 26, height: 26, borderRadius: 12, backgroundColor: Colors.cardElevated,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  abgStepNumText: { ...textRoles.label, color: Colors.textSecondary },
  abgStepTitle: { ...textRoles.cardTitle, color: Colors.textPrimary },
  abgNormal: { ...textRoles.secondary, color: Colors.textTertiary, marginTop: 2 },
  abgInterpRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingLeft: 36, marginBottom: 4 },
  abgCondition: { ...textRoles.secondary, color: Colors.textSecondary, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace', flex: 0, minWidth: 110 },
  abgResult: { ...textRoles.secondary, color: Colors.textPrimary, flex: 1 },
  labItemsCard: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 8,
  },
  labItem: { paddingVertical: 12 },
  labItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border, marginBottom: 12 },
  labItemName: { ...textRoles.cardTitle, color: Colors.textPrimary, marginBottom: 8 },
  labItemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  labNormalLabel: { ...textRoles.label, color: Colors.textTertiary, width: 50, textTransform: 'uppercase' as const },
  labNormalValue: { ...textRoles.label, flex: 1 },
  labItemNotes: { ...textRoles.secondary, color: Colors.textSecondary, marginTop: 4 },
});
