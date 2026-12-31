/**
 * S-004 (spec 05 §5): a calculator's inputs, result, formula and sources, without its screen, so the same panel is the
 * /tool/[id] page and the half sheet a case page opens in place ("the resident never leaves the case").
 * U4.6 (S-090): a tool with no confirm step shows its result as the inputs change, with no Calculate (content/toolLive.ts);
 * a tool with a confirm tick keeps its tick and its Calculate exactly as before. On the page (`pin`) the result's hero,
 * at most one short row and the source are pinned in the screen's footer (capped at 40% of the window above the
 * keyboard) and every other row shows in full under the inputs; in the case sheet the result sits under the last
 * input. One source line under the result (D-86); the formula is always shown (D-14); opened from a case, the result
 * can go into that case's notes.
 */
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ComponentRef,
} from "react";
import {
  AccessibilityInfo,
  Platform,
  Text,
  View,
  useWindowDimensions,
  type TextInput,
  type TextStyle,
} from "react-native";
import { ScrollView } from "../components/ui/ScrollView";
import { toolDefinitions, calculateTool } from "../content/tools";
import {
  capUnder,
  fieldTitle,
  fitsOneLine,
  heroParts,
  heroPieces,
  optionLabelCap,
  heroShape,
  resultSpeaker,
  RESULT_BELOW,
  isLive,
  keepRatios,
  keepUnits,
  liveOutcome,
  NO_BREAK_SPACE,
  messageWithUnit,
  shownFieldUnit,
  splitResult,
  spokenResult,
  trayFitCap,
  trayMaxHeight,
  trayRowShare,
  trayTopSize,
  trayValueCap,
  wordFitCap,
  FIT_MIN_SCALE,
  toolNoteLine,
  toolSourceLine,
  LONG_RESULT,
  TRAY_MORE_LINE,
  type FitPiece,
  type ToolRow,
} from "../content/toolLive";
import {
  Txt,
  Field,
  Choice,
  Check,
  Button,
  Notice,
  Card,
  CitationPanel,
  ScreenFooter,
  useRevealInScreen,
  useScreenPlace,
  useRoleStyle,
  useTheme,
} from "../components/ui";
import { CautionGlyph } from "../components/ui/Card";
import { ACCESSIBILITY_SCALE } from "../components/ui/Row";
import { largeContent } from "../components/ui/Txt";
import { useKeyboardHeight } from "./KeyboardDone";
import { AX1, roleCaps, typeScale } from "../constants/theme";
import { AddToCase } from "./case/AddToCase";
import { ResultToNotes } from "./case/DoseToNotes";
import { clearShared, firstOffered, share, shareLeft, typedNow, type Typed } from "../content/sharedValues";
import { SharedValueChip, useSharedValues } from "./SharedValueChips";
import type { HeldAnswers, useHeldAnswers } from "./useHeldAnswers";
/**
 * S-682: on the tool's page a long list folds to the option chosen, so the next input is near. The options above it go with
 * the fold, so the page then goes to the set just answered. In a sheet every option stays: only a page has a place to go to.
 */
function ToolChoice({ fold, ...props }: ComponentProps<typeof Choice> & { fold: boolean }) {
  const [open, setOpen] = useState(false);
  const place = useScreenPlace();
  const box = useRef<ComponentRef<typeof View>>(null);
  const picked = useRef(false);
  useEffect(() => {
    if (!picked.current) return;
    picked.current = false;
    place.toTop(box.current);
  });
  return (
    <View ref={box}>
      <Choice
        {...props}
        onChange={(v) => {
          picked.current = fold;
          setOpen(false);
          props.onChange(v);
        }}
        onOpen={fold && props.value && !open ? () => setOpen(true) : undefined}
      />
    </View>
  );
}

/** "Yes"/"No" read in a sentence; a class ("III") keeps its case. */
const spoken = (v: string) => (/^(yes|no)$/i.test(v) ? v.toLowerCase() : v);

