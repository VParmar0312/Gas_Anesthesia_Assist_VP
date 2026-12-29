import React, { type ComponentRef, useState, useMemo, useCallback, useRef } from 'react';
import { View, StyleSheet, Platform, useWindowDimensions } from 'react-native';
import { ScrollView } from '@/components/ui/ScrollView';
import { Pressable } from '../../../features/Pressable';
import { V1Text as Text } from '@/features/V1Frame';
import { useLocalSearchParams, Stack } from 'expo-router';
import { AlertCircle, CheckCircle2 } from '../../../components/ui/icons';
import Slider from '@/components/ui/AdaptiveSlider';
import { V1Page } from '@/features/V1Scroll';
import { useTypedInView } from '@/features/useFieldInView';
import * as Haptics from 'expo-haptics';
import { useLegacyStyles, LegacyColors } from '@/components/ui/legacyPalette';
import { crisisProtocols } from '@/content/appstore/crisisProtocols.v1';
import { dantroleneV1 } from '@/utils/calculatorsV1';
import { CitationPanel, Notice, drawnUnit, useDoseRoom, usePageWidth } from '@/components/ui';
import { CrisisLook } from '@/components/ui/Card';
import { StaticScope } from '@/components/ui/StaticScope';
import { gridStacked } from '@/components/ui/clinical';
import { highlightParts, keepPlain, keepTogether, openDoses, spokenIfOpened } from '@/utils/highlight';
import { crisisV1Sources } from '@/content/crisisV1Sources';
import { EarlierEvent } from '@/features/EarlierEvent';
import { EarlierV1Event, useV1CrisisTicks, V1CrisisEvent, V1StepsNotSaved } from '@/features/V1CrisisEvent';
import { startedTitle } from '@/utils/crisisSteps';
import { rowFill, textRoles } from '@/constants/theme';

/** S-448: the step's number and its box grow together, up to this many times. */
const STEP_NUMBER_MAX_SCALE = 1.8;
const STEP_NUMBER_BOX = 30;
/** S-350: what a critical step's words leave beside its box: page 40, card 34, the box's gap 12, the alert icon 26. */
const STEP_SIDES = 112;
/** What the page and the card alone take: the page's sides (40), the card's padding (24) and its border (2). */
const CARD_SIDES = 66;
/** The dantrolene calculator's weight when the page opens. */
const DANTROLENE_START_KG = 70;

/** C3.1 (design rule 12): nothing on a crisis page moves, whatever engine the root installed. */
export default function ProtocolDetailScreen() {
  return (
    <StaticScope>
      <ProtocolDetail />
    </StaticScope>
  );
}

