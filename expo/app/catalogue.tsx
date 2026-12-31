/**
 * Y-10 / B-15: the component catalogue. Every shared UI component in each of its states, with the v2 tokens (type
 * scale, colours, radii) drawn from constants/theme.ts, so a change to the kit can be reviewed on one page in both
 * schemes, with increased contrast and in glove mode. Not linked from the tabs; open /catalogue in the web preview.
 * The audits (a11y, screenshots, states) visit it. Sample text is neutral: no clinical values.
 */
import React, { useEffect, useState } from "react";
import { Platform, Text, View, useWindowDimensions } from "react-native";
import Constants from "expo-constants";
import {
  Accordion,
  Appear,
  AsyncButton,
  Button,
  Card,
  Check,
  Chip,
  Choice,
  Field,
  Heading,
  Icon,
  NumeralFace,
  Notice,
  PressableScale,
  Result,
  roleProps,
  Row,
  RowGroup,
  Screen,
  Section,
  Segmented,
  ScreenSkeleton,
  Skeleton,
  Spot,
  spotNames,
  GasMark,
  InstrumentPanel,
  StaticScope,
  SwitchRow,
  CloseMessage,
  FloatingSurface,
  Toast,
  Txt,
  iconNames,
  sentence,
  useTheme,
} from "../components/ui";
import {
  Badge,
  EmptyState,
  Grid,
  IconBox,
  Panel,
  PanelRows,
  Progress,
  SearchField,
  SymbolGlyph,
  Tile,
} from "../components/ui/clinical";
import { CaseEditorSheet } from "../features/CaseEditorSheet";
import { DOCKED_TEXT_MAX_SCALE, DockedTextScale } from "../components/ui/Button";
import { CautionGlyph } from "../components/ui/Card";
import { Rise } from "../components/ui/Appear";
import { FactLine } from "../components/ui/FactLine";
import { InfoSheet } from "../components/ui/InfoSheet";
import { SystemSymbol } from "../components/ui/Symbol";
import AdaptiveSlider from "../components/ui/AdaptiveSlider";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { PaletteContext } from "../components/ui/theme";
import { largeContent } from "../components/ui/Txt";
import { AX1, metrics, orDim, radius, stack, typeScale, type TextRole, type Tone } from "../constants/theme";
import { EntryRow } from "../features/Discovery";
import { MotionCatalogue } from "../features/dev/MotionCatalogue";
import { TouchCatalogue } from "../features/dev/TouchCatalogue";
import { catalog } from "../content/catalog";
import {
  CaseCard,
  ChecklistSection,
  DeepDive,
  EvidenceBadge,
  FlowBar,
  Fraction,
  LogConfirmCard,
  NumberChip,
  ProvenanceTag,
  QuestionCard,
  Rail,
  SwipeRow,
  TodoItem,
  ToolChip,
  provenanceNames,
} from "../components/flow";
import { roleNames, roles, textRoles } from "../constants/theme";
import { flagNames, flagSwitchesShown } from "../content/flags";
import { setFlag, useFlags } from "../services/flags";
import { StoreHealth } from "../features/StoreHealth";

const tones: Tone[] = ["teal", "blue", "purple", "amber", "rose", "green", "slate"];
const noop = () => {};

