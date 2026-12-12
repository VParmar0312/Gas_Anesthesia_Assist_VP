/**
 * Y-10 / B-15: the component catalogue. Every shared UI component in each of its states, with the v2 tokens (type
 * scale, colours, radii) drawn from constants/theme.ts, so a change to the kit can be reviewed on one page in both
 * schemes, with increased contrast and in glove mode. Not linked from the tabs; open /catalogue in the web preview.
 * The audits (a11y, screenshots, states) visit it. Sample text is neutral: no clinical values.
 */
import React, { useState } from "react";
import { Text, View } from "react-native";
import {
  Accordion,
  Appear,
  AsyncButton,
  Button,
  Card,
  Check,
  Choice,
  Field,
  Heading,
  Notice,
  Result,
  Screen,
  Txt,
  sentence,
  useTheme,
} from "../components/ui";
import {
  Badge,
  EmptyState,
  Grid,
  IconBox,
  Panel,
  Progress,
  SearchField,
  Tile,
  symbols,
  type SymbolName,
} from "../components/ui/clinical";
import { CaseEditorSheet } from "../features/CaseEditorSheet";
import { InfoSheet } from "../components/ui/InfoSheet";
import AdaptiveSlider from "../components/ui/AdaptiveSlider";
import { radius, typeScale, type Tone, type TypeStyle } from "../constants/theme";
import { EntryRow } from "../features/Discovery";
import { catalog } from "../content/catalog";

const tones: Tone[] = ["teal", "blue", "purple", "amber", "rose", "green", "slate"];
const noop = () => {};

export default function Catalogue() {
  const t = useTheme();
  const [editor,setEditor] = useState(false);
  const [sample,setSample] = useState("");
  const [choice, setChoice] = useState("first");
  const [checked, setChecked] = useState(true);
  const [text, setText] = useState("");
  const [number, setNumber] = useState("12");
  const [query, setQuery] = useState("");
  const [slider, setSlider] = useState(5);
  const [shown, setShown] = useState(false);
  return (
    <Screen
      title="Components"
      subtitle="Every shared control in each of its states, with the type scale, colours and corners."
      back
    >
      <Heading>Type scale</Heading>
      <Card>
        {(Object.keys(typeScale) as TypeStyle[]).map((k) => (
          <Text
            key={k}
            style={{ color: t.text, fontSize: typeScale[k].size, lineHeight: typeScale[k].line }}
          >
            {k} {typeScale[k].size}/{typeScale[k].line}
          </Text>
        ))}
      </Card>

      <Heading>Colour</Heading>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {tones.map((tone) => (
          <Badge key={tone} label={sentence(tone)} tone={tone} />
        ))}
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {(["bg", "surface", "raised", "chrome", "accent", "danger", "warning", "hero"] as const).map((k) => (
          <View
            key={k}
            accessible
            accessibilityLabel={`Colour ${k}`}
            style={{
              width: 72,
              height: 48,
              borderRadius: radius.control,
              borderWidth: 1,
              borderColor: t.line,
              backgroundColor: t[k],
              justifyContent: "flex-end",
              padding: 4,
            }}
          >
            <View style={{ backgroundColor: t.surface, borderRadius: radius.badge, paddingHorizontal: 4 }}>
              <Txt size={12}>{k}</Txt>
            </View>
          </View>
        ))}
      </View>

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
            <Txt size={12}>{k}</Txt>
          </View>
        ))}
      </View>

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
      <SearchField value={query} onChange={setQuery} />
      <Txt muted size={13}>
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
      <Notice>A notice: something to know before going on.</Notice>
      <Notice error>An error notice: what went wrong and what to do next.</Notice>
      <EmptyState title="Nothing here yet" detail="An empty state says what will appear and how to add it." />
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
        </>
      )}

      <Heading>Rows</Heading>
      {(["tool", "drug"] as const).map((kind) => {
        const entry = catalog.find((e) => e.kind === kind);
        return entry ? <EntryRow key={kind} entry={entry} /> : null;
      })}

      <Heading>Containers</Heading>
      <Button title="Try the case editor" subtle onPress={() => { setSample(""); setEditor(true); }} />
      {editor && (
        <CaseEditorSheet title="Sample editor" dirty={!!sample} onCancel={() => setEditor(false)}
          actions={<Button title="Done" onPress={() => setEditor(false)} />}>
          <Field label="Example" value={sample} onChange={setSample} />
          <Txt muted>This example stays on this screen. Closing it saves nothing.</Txt>
        </CaseEditorSheet>
      )}
      <InfoSheet title="View details">
        <Txt>Details open over the current page. Tap Done to return to the same place.</Txt>
      </InfoSheet>
      <Card>
        <Txt>A plain card.</Txt>
      </Card>
      <Card tone="blue">
        <Txt>A card with a section tone.</Txt>
      </Card>
      <Panel title="Panel" subtitle="With an icon, a tone and a subtitle" tone="teal" icon="book">
        <Txt>Panel content.</Txt>
      </Panel>
      <Accordion title="Accordion">
        <Txt>Hidden until opened.</Txt>
      </Accordion>
      <Grid>
        <Tile title="Tile" subtitle="A tappable tile" icon="layers" tone="purple" onPress={noop} />
        <Tile title="Anticoagulation" subtitle="A long single word steps down" icon="drop" tone="rose" onPress={noop} />
      </Grid>

      <Heading>Status</Heading>
      <Progress label="Progress" value={3} total={5} />
      <Progress label="Complete" value={5} total={5} tone="green" />
      <Result label="Result" value="3 of 5" detail="A result card's detail line." />
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {(Object.keys(symbols) as SymbolName[]).map((icon, i) => (
          <IconBox key={icon} icon={icon} tone={tones[i % tones.length]} small />
        ))}
      </View>
    </Screen>
  );
}