export function ToolPanel({
  id,
  prefill,
  answered,
  pin = false,
  caseId,
  held,
}: {
  id: string;
  prefill: Record<string, string>;
  answered: Record<string, string>;
  /** U4.6: pin the result in the screen's footer (the /tool page). Never in the case sheet, whose page owns its footer. */
  pin?: boolean;
  /** U4.6: the case the tool was opened from; its result can then go into that case's notes. */
  caseId?: string;
  /** S-415: in a sheet over a case, the page's useHeldAnswers, so the answers outlive the sheet. */
  held?: ReturnType<typeof useHeldAnswers>;
}) {
  const tool = toolDefinitions.find((t) => t.id === id);
  const [start] = useState<Record<string, string>>(() => ({
      ...prefill,
      ...answered,
    })),
    own = useState<HeldAnswers>(null),
    [changed, setValues] = held ?? own,
    [confirmed, setConfirmed] = useState(false),
    [error, setError] = useState(""),
    [results, setResults] = useState<ToolRow[]>([]),
    // U4.6: the field being typed in; a live result's message waits until it is left (no red while typing).
    // S-225: with its last keystroke, for the value kept when it is left.
    [editing, setEditing] = useState<({ id: string } & Typed) | null>(null),
    // U4.6 fix: the field that has focus (the keyboard is up on a phone), or null.
    [focusedId, setFocusedId] = useState<string | null>(null);
  const values = changed ?? start;
  const focused = focusedId !== null;
  // U4.6 fix 8 (accessibility): on the page, the field being typed in is kept whole between the bar and the tray, which
  // sits above the keyboard (Screen's reveal), as the keyboard comes up and as the tray grows.
  const inputs = useRef<Record<string, ComponentRef<typeof TextInput> | null>>({});
  const reveal = useRevealInScreen();
  // S-761: a choice just answered (keepInView) is let go soon after, or a later change of the tray or the keyboard would
  // scroll the page back to it.
  const letGo = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(letGo.current), []);
  useEffect(() => {
    if (!pin || !focusedId) return;
    clearTimeout(letGo.current);
    reveal(inputs.current[focusedId] ?? null);
    return () => reveal(null);
  }, [focusedId, pin, reveal]);
  // S-251: the choice just answered too, as the answer can make the tray grow over it. Of a set of options taller than 40%
  // of the window only the tapped one is (S-742): moving the set could take it out of view.
  const choices = useRef<Record<string, ComponentRef<typeof View> | null>>({});
  const chips = useRef<Record<string, ComponentRef<typeof View> | null>>({});
  const { height } = useWindowDimensions();
  const keepInView = (key: string, value: string) => {
    if (!pin || !choices.current[key]) return;
    clearTimeout(letGo.current);
    letGo.current = setTimeout(() => reveal(null), 500);
    reveal({
      measureInWindow: (at) =>
        choices.current[key]?.measureInWindow((x, y, w, h) =>
          h <= height * 0.4 ? at(x, y, w, h) : chips.current[`${key}: ${value}`]?.measureInWindow(at),
        ),
    });
  };
  const live = useMemo(
    () => (tool && isLive(tool) ? liveOutcome(tool, values) : null),
    [tool, values],
  );
  // S-422: accessibilityLiveRegion (below) speaks on Android and the web only, so iOS says the result itself.
  const heard = tool ? spokenResult(live ? (live.results ?? []) : results, tool.id) : "";
  const [speaker] = useState(() =>
    resultSpeaker((text) => AccessibilityInfo.announceForAccessibility(text)),
  );
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    speaker.inputs(heard);
    return speaker.stop;
  }, [speaker, heard, values]);
  // U4.8 (S-092, D-108): with "Offer these values in other tools" on, a weight, height, age or sex typed here is
  // kept in memory and offered in other calculators as a chip; never filled unasked. A confirm tool neither gives nor
  // takes one.
  const shareOn = useSharedValues();
  if (!tool) return <Txt>Check the link or search the library.</Txt>;
  // U4.8 fix (hierarchy): the first chip row carries the one "Clear shared values" link.
  const clearRow = firstOffered(shareOn, tool, values);
  // Every change ends editing (a choice, a chip's fill); a keystroke starts it again (S-225).
  const change = (key: string, value: string) => {
    setEditing(null);
    setValues((v) => ({ ...(v ?? start), [key]: value }));
    keepInView(key, value);
    setResults([]);
    setError("");
    setConfirmed(false);
  };
  const shown: ToolRow[] = live ? (live.results ?? []) : results;
  // U4.6 fix (copy): an out-of-range message names its unit; calculateTool's own message is unchanged.
  const withUnit = (m: string) => (m ? messageWithUnit(tool, values, m) : m);
  const message = withUnit(
    live ? (live.results || !live.complete || editing ? "" : live.error) : error,
  );
  const partial = live && !live.results && !message;
  // U4.6 review (copy): a live tool has no Calculate step; its result shows as soon as the inputs are in.
  const beforeUse = live ? "before you use the result" : "before you calculate";
  const block =
    shown.length || message || partial ? (
      <ToolResults
        rows={shown}
        error={message}
        partial={
          partial
            ? editing && live?.complete && live.error
              ? withUnit(live.error)
              : tool.fields.length
                ? "Enter each value; the result shows here."
                : "Answer each one; the result shows here."
            : ""
        }
        source={shown.length ? toolSourceLine(tool) : ""}
        toolId={tool.id}
        pin={pin}
        typing={focused}
        notes={
          shown.length && caseId ? (
            <ResultToNotes
              line={toolNoteLine(tool, values, shown)}
              caseId={caseId}
            />
          ) : null
        }
      />
    ) : null;
  return (
    <>
      <Notice caution>{tool.scope}</Notice>
      {Object.keys(prefill).length ? (
        <Notice caution>
          {`From the case: ${tool.fields
            .filter((f) => prefill[f.id])
            .map((f) => `${f.label.toLowerCase()} ${prefill[f.id]} ${f.unit}`)
            .join(", ")}. Check against the chart ${beforeUse}.`}
        </Notice>
      ) : null}
      {Object.keys(answered).length ? (
        <Notice caution>
          {`From the case: ${tool.choices
            ?.filter((c) => answered[c.id])
            .map((c) => `${c.label}: ${spoken(answered[c.id])}`)
            .join(
              "; ",
            )}. Check each against the chart and answer the rest ${beforeUse}.`}
        </Notice>
      ) : null}
      {tool.choices?.map((c) => (
        <React.Fragment key={c.id}>
          <View
            ref={(node) => {
              choices.current[c.id] = node;
            }}
          >
            <ToolChoice
              fold={pin && c.values.length > 6}
              label={c.label}
              value={values[c.id] ?? c.initial ?? ""}
              onChange={(v) => {
                change(c.id, v);
                if (shareOn) share(tool, c.id, v);
              }}
              options={c.values}
              optionBox={(option, box) => {
                chips.current[`${c.id}: ${option}`] = box;
              }}
              list={c.values.length > 6}
              // U4.6 fix 7 (typography): the label grows only while its longest word still fits the chip, so it wraps
              // between words, never inside one.
              labelCap={(row, size) => optionLabelCap(c.values, row, size)}
              // U4.6 fix 8: the choice's own label by the same rule.
              titleCap={(row, size) => wordFitCap([c.label], row, size)}
            />
          </View>
          <SharedValueChip
            on={shareOn}
            tool={tool}
            id={c.id}
            current={values[c.id] ?? c.initial ?? ""}
            fill={(v) => change(c.id, v)}
            clear={clearRow === c.id}
          />
        </React.Fragment>
      ))}
      {tool.fields.map((f) => {
        // U4.6 fix 8 (copy): the unit chosen in place of a placeholder ("see direction"), one parenthetical only.
        const unit = shownFieldUnit(tool, f, values);
        const title = fieldTitle(f.label, unit);
        return (
          <React.Fragment key={f.id}>
            <Field
              label={f.label}
              unit={unit || undefined}
              title={title}
              // U4.6 fix 8 (typography): the label wraps only between words, as the option labels do.
              labelCap={(width, size) => wordFitCap([title], width, size)}
              inputRef={(node) => {
                inputs.current[f.id] = node;
              }}
              keyboard="decimal-pad"
              value={values[f.id] ?? ""}
              onChange={(v) => {
                change(f.id, v);
                // S-761: a choice answered meanwhile took the field's place as what stays in view.
                if (pin && focusedId === f.id) {
                  clearTimeout(letGo.current);
                  reveal(inputs.current[f.id] ?? null);
                }
                setEditing({ id: f.id, ...typedNow() });
                // U4.8 fix (backspace): what the field held before, so a deletion's fragment is never kept.
                if (shareOn) share(tool, f.id, v, Date.now(), values[f.id] ?? "");
              }}
              onFocus={() => setFocusedId(f.id)}
              onBlur={() => {
                setEditing(null);
                setFocusedId(null);
                // U4.8 fix (backspace): leaving a field typed in (blur, the Done key) keeps what it holds, if valid,
                // as of its last keystroke, and only if nothing was cleared since (S-225).
                // `editing` is still this render's value here: the field was typed in since it took focus.
                if (shareOn && editing?.id === f.id) shareLeft(tool, f.id, values[f.id] ?? "", editing);
              }}
            />
            <SharedValueChip
              on={shareOn}
              tool={tool}
              id={f.id}
              current={values[f.id] ?? ""}
              fill={(v) => change(f.id, v)}
              clear={clearRow === f.id}
            />
          </React.Fragment>
        );
      })}
      {tool.confirm && (
        <Check
          label={tool.confirm}
          checked={confirmed}
          onPress={() => {
            setConfirmed(!confirmed);
            setResults([]);
          }}
        />
      )}
      {tool.confirm && (
        <Button
          title="Calculate"
          onPress={() => {
            try {
              setResults(calculateTool(tool, values, confirmed));
              setError("");
            } catch (e) {
              setResults([]);
              setError((e as Error).message);
            }
          }}
        />
      )}
      {block}
      {/* U4.6 fix 7 (hierarchy): a plain text button, so the result's own action is the one focal control. */}
      <Button
        title="Reset inputs"
        plain
        onPress={() => {
          setValues({});
          setResults([]);
          setError("");
          setConfirmed(false);
          clearTimeout(letGo.current);
          reveal(null);
          setEditing(null);
          // U4.8 (D-108): Reset also forgets every value kept for other tools.
          clearShared();
        }}
      />
      {/* U4.6 (D-14): every formula shown, not folded. */}
      <View style={{ gap: 8 }}>
        <Txt bold>Formula & assumptions</Txt>
        <Txt>{tool.formula}</Txt>
        <Txt muted>
          Displayed results are rounded for readability. Verify precision for
          the intended use.
        </Txt>
      </View>
      {/* U4.6 fix 7 (copy): opened from a case, the page's Add to case names what it attaches (a link to this tool),
          so it reads unlike "Add result to notes". Fix 9: it links to that same case (caseId), not the current one. */}
      {caseId ? (
        <AddToCase
          entry={{ id: tool.id, title: tool.title, kind: "tool" }}
          caseId={caseId}
          title="Link this tool to case"
        />
      ) : (
        <AddToCase entry={{ id: tool.id, title: tool.title, kind: "tool" }} />
      )}
      {/* U4.6 fix 7 (native feel): Sources is a disclosure row (the word and a chevron; an SF Symbol on iOS). */}
      <CitationPanel ids={tool.sources} row />
    </>
  );
}