function ProtocolDetail() {
  const { Colors, styles } = useLegacyStyles(makeStyles);
  // S-448: past the text size where tiles stack, the number sits above its step, so the words get the card's width. The box
  // has one size, ticked or not, so a tick still moves no step.
  const { fontScale } = useWindowDimensions();
  const large = gridStacked(fontScale);
  const box = STEP_NUMBER_BOX * Math.min(Math.max(fontScale, 1), STEP_NUMBER_MAX_SCALE);
  // s5-a: at the largest text sizes an infusion dose breaks before its unit, never inside "min". S-350: at the standard
  // sizes too, where it is too long for the words beside the number box.
  const room = { ...useDoseRoom(textRoles.secondary.fontSize, textRoles.secondary.fontSize), column: usePageWidth() - STEP_SIDES - box };
  // S-718: a step's own line, set larger, holds its doses to their units in the same way. At the large sizes it stands
  // under the number box and has the card's full width.
  const page = usePageWidth();
  const actionRoom = { ...useDoseRoom(textRoles.cardTitle.fontSize, textRoles.cardTitle.fontSize), line: large ? page - CARD_SIDES : room.column };
  // S-612: the dantrolene weight, and its doses where they fit, stand above the keyboard; the first tap on a step ticks it.
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const typed = useTypedInView(scroll);
  const { protocolId } = useLocalSearchParams<{ protocolId: string }>();
  const protocol = crisisProtocols.find(p => p.id === protocolId);

  const [dantroleneWeight, setDantroleneWeight] = useState<number>(DANTROLENE_START_KG);
  // S-318: a protocol with no 2.0 page keeps its ticks when the resident leaves it.
  const { ticked, startedAt, failure, forgetFailures, toggle, row, resume } = useV1CrisisTicks(protocolId, () => setDantroleneWeight(DANTROLENE_START_KG));
  // An event already saved when the page opened is named above the steps, since it may be an earlier patient's; one
  // started here shows its start under them, so the first tick moves no step under the finger.
  const [openedAt] = useState(Date.now);
  const resumed = startedAt !== undefined && startedAt < openedAt;

  const toggleStep = useCallback((stepId: string) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    toggle(stepId);
  }, [toggle]);

  const dantroleneDose = useMemo(() => dantroleneV1(dantroleneWeight), [dantroleneWeight]);

  if (!protocol) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Protocol not found</Text>
      </View>
    );
  }

  const isMH = protocol.id === 'malignant-hyperthermia';

  return (
    <CrisisLook.Provider value>
      <Stack.Screen
        options={{
          title: protocol.title,
          headerStyle: { backgroundColor: Colors.background },
        }}
      />
      <V1Page>
      <ScrollView
        ref={scroll}
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        {...typed}
      >
        {/* U2.3c (S-133, D-60): a crisis protocol's header is the crisis colour, whatever v1's per-protocol colour was. */}
        <View style={[styles.headerBanner, { borderColor: Colors.emergency }]}>
          <Text style={[styles.headerTitle, { color: Colors.emergency }]}>{protocol.title}</Text>
          <Text style={styles.headerSubtitle}>{protocol.subtitle}</Text>
        </View>

        {isMH && (
          <View style={styles.dantroleneCard}>
            <Text style={styles.dantroleneTitle}>Dantrolene Calculator</Text>
            <View style={styles.dantroleneRow}>
              <Text style={styles.dantroleneLabel}>Patient Weight</Text>
              <Text style={styles.dantroleneWeight}>{dantroleneWeight} kg</Text>
            </View>
            <Slider accessibilityLabel="Patient Weight (kg)"
              style={styles.slider}
              minimumValue={20}
              maximumValue={180}
              step={1}
              value={dantroleneWeight}
              onValueChange={setDantroleneWeight}
              minimumTrackTintColor={Colors.accent}
              maximumTrackTintColor={Colors.border}
              thumbTintColor={Colors.accent}
            />
            <View style={[styles.dantroleneResults, large && styles.dantroleneResultsLarge]}>
              <View style={[styles.dantroleneResult, large && styles.sizedByWords]}>
                <Text style={styles.dantroleneResultLabel}>Bolus Dose</Text>
                <Text style={styles.dantroleneResultValue}>{dantroleneDose.bolus} mg</Text>
              </View>
              <View style={[styles.dantroleneResult, large && styles.sizedByWords]}>
                <Text style={styles.dantroleneResultLabel}>10 mg/kg Total</Text>
                <Text style={styles.dantroleneResultValue}>{dantroleneDose.maxTotal} mg</Text>
              </View>
              <View style={[styles.dantroleneResult, large && styles.sizedByWords]}>
                <Text style={styles.dantroleneResultLabel}>Vials (20mg ea)</Text>
                <Text style={styles.dantroleneResultValue}>{dantroleneDose.vials}</Text>
              </View>
            </View>
          </View>
        )}

        {row && <EarlierEvent event={row} onResume={resume} />}
        {/* S-237: gone while an earlier event waits for Resume, so it never names a third one it closed before. */}
        {!resume && <EarlierV1Event protocol={protocol.id} startedAt={resumed ? startedAt : undefined} onCleared={forgetFailures} />}

        <Text style={styles.stepsHeader}>
          Steps ({ticked.length}/{protocol.steps.length})
        </Text>

        {protocol.steps.map((step) => {
          const isDone = ticked.includes(step.id);
          return (
            <React.Fragment key={step.id}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isDone }}
                aria-checked={isDone}
                style={[
                  styles.stepCard,
                  large && styles.stepCardLarge,
                  step.isCritical && styles.stepCardCritical,
                  isDone && styles.stepCardDone,
                ]}
                onPress={() => toggleStep(step.id)}
              >
                <View style={styles.stepLeft}>
                  <View style={[
                    styles.stepNumber,
                    { width: box, height: box },
                    { backgroundColor: step.isCritical ? Colors.emergency : Colors.accent },
                  ]}>
                    {isDone ? (
                      <CheckCircle2 size={18} color={Colors.textInverse} />
                    ) : (
                      <Text maxFontSizeMultiplier={STEP_NUMBER_MAX_SCALE} style={styles.stepNumberText}>{step.order}</Text>
                    )}
                  </View>
                </View>
                <View style={[styles.stepContent, large && styles.sizedByWords]}>
                  <Text
                    accessibilityLabel={Platform.OS === 'web' ? undefined : spokenIfOpened(step.action, actionRoom)}
                    style={[
                      styles.stepAction,
                      step.isCritical && styles.stepActionCritical,
                      isDone && styles.stepActionDone,
                    ]}
                  >
                    {keepPlain(openDoses(step.action, actionRoom), actionRoom)}
                  </Text>
                  {step.detail && (
                    <Text
                      accessibilityLabel={Platform.OS === 'web' ? undefined : spokenIfOpened(step.detail, room) ?? step.detail}
                      style={[styles.stepDetail, isDone && styles.stepDetailDone]}
                    >
                      {keepTogether(highlightParts(step.detail), room).map((p, i) =>
                        p.strong ? <Text key={i}><Text style={styles.stepDose}>{p.value}</Text>{drawnUnit(p.unit ?? "", p.value, room)}</Text> : p.text,
                      )}
                    </Text>
                  )}
                </View>
                {/* Kept in place, unseen, on a ticked step: without it the text rewrapped and the steps below moved. */}
                {step.isCritical && (
                  <AlertCircle size={18} color={isDone ? 'transparent' : Colors.emergency} style={large ? styles.criticalIconLarge : styles.criticalIcon} />
                )}
              </Pressable>
              {/* Under the step it answers, so no step above the finger moves. */}
              {failure[step.id] ? (
                <View style={styles.failure}>
                  <Notice error>{failure[step.id]}</Notice>
                </View>
              ) : null}
            </React.Fragment>
          );
        })}

        {startedAt !== undefined && !resumed && <Text style={styles.started}>Started {startedTitle(startedAt)}</Text>}
        {startedAt !== undefined && <V1CrisisEvent protocol={protocol.id} onCleared={forgetFailures} />}

        {/* V-D52l: what these steps were checked against; collapsed, so the steps stay first. */}
        <CitationPanel ids={crisisV1Sources[protocol.id] ?? []} />

        <View style={styles.bottomSpacer} />
      </ScrollView>
      <V1StepsNotSaved startedAt={startedAt} />
      </V1Page>
    </CrisisLook.Provider>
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
  errorText: {
    ...textRoles.body,
    color: Colors.textSecondary,
    textAlign: 'center' as const,
    marginTop: 40,
  },
  headerBanner: {
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 2,
  },
  headerTitle: {
    ...textRoles.sectionTitle,
  },
  headerSubtitle: {
    ...textRoles.body,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  dantroleneCard: {
    backgroundColor: Colors.emergencyMuted,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.emergency,
  },
  dantroleneTitle: {
    ...textRoles.cardTitle,
    color: Colors.emergency,
    marginBottom: 8,
  },
  dantroleneRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  dantroleneLabel: {
    ...textRoles.secondary,
    color: Colors.textSecondary,
  },
  dantroleneWeight: {
    ...textRoles.numeralLarge,
    color: Colors.textPrimary,
  },
  slider: {
    width: '100%',
    height: 36,
    marginBottom: 8,
  },
  dantroleneResults: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  dantroleneResultsLarge: {
    flexDirection: 'column',
    gap: 8,
  },
  dantroleneResult: {
    ...rowFill,
    alignItems: 'center',
  },
  dantroleneResultLabel: {
    ...textRoles.label,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  dantroleneResultValue: {
    ...textRoles.numeral,
    color: Colors.emergency,
  },
  stepsHeader: {
    ...textRoles.cardTitle,
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  started: {
    ...textRoles.secondary,
    color: Colors.textSecondary,
    marginBottom: 12,
  },
  failure: {
    marginBottom: 8,
  },
  stepCard: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  stepCardLarge: {
    flexDirection: 'column',
    padding: 12,
    gap: 8,
  },
  stepCardCritical: {
    borderColor: Colors.emergencyLine,
    backgroundColor: Colors.emergencyMuted,
  },
  // S-230: only the fill goes; opacity here took the ticked words to 2.5:1 and the tick to 1.6:1 (light).
  stepCardDone: {
    backgroundColor: 'transparent',
  },
  stepLeft: {
    marginRight: 12,
    paddingTop: 2,
  },
  stepNumber: {
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    ...textRoles.numeral,
    color: Colors.textInverse,
  },
  stepContent: rowFill,
  // In a column rowFill's width of 0 would hide the words.
  sizedByWords: {
    flexGrow: 0,
    flexShrink: 0,
    width: 'auto' as const,
  },
  stepAction: {
    ...textRoles.cardTitle,
    color: Colors.textPrimary,
  },
  stepActionCritical: {
    color: Colors.emergency,
  },
  stepActionDone: {
    textDecorationLine: 'line-through' as const,
    color: Colors.textTertiary,
  },
  stepDetail: {
    ...textRoles.secondary,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  // S-350: a dose's number, as on drug pages. No colour, so a ticked step and OR dim still set it; the unit is as muted as the text.
  stepDose: {
    fontWeight: textRoles.numeral.fontWeight,
    fontVariant: textRoles.numeral.fontVariant,
  },
  stepDetailDone: {
    color: Colors.textTertiary,
  },
  criticalIcon: {
    marginLeft: 8,
    alignSelf: 'center' as const,
  },
  criticalIconLarge: {
    position: 'absolute' as const,
    top: 18,
    right: 12,
  },
  bottomSpacer: {
    height: 20,
  },
});