export default function Catalogue() {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const large = fontScale >= ACCESSIBILITY_SCALE;
  const InlineRows = large ? React.Fragment : RowGroup;
  const flags = useFlags();
  const [editor,setEditor] = useState(false);
  const [sample,setSample] = useState("");
  const [longSheet, setLongSheet] = useState(false);
  const [rowsTo, setRowsTo] = useState<number | null>(null);
  const [choice, setChoice] = useState("first");
  const [checked, setChecked] = useState(true);
  const [text, setText] = useState("");
  const [number, setNumber] = useState("12");
  const [query, setQuery] = useState("");
  const [slider, setSlider] = useState(5);
  const [shown, setShown] = useState(false);
  const [ticks, setTicks] = useState<boolean[]>([true, false, false]);
  const [swiped, setSwiped] = useState("");
  const [offer, setOffer] = useState<"open" | "accepted" | "dismissed">("open");
  const [chipOn, setChipOn] = useState(true);
  const [segment, setSegment] = useState("first");
  const [held, setHeld] = useState(0);
  const [answer, setAnswer] = useState("");
  const [answered, setAnswered] = useState("Yes");
  const [switched, setSwitched] = useState(true);
  const tick = (i: number) => {
    const next = ticks.map((v, j) => (j === i ? !v : v));
    setTicks(next);
    setFinishing(next.every(Boolean));
  };
  const doneCount = ticks.filter(Boolean).length;
  // C3.3: the sample finishes as a case's section does: its last tick, the check for foldDelayMs, the fold.
  const [folded, setFolded] = useState(false);
  const [finishing, setFinishing] = useState(false);
  useEffect(() => {
    if (!finishing) return;
    const timer = setTimeout(() => {
      setFinishing(false);
      setFolded(true);
    }, metrics.motion.foldDelayMs);
    return () => clearTimeout(timer);
  }, [finishing]);
  return (
    <Screen
      title="Components"
      subtitle="Every shared control in each of its states, with the type scale, colors and corners."
      back
    >
      <Heading>Type scale</Heading>
      <Card>
        {/* C2.R (S-860 item 3): the roles, each drawn as itself: size/line and weight. */}
        {(Object.keys(textRoles) as TextRole[]).map((k) => (
          <Txt key={k} role={k}>
            {`${k} ${textRoles[k].fontSize}/${textRoles[k].lineHeight} ${textRoles[k].fontWeight}`}
          </Txt>
        ))}
      </Card>

      <Heading>Colour</Heading>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {tones.map((tone) => (
          <Badge key={tone} label={sentence(tone)} tone={tone} />
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {(["bg", "surface", "raised", "floating", "chrome", "separator", "controlLine", "accent", "accentFill", "danger", "warning", "hero"] as const).map((k) => (
          <View
            key={k}
            accessible
            accessibilityLabel={`Colour ${k}`}
            style={{
              // C1.2: 96 wide (was 72), so "controlLine" and "accentFill" fit on one line. C2.R (S-855 item 10): at the
              // accessibility sizes each swatch takes the row and grows with its name, which covered the row above it.
              width: fontScale >= AX1 ? "100%" : 96,
              minHeight: 48,
              borderRadius: radius.control,
              borderWidth: 1,
              borderColor: t.line,
              backgroundColor: t[k],
              justifyContent: "flex-end",
              padding: 4,
            }}
          >
            <View style={{ backgroundColor: t.surface, borderRadius: radius.badge, paddingHorizontal: 4 }}>
              <Txt role="label">{k}</Txt>
            </View>
          </View>
        ))}
      </View>

      {/* C1.3 (T-C1.3, craft program §3.2): the rhythm. Section draws the tiers: {stack.tight} inside one thing,
          {stack.related} between siblings, {stack.section} above a section ({stack.sectionTight} with `tight`). */}
      <Heading>Rhythm and numerals</Heading>
      <Txt role="secondary" muted>
        Tiers: {stack.tight} pt inside one thing, {stack.related} pt between siblings, {stack.section} pt above a section
        ({stack.sectionTight} pt where a control must stay on the first screen).
      </Txt>
      <Section label="A section with a label" first>
        <RowGroup>
          <Row title="A row" value="On" />
          <Row title="A count in the numeral role" value="3 of 5" numeral />
        </RowGroup>
        <Txt>A sibling, 12 pt under the rows.</Txt>
      </Section>
      <Section label="The next section, 24 pt below">
        <Txt role="unit" muted>
          The unit role: 16 pt, regular, muted, beside its numeral.
        </Txt>
      </Section>
      <Section label="A tight section, 20 pt below" tight>
        {/* The rounded numeral face is iOS only and opt-in per screen (NumeralFace); this page shows both. */}
        <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "baseline", columnGap: 12 }}>
          <Txt role="numeralLarge">12/19</Txt>
          <Txt role="secondary" muted>
            system face
          </Txt>
          <NumeralFace>
            <Txt role="numeralLarge">12/19</Txt>
          </NumeralFace>
          <Txt role="secondary" muted>
            rounded on iPhone
          </Txt>
        </View>
      </Section>

      {/* C1.2 (T-C1.2, FLOWLINE-2 §1): the surface model in the scheme this page is drawn in. Each layer is a fill; the
          container line is the palette's containerEdge (0 in light and dark, 1 in increased contrast and OR-dim). */}
      <Heading>Surfaces</Heading>
      <Txt role="secondary" muted>
        Page, surface, raised and floating, each a fill. Container line: {t.containerEdge} pt in this scheme.
      </Txt>
      <Card>
        <Txt>Surface: a card on the page</Txt>
        <View
          style={{
            padding: 12,
            gap: 8,
            borderRadius: radius.badge,
            borderCurve: "continuous",
            backgroundColor: t.raised,
          }}
        >
          <Txt>Raised: a fill nested in a surface</Txt>
          <View style={{ height: 1, backgroundColor: t.separator }} />
          <Txt role="secondary" muted>
            Separator: the hairline above this line
          </Txt>
        </View>
        <FloatingSurface style={{ padding: 12 }}>
          <Txt>Floating: the top layer (messages and receipts)</Txt>
        </FloatingSurface>
        <View
          style={{
            minHeight: 48,
            justifyContent: "center",
            paddingHorizontal: 16,
            borderRadius: radius.control,
            borderWidth: 1,
            borderColor: t.controlLine,
          }}
        >
          <Txt muted>Control line: the outline of a control</Txt>
        </View>
        <View
          style={{
            minHeight: 48,
            justifyContent: "center",
            paddingHorizontal: 16,
            borderRadius: radius.control,
            backgroundColor: t.accentFill,
          }}
        >
          <Text style={{ color: t.onAccentFill, fontSize: typeScale.callout.size, lineHeight: typeScale.callout.line, fontWeight: "600" }}>
            Accent fill with its label colour
          </Text>
        </View>
        <Accordion title="A fold inside a card">
          <Txt>The header takes the raised fill and the nested corner.</Txt>
        </Accordion>
      </Card>
      <Accordion title="A fold on the page">
        <Txt>The header takes the surface fill and the container corner.</Txt>
      </Accordion>
      <PaletteContext.Provider value={orDim}>
        <View style={{ padding: 12, gap: 12, borderRadius: radius.card, backgroundColor: orDim.bg }}>
          <Card>
            <Txt>OR-dim: a card, with its line</Txt>
          </Card>
          <FloatingSurface style={{ padding: 12 }}>
            <Txt>OR-dim: a message</Txt>
          </FloatingSurface>
          <Button title="OR-dim: a button" onPress={noop} />
        </View>
      </PaletteContext.Provider>

      <Heading>Corners</Heading>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {(Object.keys(radius) as (keyof typeof radius)[]).map((k) => (
          <View
            key={k}
            style={{
              width: 72,
              height: 48,
              borderRadius: Math.min(radius[k], 24),
              borderWidth: 2,
              borderColor: t.accent,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Txt role="label">{k}</Txt>
          </View>
        ))}
      </View>

      <Heading>Controls</Heading>
      <Txt muted role="secondary">
        A capsule acts, a filled one is the page&apos;s one primary. An outline is a choice not made. A corner of 12 is a label on two
        lines.
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Button title="Tinted" subtle onPress={noop} />
        <Button title="Focal" subtle focal onPress={noop} />
        <Button title="Text only" plain onPress={noop} />
        <Button title="Option" subtle wrap selected={false} onPress={noop} />
        <Button title="Chosen option" subtle wrap selected onPress={noop} />
        <Button title="Unavailable" subtle disabled onPress={noop} />
      </View>
      <Button title="A filled label long enough that it wraps onto a second line at every size" onPress={noop} />
      <DockedTextScale.Provider value={DOCKED_TEXT_MAX_SCALE}>
        <Button title="Docked: one line" onPress={noop} />
      </DockedTextScale.Provider>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {([["Track", t.raised], ["Thumb", t.thumb], ["Tint", t.secondaryFill]] as const).map(([name, fill]) => (
          <View
            key={name}
            style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.control, borderWidth: t.containerEdge, borderColor: t.line, backgroundColor: fill }}
          >
            <Txt>{name}</Txt>
          </View>
        ))}
      </View>
      <Card>
        <Choice label="Question not answered" answers options={["No", "Yes"]} value={answer} onChange={setAnswer} />
        <Choice label="Question answered" answers options={["No", "Yes"]} value={answered} onChange={setAnswered} />
        <SwitchRow label="Setting" on={switched} onChange={setSwitched} bleed={16} />
        <SwitchRow label="Setting with a caption" caption="What being on does." on={!switched} onChange={(on) => setSwitched(!on)} separator bleed={16} />
      </Card>

      <Heading>Buttons</Heading>
      <Button title="Primary" onPress={noop} />
      <Button title="Secondary" subtle onPress={noop} />
      <Button title="Danger" danger onPress={noop} />
      <Button title="Crisis chip" subtle danger onPress={noop} />
      <Button title="Selected" subtle selected onPress={noop} />
      <Button title="Disabled" disabled onPress={noop} />
      <AsyncButton title="Save (succeeds)" action={async () => {}} />
      <AsyncButton
        title="Save (fails)"
        action={async () => {
          throw new Error("This sample action always fails, to show the error state.");
        }}
      />
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View style={{ flex: 1 }}>
          <Button subtle fill title="Short" onPress={noop} />
        </View>
        <View style={{ flex: 1 }}>
          <Button subtle fill title="A longer title that wraps onto more lines" onPress={noop} />
        </View>
      </View>

      <Heading>Choices and checks</Heading>
      <Choice
        label="Segmented choice"
        options={["first", "second", "third"]}
        value={choice}
        onChange={setChoice}
        display={sentence}
      />
      <Check label="Checked item" checked={checked} onPress={() => setChecked(!checked)} />
      <Check label="Unchecked item" checked={!checked} onPress={() => setChecked(!checked)} />
      <Check label="Disabled item" checked={false} disabled onPress={noop} />

      <Heading>Entry</Heading>
      <Field label="Text field" value={text} onChange={setText} />
      <Field label="Number with a unit" value={number} onChange={setNumber} unit="units" keyboard="decimal-pad" />
      {/* The page that owns a wrong field draws the reason under it. */}
      <Field label="Number that is wrong" value="3.5" onChange={noop} keyboard="number-pad" wrong="Type a whole number." />
      <Notice error>Type a whole number.</Notice>
      {/* As in Starting totals: from 1.35x text the field stands by itself, its box under its label. */}
      <InlineRows>
        <View style={large ? null : { paddingHorizontal: 16 }}>
          <Field label="Inline number" inline={{ title: "Inline number", note: "(one row of a list)", width: 72 }} value={number} onChange={setNumber} keyboard="decimal-pad" />
        </View>
      </InlineRows>
      <SearchField value={query} onChange={setQuery} />
      <Txt muted role="secondary">
        Slider, keypad or stepper: follows Preferences (Slider input, Glove mode).
      </Txt>
      <AdaptiveSlider
        minimumValue={0}
        maximumValue={10}
        step={1}
        value={slider}
        onValueChange={setSlider}
        accessibilityLabel="Sample slider"
      />
      <Txt>Value {slider}</Txt>

      <Heading>Messages</Heading>
      <Notice>A note: scope or context, or what a tap did.</Notice>
      <Notice error>An error notice: what went wrong and what to do next.</Notice>
      <Notice caution icon={<SymbolGlyph icon="caution" tone="amber" />}>
        A standing caution: the amber notice with the caution icon.
      </Notice>
      <Notice glyph={false}>A note with no mark: it holds a control in a pinned footer.</Notice>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <CautionGlyph />
        <View style={{ flex: 1 }}>
          <Txt>The caution icon that a caution notice, an amber fold or an amber card draws when none is given.</Txt>
        </View>
      </View>
      <EmptyState title="Nothing here yet" detail="An empty state says what will appear and how to add it." />
      <Txt muted role="secondary">
        A case’s facts, 4 pt under the line they follow, broken only between facts.
      </Txt>
      <FactLine facts={["First fact", "Second fact", "A third, longer fact", "The last fact"]} />
      <Button
        title={shown ? "Hide the tap answers" : "Show the tap answers"}
        subtle
        expanded={shown}
        onPress={() => setShown(!shown)}
      />
      {shown && (
        <>
          <Notice appear>A notice that answers a tap fades in over 160 ms (not with Reduce Motion).</Notice>
          <Appear>
            <Card>
              <Txt>Any content that appears after a tap can use the same fade.</Txt>
            </Card>
          </Appear>
          <Rise>
            <Txt>A line whose words change after a tap rises 6 pt as it fades in (not with Reduce Motion).</Txt>
          </Rise>
        </>
      )}

      <Heading>Rows</Heading>
      {(["tool", "drug"] as const).map((kind) => {
        const entry = catalog.find((e) => e.kind === kind);
        return entry ? <EntryRow key={kind} entry={entry} /> : null;
      })}
      <Txt muted role="secondary">
        A search result in the Library also has a menu on an iPhone: hold it to save or remove a favorite.
      </Txt>

      <Heading>Containers</Heading>
      <Button title="Try the case editor" subtle onPress={() => { setSample(""); setEditor(true); }} />
      {editor && (
        <CaseEditorSheet title="Sample editor" dirty={!!sample} onCancel={() => setEditor(false)}
          actions={<Button title="Done" onPress={() => setEditor(false)} />}>
          <Field label="Example" value={sample} onChange={setSample} />
          <Txt muted>This example stays on this screen. Closing it saves nothing.</Txt>
        </CaseEditorSheet>
      )}
      <Txt muted role="secondary">
        On the iPhone, Start a case, Starting totals, Wrap up and About your training open in the system&apos;s own sheet.
      </Txt>
      <Button title="Try a sheet longer than the screen" subtle onPress={() => { setRowsTo(null); setLongSheet(true); }} />
      {longSheet && (
        <CaseEditorSheet title="Long sheet" dirty={false} onCancel={() => setLongSheet(false)} seenTo={rowsTo} below="Done is below"
          actions={<Button title="Done" onPress={() => setLongSheet(false)} />}>
          <View onLayout={(e) => setRowsTo(e.nativeEvent.layout.height)}>
            <RowGroup>
              {Array.from({ length: 24 }, (_, i) => (
                <Row key={i} title={`Sample row ${i + 1}`} />
              ))}
            </RowGroup>
          </View>
        </CaseEditorSheet>
      )}
      <InfoSheet title="View details">
        <Txt>Details open over the current page. Tap Close to return to the same place.</Txt>
      </InfoSheet>
      <Card>
        <Txt>A plain card.</Txt>
      </Card>
      <Card tone="slate">
        <Txt>A slate card: no bar, since slate says nothing.</Txt>
      </Card>
      <Card tone="green">
        <Txt>A card with a status: its bar takes the tone.</Txt>
      </Card>
      <Panel title="Panel" subtitle="With an icon, a tone and a subtitle" tone="slate" icon="book">
        <Txt>Panel content.</Txt>
        <PanelRows>
          <Check flat label="A row in the panel" checked={checked} onPress={() => setChecked(!checked)} />
          <Check flat label="Rows share the panel's surface, a hairline between them" checked={false} onPress={noop} />
        </PanelRows>
      </Panel>
      <Panel title="A panel of rows" tone="slate" icon="calculator">
        <PanelRows>
          <Check flat label="The first row stands right under the title" checked={checked} onPress={() => setChecked(!checked)} />
          <Check flat label="The last one ends the panel" checked={false} onPress={noop} />
        </PanelRows>
      </Panel>
      <Panel title="A caution" tone="amber" icon="caution">
        <Txt>An amber panel names what to check first, with the caution icon.</Txt>
      </Panel>
      <Panel title="A crisis section" tone="rose" icon="crisis">
        <Txt>A rose panel is a crisis section and nothing else.</Txt>
      </Panel>
      <Accordion title="Accordion">
        <Txt>Hidden until opened.</Txt>
      </Accordion>
      <Accordion title="Accordion with an icon" tone="slate" icon={<SymbolGlyph icon="layers" tone="slate" />}>
        <Txt>The icon comes before the title and is hidden from screen readers.</Txt>
      </Accordion>
      <Grid>
        <Tile title="Tile" subtitle="A tappable tile" icon="layers" tone="slate" onPress={noop} />
        <Tile title="Anticoagulation" subtitle="A long single word steps down" icon="drop" tone="slate" onPress={noop} />
      </Grid>

      <Heading>Primitives</Heading>
      <Txt muted role="secondary">
        Icons by meaning: SF Symbols on the iPhone, the Lucide set here. Sizes 16, 20, 24 and 28.
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
        {iconNames.map((n) => (
          <Icon key={n} name={n} size={24} color={t.text} />
        ))}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <Icon name="book" size={16} />
        <Icon name="book" size={20} />
        <Icon name="book" size={24} />
        <Icon name="book" size={28} />
        <Icon name="done" size={24} color={t.text} />
        <SystemSymbol name="pills" size={20} color={t.muted} fallback={<Icon name="pill" />} />
      </View>
      <PressableScale
        accessibilityRole="button"
        scale
        onPress={() => setHeld((n) => n + 1)}
        style={{
          minHeight: 48,
          justifyContent: "center",
          paddingHorizontal: 16,
          borderRadius: radius.control,
          backgroundColor: t.surface,
        }}
      >
        <Txt>A pressable that dims and shrinks while held ({held})</Txt>
      </PressableScale>
      <RowGroup>
        <Row title="A row that opens a page" icon="book" onPress={noop} />
        <Row title="A row with a detail line" detail="Second line" value="3 of 5" onPress={noop} />
        <Row title="A row without a chevron" chevron={false} onPress={noop} />
        <Row title="A row that only shows" value="On" />
      </RowGroup>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <Chip label="Selected chip" selected={chipOn} onPress={() => setChipOn(!chipOn)} />
        <Chip label="Unselected chip" selected={!chipOn} onPress={() => setChipOn(!chipOn)} />
        <Chip label="Action chip" icon="plus" onPress={noop} />
        <Chip label="Static chip" />
      </View>
      <Segmented
        label="Sample view"
        options={["first", "second", "third"]}
        value={segment}
        onChange={setSegment}
        display={sentence}
      />
      <Toast message="Sample item removed." onUndo={noop} action={{ title: "View", onPress: noop }} />
      <Toast message="Sample item moved." onUndo={noop} />
      <CloseMessage onPress={noop} />
      <Skeleton />
      {/* C1.1 (design rule 12): the same row and message inside a StaticScope: an immediate press, nothing animated. */}
      <StaticScope>
        <RowGroup>
          <Row title="A row in a static scope" onPress={noop} />
        </RowGroup>
        <Toast message="Sample message in a static scope." onUndo={noop} />
      </StaticScope>
      <EmptyState
        title="No samples yet"
        detail="An empty state may offer one action."
        action={{ title: "Add a sample", onPress: noop }}
      />

      {/* C3.1: closed, so its pieces are drawn only when someone, or scripts/motion-check.js, opens it. */}
      <Accordion title="Named motions">
        <MotionCatalogue />
      </Accordion>
      {/* C3.2: the presses, the messages and the haptics, to try on a phone. */}
      <Accordion title="Touch">
        <TouchCatalogue />
      </Accordion>

      <Heading>States</Heading>
      <Txt muted role="secondary">
        Loading: the shape of what is coming, under the screen&apos;s own title.
      </Txt>
      <ScreenSkeleton shape="rows" label="Loading sample rows" now />
      <ScreenSkeleton shape="card" label="Loading a sample card" now />
      <ScreenSkeleton shape="form" label="Loading a sample form" now />
      <Txt muted role="secondary">
        Empty: one drawing on a whole page, words alone in a section.
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
        {spotNames.map((n) => (
          <Spot key={n} name={n} />
        ))}
        <GasMark size={96} />
      </View>
      <EmptyState spot="clipboard" title="Empty page" detail="What will appear here, and how to add it." action={{ title: "Add one", onPress: noop }} />
      <EmptyState section title="Empty section">
        What will appear here.
      </EmptyState>
      <Txt muted role="secondary">
        A page that failed: Gas&apos;s mark, then what to do.
      </Txt>
      <EmptyState title="Sample failure" detail="What happened, and what to try." action={{ title: "Try the sample again", onPress: noop, primary: true }} />
      <Txt muted role="secondary">
        A message with Undo stays 6 seconds, one without 3; one that stays has a cross.
      </Txt>
      <Toast message="Sample saved." />
      <Toast message="Sample not saved. Try again." onClose={noop} />
      <Toast message="Another sample removed." onUndo={noop} onClose={noop} />

      <Heading>Flowline: roles</Heading>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {roleNames.map((r) => (
          <View
            key={r}
            style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, backgroundColor: roles(t)[r].fill }}
          >
            <Text {...roleProps("label")} {...largeContent(sentence(r))} style={{ ...textRoles.label, color: roles(t)[r].ink }}>
              {sentence(r)}
            </Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
        {provenanceNames.map((p) => (
          <ProvenanceTag key={p} from={p} detail={p === "library" ? "Source name" : undefined} />
        ))}
      </View>

      <Heading>Flowline: numbers and evidence</Heading>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <NumberChip value="12" unit="units" />
        <NumberChip value="3–5" unit="units" basis="per sample" onPress={noop} />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <EvidenceBadge level="guideline" year="2025" />
        <EvidenceBadge level="high" />
        <EvidenceBadge level="moderate" onPress={noop} />
        <EvidenceBadge level="low" />
        <EvidenceBadge level="moderate" differ />
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        <ToolChip name="Sample tool" detail="70 units" onPress={noop} />
        <ToolChip name="Sample tool" needs="weight" onPress={noop} />
      </View>
      <DeepDive kind="pearl" takeaway="A one-line takeaway opens the longer text.">
        <Txt>The longer explanation and its source sit here, closed until asked for.</Txt>
      </DeepDive>
      <DeepDive kind="pitfall" takeaway="A pitfall uses the caution role.">
        <Txt>Detail.</Txt>
      </DeepDive>
      <DeepDive kind="differ" takeaway="Two sources give different answers.">
        <Txt>Both are shown; neither is hidden.</Txt>
      </DeepDive>

      <Heading>Flowline: case to-do</Heading>
      <ChecklistSection
        title="Sample section"
        icon="pill"
        done={doneCount}
        total={3}
        next="Second sample item"
        sources="Source one · Source two"
        defaultOpen
        open={folded ? false : undefined}
        onOpenChange={() => {
          setFolded(false);
          setFinishing(false);
        }}
        finishing={finishing}
      >
        <TodoItem text="First sample item, from the note" from="note" checked={ticks[0]} onToggle={() => tick(0)} />
        <TodoItem
          text="Second sample item, from the library"
          from="library"
          detail="Source name"
          checked={ticks[1]}
          onToggle={() => tick(1)}
          tools={<ToolChip name="Sample tool" detail="70 units" onPress={noop} />}
        >
          <Txt muted>Why this item is here, with its citation.</Txt>
        </TodoItem>
        <SwipeRow
          right={{ label: "Edit", onAction: () => setSwiped("Swiped right: Edit") }}
          left={{ label: "Delete", onAction: () => setSwiped("Swiped left: Delete") }}
        >
          <TodoItem text="Third sample item, added by you" from="you" checked={ticks[2]} onToggle={() => tick(2)} />
        </SwipeRow>
        {swiped ? <Txt muted>{swiped}</Txt> : null}
        {offer === "dismissed" ? null : (
          <TodoItem
            text="A suggested item waits for Accept or Dismiss"
            from={offer === "accepted" ? "evidence" : "suggested"}
            onAccept={() => setOffer("accepted")}
            onDismiss={() => setOffer("dismissed")}
          />
        )}
        <TodoItem text="Something to watch for, not to tick" from="attending" kind="know" />
      </ChecklistSection>
      <ChecklistSection title="Collapsed section" icon="airway" done={1} total={4} next="The next unchecked item shows here" />
      <ChecklistSection title="Complete section" done={2} total={2} />
      <ChecklistSection title="Empty section is not drawn" done={0} total={0} />

      <Heading>Flowline: case cards</Heading>
      <CaseCard
        size="hero"
        title="Sample case"
        when="Tomorrow · 07:30"
        facts={["Fact one", "Fact two", "Fact three"]}
        done={6}
        total={24}
        stage="preparing"
        next="The next unchecked item"
        onPress={noop}
      />
      <CaseCard title="Sample case, to finish" when="Today" done={24} total={24} stage="toFinish" owed={["Patient age band", "Site", "Attending"]} onPress={noop} />
      <CaseCard title="Sample case, planned" when="Mon 14 Dec" done={0} total={0} stage="planned" onPress={noop} />
      <CaseCard size="compact" title="Sample case, filed" done={12} total={12} stage="filed" onPress={noop} />
      {/* In a card's surface, where the rail's float is ringed: 0, 2 and 4 of 4, 4 of 4 with something owed, nothing to
          count, and a filed case. */}
      <View style={{ flexDirection: "row", gap: 16, height: 80, padding: 16, borderRadius: radius.card, backgroundColor: t.surface }}>
        <Rail done={0} total={4} />
        <Rail done={2} total={4} />
        <Rail done={4} total={4} />
        <Rail done={4} total={4} owed />
        <Rail done={0} total={0} />
        <Rail done={4} total={4} full />
      </View>
      <View style={{ flexDirection: "row", gap: 16 }}>
        <Fraction done={0} total={4} />
        <Fraction done={2} total={4} />
        <Fraction done={4} total={4} />
        <Fraction done={2} total={4} quiet />
      </View>
      {[0, 1, 2].map((step) => (
        <FlowBar
          key={step}
          segments={[
            { section: "one", done: step ? 2 : 0, total: 2 },
            { section: "two", done: step ? 2 * step : 0, total: 4 },
            { section: "three", done: step === 2 ? 3 : 0, total: 3 },
          ]}
        />
      ))}
      {/* A filed case's: its levels as they were left, with no float. */}
      <FlowBar filed segments={[{ section: "one", done: 2, total: 2 }, { section: "two", done: 1, total: 4 }, { section: "three", done: 0, total: 3 }]} />
      <InstrumentPanel>
        <Heading>Instrument panel</Heading>
        <Txt muted>One dark surface for what a screen is about.</Txt>
        {/* A bar with something in it, and an empty one. */}
        <View style={{ flexDirection: "row", gap: 8, paddingVertical: 8 }}>
          <View style={{ flex: 1, height: 8, borderRadius: radius.badge, backgroundColor: t.panel.mark }} />
          <View style={{ flex: 1, height: 8, borderRadius: radius.badge, backgroundColor: t.panel.track }} />
        </View>
        <Button title="Its one action" onPress={noop} />
      </InstrumentPanel>

      <Heading>Flowline: log questions</Heading>
      <QuestionCard
        q={{ field: "one", question: "One answer, with a suggestion?", options: ["First", "Second", "Third"], allowed: ["First", "Second", "Third", "Fourth", "Fifth"], suggested: "Second", multi: false, allowOther: true }}
        position="1 of 3"
        onAnswer={noop}
        onSkip={noop}
      />
      <QuestionCard
        q={{ field: "many", question: "Several answers?", hint: "Choose every one that applies.", options: ["First", "Second", "Third"], allowed: ["First", "Second", "Third"], multi: true, allowOther: false }}
        onAnswer={noop}
      />
      <QuestionCard
        q={{ field: "typed", question: "A typed answer?", hint: "A name typed here is checked before it is kept.", options: ["Known name"], multi: false, allowOther: true }}
        onAnswer={noop}
        onSkip={noop}
        problem={(v) => (/refuse/i.test(v) ? "This text is refused; nothing is saved." : undefined)}
      />
      <LogConfirmCard
        title="Sample case, ready"
        counts="Counts toward: Sample minimum"
        rows={[
          { label: "Date", value: "13 Dec 2026" },
          { label: "ASA", value: "2", suggested: true },
          { label: "Anesthesia", value: "Sample type" },
        ]}
      />
      <LogConfirmCard
        title="Sample case, each row changes its field"
        rows={[
          { field: "date", label: "Date", value: "13 Dec 2026" },
          { field: "site", label: "Site", value: "Sample site" },
        ]}
        onEdit={noop}
      />
      <LogConfirmCard
        title="Sample case, with fields owed"
        needs={["Site", "Attending"]}
        faults={["A fault the form would refuse"]}
        rows={[
          { label: "Date", value: "13 Dec 2026" },
          { label: "Site", value: "Not set", missing: true },
          { label: "Attending", value: "Not set", missing: true },
        ]}
      />

      <Heading>Status</Heading>
      <Progress label="Progress" value={3} total={5} />
      <Progress label="Complete" value={5} total={5} />
      <Result label="Result" value="3 of 5" detail="A result card's detail line." />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {iconNames.map((icon, i) => (
          <IconBox key={icon} icon={icon} tone={tones[i % tones.length]} small />
        ))}
      </View>

      {flagSwitchesShown({ platform: Platform.OS, profile: Constants.expoConfig?.extra?.buildProfile }) && (
        <>
          <Heading>Flags</Heading>
          <StoreHealth />
          {flagNames.map((n) => (
            <Check key={n} label={n} checked={flags[n]} onPress={() => void setFlag(n, !flags[n]).catch(() => undefined)} />
          ))}
        </>
      )}
    </Screen>
  );
}