/**
 * U4.6 fix (typography): the hero's number never breaks inside itself (it has no space to break at). Its unit and a
 * pinned row's value stay on its line only when they fit there whole.
 * U4.6 fix (iOS fit, review): iOS shrinks a one-line Text to at most 60% (minimumFontScale) and then cuts its end with
 * an ellipsis, which at accessibility sizes lost "2 units" from teg-liver's lead, the threshold from mtp-tally's ratio
 * and "/min" from a drip rate. So a value is put on one line only when fitsOneLine (content/toolLive.ts) says it fits
 * the measured room shrunk to FIT_MIN_SCALE. Otherwise it has no line cap and wraps at its spaces, and every character
 * is shown. Display only: the digits are calculateTool's.
 */
const IOS_ONE_LINE_FIT = {
  numberOfLines: 1,
  adjustsFontSizeToFit: true,
  minimumFontScale: FIT_MIN_SCALE,
} as const;
const WEB_NO_WRAP = { whiteSpace: "nowrap" } as unknown as TextStyle;
function oneLineFit(
  pieces: FitPiece[],
  room: number,
): { props: Partial<typeof IOS_ONE_LINE_FIT>; style: TextStyle } {
  const one = fitsOneLine(pieces, room);
  if (Platform.OS === "ios") return { props: one ? IOS_ONE_LINE_FIT : {}, style: {} };
  // The web takes the same decision, so its export (the automated gate) lays a value out as iOS does; it cannot
  // shrink, and the text-size emulations shrink a one-line value as iOS would. On the web fontScale is 1, where every
  // value fits whole.
  if (Platform.OS === "web") return { props: {}, style: one ? WEB_NO_WRAP : {} };
  return { props: {}, style: {} };
}

