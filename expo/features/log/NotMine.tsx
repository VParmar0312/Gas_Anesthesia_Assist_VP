/**
 * S-244: "Not my case" on each case of the wrap-up and of the batch, its Undo, the titles the batch logs, and the ACGME
 * rule for a case two residents did.
 */
import React, { useEffect } from "react";
import { useWindowDimensions, View } from "react-native";
import { useIsFocused } from "expo-router";
import { Button, MessageFooter, MotionLeave, RowGroup, Toast, Txt } from "../../components/ui";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { usePagedCount } from "../../components/ui/usePagedCount";
import { rules } from "../../content/acgme/rules";
import { caseDiff, caseName } from "../../content/caseName";
import type { GasCase } from "../../content/caseWorkspace";
import { shortMessage, useToastFit } from "../useToastFit";
import { useToastStays } from "../useToastLife";
import { bringBack, closeNotMine, leaveSoon, takeOut, useNotMine } from "./useNotMine";

export function NotMineButton({ id, name, disabled, onDone }: { id: string; name: string; disabled?: boolean; onDone?: () => void }) {
  const stays = useToastStays();
  return (
    <View style={{ alignItems: "flex-start", maxWidth: "100%" }}>
      <Button
        title="Not my case"
        subtle
        plain
        disabled={disabled}
        label={`Not my case: ${name}`}
        hint="Takes it off the cases to log. Its preparation stays in Plan."
        onPress={() => void takeOut(id, stays).then((done) => done && onDone?.())}
      />
    </View>
  );
}

/**
 * Undo, on the tab in front only, so it is said once. It names no case (B-14b), nor reads as said of the case on screen.
 * It belongs in a footer, so it is in view wherever in the list the tap was. `pinned`: it is the screen's whole footer.
 * At the accessibility sizes it is one short line, a refusal included, or it would cover the screen and the footer's
 * button; VoiceOver still says it whole. `or`: in the footer of the case on the OR tab, where the text size alone does not
 * keep it, it is one message at every size and leaves the Crisis row whole, as the case page's own there (D-74,
 * features/useToastFit.ts); that page draws the newer of its own message and this one, never both (usePageState.ts).
 * `atOnce` (S-888, 23): everywhere on the OR tab a new one is there in one frame, in the place of the last: no fade, and no key
 * of its own. Its 6 s begin again (useNotMine.ts), it is said again and its Undo is a new control (`turn`).
 */
export function NotMineUndo({ pinned, or = false, atOnce = or }: { pinned?: boolean; or?: boolean; atOnce?: boolean }) {
  const { ids, failed } = useNotMine();
  const inFront = useIsFocused();
  const window = useWindowDimensions();
  const large = or ? shortMessage(window) : window.fontScale >= ACCESSIBILITY_SCALE;
  const kept = useToastStays();
  const stays = useToastStays(or);
  useEffect(() => {
    if (inFront && kept && !stays) leaveSoon();
  }, [inFront, kept, stays, ids]);
  const [said, more] =
    ids.length > 1 ? [`${ids.length} cases taken off.`, "Undo brings back the last one."] : ["1 case taken off.", "Its preparation stays in Plan."];
  const whole = `${said} ${more}`;
  const line = large ? (failed ? "Not saved. Try again." : said) : failed || whole;
  const fit = useToastFit(line, ids.length ? "Undo" : undefined, !!failed || stays, or);
  const undo = ids.length ? () => void bringBack(stays) : undefined;
  const last = ids.at(-1);
  const key = atOnce ? "one" : last;
  const toasts = !inFront || !(failed || ids.length) ? null : large || or ? (
    <Toast key={key} atOnce={atOnce} turn={last} message={line} spoken={failed || whole} onUndo={undo} onClose={failed || stays ? () => closeNotMine("both") : undefined} maxScale={fit} />
  ) : (
    <>
      {failed ? <Toast atOnce={atOnce} message={failed} onClose={() => closeNotMine("failed")} /> : null}
      {undo ? <Toast key={key} atOnce={atOnce} turn={last} message={whole} onUndo={undo} onClose={stays ? () => closeNotMine("undo") : undefined} /> : null}
    </>
  );
  if (pinned) return <MessageFooter>{toasts}</MessageFooter>;
  // Beside the case's own message on the OR tab it goes at once, so two are never there over the Crisis row (D-74).
  return or ? toasts : <MotionLeave>{toasts}</MotionLeave>;
}

/** The cases the batch under it logs, three at first; its button counts them all. S-242: named as everywhere, and with the
 * attending where another open case has the name, so the right one of the two is taken off. */
export function BatchTitles({ rows, cases, today }: { rows: GasCase[]; cases: GasCase[]; today: string }) {
  const [shown, more] = usePagedCount(today, 3);
  return (
    <>
      <RowGroup>
        {rows.slice(0, shown).map((c) => {
          const name = caseName(c, cases, today);
          return (
            <View key={c.id} style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", paddingLeft: 16 }}>
              <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: "50%", paddingVertical: 8 }}>
                <Txt>{name}</Txt>
                {caseDiff(c, cases) && c.draft.attending ? <Txt muted role="secondary">{c.draft.attending}</Txt> : null}
              </View>
              <NotMineButton id={c.id} name={name} />
            </View>
          );
        })}
      </RowGroup>
      {rows.length > shown ? (
        <Button subtle title={`Show more cases (${shown} of ${rows.length} shown)`} onPress={more} />
      ) : null}
    </>
  );
}

const shared = rules.countingRules.find((r) => r.id === "two-residents");

/** The rule as rules.v1.json has it, with its source; the file's own note of where that is kept is left out. */
export function SharedCaseRule() {
  return shared ? (
    <Txt muted role="secondary">
      {`${shared.text} Source: ${rules.countingRulesSource.replace(/ \(ops\/.*\)$/, "")}.`}
    </Txt>
  ) : null;
}