/**
 * U4.6: the result. The first row is the hero at title1 only when the tool is on HERO_TOOLS (its first row is its
 * answer) and the value is a plain number with at most HERO_MAX_DIGITS significant digits (splitResult); otherwise the
 * short answer row (ANSWER_ROW: local-max's "Lower of the two", opioid-convert's dose after the reduction; else the
 * first row) is a labelled body-size row in its place, so a step on the way (local-max's "By weight") or unrounded
 * digits ("24.2215 kg/m²") are never the focal element.
 * On the page (`pin`) the tray in the screen's footer holds the hero (or that answer row), at most one other short row
 * and the source line (D-86); at accessibility text sizes (U4.6 fix 7) every short row and the source, keyboard up or
 * not, each row with its label (while a field has focus the hero's label takes the label role's cap). Never a number
 * without its label or its unit: a hero whose number and unit do not fit one line is the labelled body-size lead
 * (splitResult, heroFits). The tray is capped at 40% of the window's height less the keyboard (trayMaxHeight), so the
 * field being typed in stays in view; past the cap the tray scrolls within itself with a fade over its bottom edge
 * while more is below (TrayEdge). At accessibility sizes a "More below" line at the tray's foot says so instead (S-207),
 * and the tray goes back to its top whenever what it holds changes, so it never opens mid-label.
 * Every other row is shown in full under the inputs, never behind a fold (rule 14). In the case sheet everything sits in
 * one card.
 */
function ToolResults({
  rows,
  error,
  partial: waiting,
  source,
  toolId,
  pin,
  typing = false,
  notes,
}: {
  rows: ToolRow[];
  error: string;
  partial: string;
  source: string;
  /** The tool's id: only a HERO_TOOLS tool has a hero. */
  toolId: string;
  pin: boolean;
  /** A field has focus: at fontScale >= AX1 the pinned tray keeps only the hero with its label, or one line. */
  typing?: boolean;
  notes: React.ReactNode;
}) {
  const t = useTheme();
  const { fontScale, height, width } = useWindowDimensions();
  // The width the result's lines have (the tray's, or the card's in the case sheet), measured; 0 until laid out, and
  // an unmeasured width never puts a value on one line (oneLineFit).
  const [room, setRoom] = useState(0);
  // U4.6 fix 7: the tray's drawn height, its content's height and how far it is scrolled, for its visible edge.
  const [box, setBox] = useState(0);
  const [content, setContent] = useState(0);
  // S-207: the height of the tray's rows, without the space kept under them for the "More below" line.
  const [rowsHeight, setRowsHeight] = useState(0);
  const [scrolled, setScrolled] = useState(0);
  const measure = (e: {
    nativeEvent: { layout: { width: number; height: number } };
  }) => {
    setRoom(e.nativeEvent.layout.width);
    setBox(e.nativeEvent.layout.height);
  };
  // On the web the window's height is already the visual viewport's, which leaves the keyboard out (RN-web Dimensions).
  const keyboardHeight = useKeyboardHeight();
  const keyboard = Platform.OS === "web" ? 0 : keyboardHeight;
  const compact = pin && typing && fontScale >= AX1;
  const stackRows = fontScale >= AX1;
  // U4.6 fix 7: a hero whose number and unit do not fit one line is the labelled lead row (heroFits). Until the room is
  // measured, the window less the footer's 20 pt sides stands in for it.
  const fitRoom = room || Math.max(0, width - 40);
  const { hero, lead, pinned, inline } = splitResult(
    rows,
    toolId,
    pin ? fontScale : 1,
    fitRoom,
    fontScale,
  );
  // S-408: a tray with a result but nothing to pin says where the result is, so it is never an empty strip.
  const partial = waiting || (pin && rows.length && !hero && !pinned.length ? RESULT_BELOW : "");
  // U4.6 fix (accessibility): at accessibility sizes the tray is put back at its top whenever its content or the
  // compact state changes, so it never opens with the label cut or the number out of view.
  const tray = useRef<ComponentRef<typeof ScrollView>>(null);
  const axTray = pin && fontScale >= AX1;
  // U4.6 fix 8 (hierarchy): in the tray at accessibility sizes the answer (the hero, else the lead row) is the largest
  // text there. Its drawn size (trayTopSize, by the wide estimate, so it errs small) caps every other value, every label
  // and the source line (capUnder), so no row under it outranks it.
  // S-207: the answer is drawn at that size (answerCap), less when its row would be taller than the tray (trayFitCap),
  // and every other text at most 0.75 of it (trayRowShare).
  const answer = hero ?? lead;
  const topSize =
    axTray && answer ? trayTopSize(answer.value, !!hero, room, fontScale) : undefined;
  const trayCap = trayMaxHeight(height, keyboard);
  const trayView = trayCap - TRAY_MORE_LINE;
  const answerBase = hero ? typeScale.title1.size : typeScale.body.size;
  // S-400: the caution icon (20 pt at up to twice its size, and an 8 pt gap) beside a value over its maximum takes room.
  const valueRoom = (r: ToolRow) =>
    r.over && room ? room - 20 * Math.min(2, Math.max(1, fontScale)) - 8 : room;
  const answerCap =
    answer && topSize !== undefined
      ? trayFitCap(answer, !!hero, valueRoom(answer), trayView, topSize / answerBase)
      : undefined;
  const heroCap = hero && answerCap ? valueCapProps(answerCap) : {};
  const under = (base: number, own: number) =>
    answerCap === undefined
      ? undefined
      : capUnder(trayRowShare(toolId) * answerCap * answerBase, base, own);
  const labelStyle = useRoleStyle("label");
  const labelCap = under(labelStyle.fontSize ?? 12, LABEL_CAP);
  // A label in the tray at accessibility sizes: the label role (its cap, x2), or under the answer's size when smaller.
  const trayLabel = (text: string) =>
    labelCap !== undefined && labelCap < LABEL_CAP ? (
      <Text {...valueCapProps(labelCap)} {...largeContent(text)} style={{ ...labelStyle, color: t.muted }}>
        {text}
      </Text>
    ) : (
      <Txt muted role="label">
        {text}
      </Txt>
    );
  const toTop = (_width: number, contentHeight: number) => {
    setContent(contentHeight);
    if (axTray) tray.current?.scrollTo({ y: 0, animated: false });
  };
  const held = [compact, error, partial, ...rows.map((r) => r.value)].join("\n");
  useEffect(() => {
    if (axTray) tray.current?.scrollTo({ y: 0, animated: false });
  }, [held, axTray]);
  // U4.6 fix 7 (accessibility): past its cap the tray scrolls; while more is below, a fade over its bottom edge says
  // so (and iOS flashes the scroll bar when the overflow appears), so a row below the edge is never silently out of
  // view.
  const overflow = content > box + 1;
  const moreBelow = overflow && scrolled + box < content - 1;
  // S-207: while the rows are over the cap, that much space is kept under the last one, scrolled to the end or not, so
  // every row scrolls clear of the "More below" line and scrolling never resizes the tray.
  const moreLine = axTray && rowsHeight > trayCap;
  useEffect(() => {
    if (overflow && Platform.OS === "ios") tray.current?.flashScrollIndicators();
  }, [overflow, held]);
  const [before, number, unit, after] = hero
    ? heroParts(hero.value)
    : ["", "", "", ""];
  // Raw Text with no maxFontSizeMultiplier is drawn at its size times fontScale.
  const glued = before && !/\s$/.test(before) ? before : "";
  const heroFit = oneLineFit(hero ? heroPieces(hero.value, fontScale) : [], room);
  // `lead` (splitResult): the short answer row when it is not the hero (local-max's "Lower of the two", not its first
  // row) takes the hero's place in the tray, first, and its live region.
  const lighter: TextStyle = {
    color: t.text,
    fontSize: typeScale.title3.size,
    lineHeight: typeScale.title1.line,
    fontWeight: "400",
  };
  // The words and unit are read as part of the number (its accessibility label), so they are hidden on their own.
  const hidden = {
    accessibilityElementsHidden: true,
    importantForAccessibility: "no-hide-descendants",
    "aria-hidden": true,
  } as const;
  const top = hero ? (
    <View>
      {/* The label is always drawn, compact too, and read once, as part of the hero's accessibility label. In the tray at
          accessibility sizes (U4.6 fix 7: with the field left too, not only while compact) it takes the label role (its
          Dynamic Type cap, x2), so a two-line label never pushes the number below the tray's edge. */}
      <View {...hidden}>
        {axTray ? (
          trayLabel(hero.label)
        ) : (
          <Txt muted role="body">
            {hero.label}
          </Txt>
        )}
      </View>
      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "baseline",
          columnGap: 8,
        }}
      >
        {/* Words set off by a space are their own piece (a line may break there); glued ones stay with the number. */}
        {before.trim() && /\s$/.test(before) ? (
          <Text {...hidden} {...heroCap} style={lighter}>
            {before.trim()}
          </Text>
        ) : null}
        {/* Only the hero is a live region: typing announces one changing number, not every row. */}
        <Text
          selectable
          accessibilityLabel={`${hero.label}: ${hero.value}`}
          {...heroCap}
          {...heroFit.props}
          accessibilityLiveRegion="polite"
          style={{
            color: t.text,
            fontSize: typeScale.title1.size,
            lineHeight: typeScale.title1.line,
            fontWeight: "700",
            fontVariant: ["tabular-nums"],
            flexShrink: 1,
            ...heroFit.style,
          }}
        >
          {glued ? <Text style={lighter}>{glued}</Text> : null}
          {number}
          {/* The unit rides on the number's line: never a clinical number without its unit at any text size. */}
          {unit ? <Text style={lighter}>{unit}</Text> : null}
        </Text>
        {after.trim() ? (
          <Text {...hidden} {...heroCap} style={lighter}>
            {after.trim()}
          </Text>
        ) : null}
      </View>
    </View>
  ) : null;
  // In the tray (`inTray`) a row's value keeps its number and unit on one line. Its label is always drawn beside it.
  // Keyed by its place in the result: block-plan repeats a label.
  // U4.6 fix (typography): a plain number's unit ("300 mg", "24.2215 kg/m²") is set at weight 400 in the muted colour,
  // as the hero's is lighter than its number; the words after it ("(at or below 450)") at weight 400. A value that is
  // not one number and a unit (a range, a ratio, words) keeps one weight, so no number in it is set lighter.
  const shortValue = (value: string) => {
    // U4.6 fix 8: a number and its unit never break apart (keepUnits).
    if (!heroShape(value)) return keepUnits(value);
    const [before, number, unit, after] = heroParts(value);
    return (
      <>
        {before ? <Text style={rowLighter}>{before}</Text> : null}
        {number}
        {unit ? (
          <Text style={{ ...rowLighter, color: t.muted }}>
            {unit.replace(/^ /, NO_BREAK_SPACE)}
          </Text>
        ) : null}
        {after ? <Text style={rowLighter}>{after}</Text> : null}
      </>
    );
  };
  const shortRow = (r: ToolRow, inTray = false, room = valueRoom(r)) => {
    // U4.6 fix 7 (never a number without its unit in view): in the tray at accessibility sizes a value's number and
    // unit are capped (trayValueCap) to a scale at which they fit one line, so the unit never wraps below the tray's
    // edge while the number shows. The cap is maxFontSizeMultiplier on iOS and data-fscap on the web's emulation.
    const valueCap = inTray && axTray ? trayValueCap(r.value, room, fontScale) : undefined;
    // U4.6 fix 8 (hierarchy): every other tray value at or under the answer's drawn size.
    const sized =
      inTray && axTray && r !== lead
        ? under(typeScale.body.size, valueCap ?? fontScale)
        : valueCap;
    // S-207: and never so large that the row, its label and every line of its value, is taller than the tray.
    const cap = !(inTray && axTray)
      ? undefined
      : r === lead
        ? answerCap
        : trayFitCap(r, false, room, trayView, sized ?? fontScale);
    // There a value is on one line only when it fits at that size; otherwise it wraps, never shrunk under the other rows.
    const drawn = cap ? cap / FIT_MIN_SCALE : fontScale;
    const fit = oneLineFit(
      [{ text: r.value, size: typeScale.body.size * drawn }],
      room,
    );
    // S-207: there a ratio is never split across lines (trayFitCap counts its lines the same way).
    const shown = inTray && axTray ? keepRatios(r.value) : r.value;
    const value = (
      <Text
        selectable
        {...(inTray ? fit.props : {})}
        {...(cap ? valueCapProps(cap) : {})}
        {...(r === lead ? leadLive : {})}
        style={{
          color: r.over ? t.warning : t.text,
          fontSize: typeScale.body.size,
          lineHeight: typeScale.body.line,
          fontWeight: "600",
          fontVariant: ["tabular-nums"],
          ...(r.over ? { flexShrink: 1 } : {}),
          ...(inTray ? { flexShrink: 1, ...fit.style } : {}),
        }}
      >
        {shortValue(shown)}
      </Text>
    );
    return (
      <View
        key={rows.indexOf(r)}
        // U4.6 fix 8 (typography): at accessibility sizes every row puts its label above its value, so a short row
        // ("Absolute cap 300 mg") never sits label-left, value-right among stacked ones.
        style={
          stackRows
            ? { flexDirection: "column" }
            : {
                flexDirection: "row",
                flexWrap: "wrap",
                alignItems: "baseline",
                columnGap: 12,
              }
        }
      >
        <View style={stackRows ? null : { flexGrow: 1, flexShrink: 1 }}>
          {/* U4.6 fix (accessibility): in the tray at accessibility sizes the label takes the label role (its Dynamic Type
              cap, x2), as the compact hero's does, so a long answer label ("Lower of the two (absolute cap)") never
              pushes its value out of the tray's 40%. The label is still drawn beside or above its value. */}
          {inTray && axTray ? (
            trayLabel(r.label)
          ) : (
            <Txt muted role="body">
              {r.label}
            </Txt>
          )}
        </View>
        {/* S-400: a value past its limit is in the caution colour with the caution icon beside its words. */}
        {r.over ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View {...hidden}>
              <CautionGlyph />
            </View>
            {value}
          </View>
        ) : (
          value
        )}
      </View>
    );
  };
  const longRow = (r: ToolRow) => (
    <View key={rows.indexOf(r)}>
      <Txt muted role="body">
        {r.label}
      </Txt>
      <Text
        selectable
        style={{
          color: t.text,
          fontSize: typeScale.callout.size,
          lineHeight: typeScale.callout.line,
        }}
      >
        {r.value}
      </Text>
    </View>
  );
  // A row keeps its look wherever it sits: a short value beside its label, a sentence under it.
  const row = (r: ToolRow) =>
    r.value.length <= LONG_RESULT ? shortRow(r) : longRow(r);
  // Pinned rows are short by construction (splitResult).
  const trayRow = (r: ToolRow) => shortRow(r, true);
  const rest = inline.map(row);
  // U4.6 fix 7 (accessibility): in the tray at accessibility sizes the source line takes the label role's cap (x2), as
  // the row labels do, so the whole line fits the tray with the keyboard up (163 pt on an SE) instead of running past it.
  const sourceLine = source ? (
    axTray ? (
      <Text
        {...valueCapProps(under(typeScale.footnote.size, SOURCE_CAP) ?? SOURCE_CAP)}
        // C1.3: the capped source line is shown large on a long press with Larger Text on (iOS Large Content Viewer).
        {...largeContent(source)}
        style={{
          color: t.muted,
          fontSize: typeScale.footnote.size,
          lineHeight: typeScale.footnote.line,
        }}
      >
        {source}
      </Text>
    ) : (
      <Txt muted role="secondary">
        {source}
      </Txt>
    )
  ) : null;
  // C2.3: in the tray, whose height is capped, an error's mark is left out from the size at which it takes a line of its
  // own above the words: that line pushed the allowed range out of the tray.
  const marked = !(pin && fontScale >= ACCESSIBILITY_SCALE);
  // U4.6 fix 7 (states): in the tray at accessibility sizes the prompt takes the label role's cap, as a row's label
  // does, so it is at most two lines and never clipped.
  const status = (
    <>
      {partial ? (
        axTray ? (
          <Txt muted role="label">
            {partial}
          </Txt>
        ) : (
          <Txt muted>{partial}</Txt>
        )
      ) : null}
      {error && (
        <Notice error glyph={marked}>
          {error}
        </Notice>
      )}
    </>
  );
  if (!pin) {
    const body = (
      <View style={{ gap: 8 }} onLayout={measure}>
        {top}
        {rows.filter((r) => r !== hero).map(row)}
        {sourceLine}
        {status}
        {notes}
      </View>
    );
    return rows.length ? <Card tone="slate">{body}</Card> : body;
  }
  // With nothing short to pin (a result that is all sentences), the source line stays with the rows it names.
  const pinsResult = !!top || pinned.length > 0;
  return (
    <>
      <ScreenFooter>
        <View>
          <ScrollView
            style={{ maxHeight: trayMaxHeight(height, keyboard), flexGrow: 0 }}
            contentContainerStyle={{ gap: 4 }}
            onLayout={measure}
            bounces={false}
            ref={tray}
            onContentSizeChange={toTop}
            onScroll={(e) => setScrolled(e.nativeEvent.contentOffset.y)}
            scrollEventThrottle={32}
          >
            <View
              style={{ gap: 4 }}
              onLayout={(e) => setRowsHeight(e.nativeEvent.layout.height)}
            >
              {top}
              {/* Every pinned row with its label, keyboard up or not (U4.6 fix 7): the tray scrolls past its cap. */}
              {pinned.map(trayRow)}
              {pinsResult ? sourceLine : null}
              {status}
            </View>
            {/* S-207: with the 4 pt gap above it, the height of the "More below" line. */}
            {moreLine ? <View style={{ height: TRAY_MORE_LINE - 4 }} /> : null}
          </ScrollView>
          {moreBelow && !axTray ? <TrayEdge color={t.surface} /> : null}
          {moreBelow && moreLine ? <TrayMoreLine /> : null}
        </View>
      </ScreenFooter>
      {rest.length || notes || (!pinsResult && sourceLine) ? (
        <View style={{ gap: 8 }}>
          {rest}
          {pinsResult ? null : sourceLine}
          {notes}
        </View>
      ) : null}
    </>
  );
}

/**
 * U4.6 fix 7: the tray's bottom edge while more of it is below: the footer's ground fading in over 24 pt, drawn over
 * the last visible line and never taking a touch, so the cut-off line reads as "scroll for more" rather than the end.
 */
function TrayEdge({ color }: { color: string }) {
  return (
    <View
      testID="tray-more"
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 24 }}
    >
      {[0.15, 0.35, 0.6, 0.85].map((o) => (
        <View key={o} style={{ flex: 1, backgroundColor: color, opacity: o }} />
      ))}
    </View>
  );
}

/**
 * S-207: the one line at the tray's foot at accessibility sizes while more of it is below: an opaque strip with its own
 * edge, so the rows end above it. It lies over the scroll and takes no touch, so a drag that starts on it scrolls the
 * tray; the space kept under the last row lets every row scroll clear of it. VoiceOver reads the rows themselves.
 */
function TrayMoreLine() {
  const t = useTheme();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      aria-hidden
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: TRAY_MORE_LINE,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: t.surface,
        borderTopWidth: 1,
        borderColor: t.line,
      }}
    >
      <Text
        testID="tray-more-line"
        {...valueCapProps(1.5)}
        {...largeContent("More below")}
        style={{
          color: t.muted,
          fontSize: typeScale.caption.size,
          lineHeight: typeScale.caption.line,
          fontWeight: "600",
        }}
      >
        More below
      </Text>
    </View>
  );
}

/** U4.6 fix 7: the tray's source line cap at accessibility sizes, the label role's (constants/theme.ts roleCaps). */
const SOURCE_CAP = roleCaps.label ?? 2;
/** U4.6 fix 8: the label role's cap (x2), which a tray label keeps unless the answer is drawn smaller. */
const LABEL_CAP = roleCaps.label ?? 2;

/** U4.6 fix 7: a tray value's Dynamic Type cap: iOS reads maxFontSizeMultiplier, the web's emulation data-fscap. */
const valueCapProps = (cap: number) =>
  Platform.OS === "web"
    ? { maxFontSizeMultiplier: cap, dataSet: { fscap: String(cap) } }
    : { maxFontSizeMultiplier: cap };

/** A short row's unit and trailing words: the row's size, a lighter weight (U4.6 fix, typography). */
const rowLighter: TextStyle = { fontWeight: "400" };

/** The live region the lead (the short answer row when it is not the hero) carries: one changing number either way. */
const leadLive = { accessibilityLiveRegion: "polite" } as const;
