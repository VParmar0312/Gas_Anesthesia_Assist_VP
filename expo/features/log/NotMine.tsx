/**
 * S-244: "Not my case" on each case of the wrap-up and of the batch, its Undo, the titles the batch logs, and the ACGME
 * rule for a case two residents did.
 */
import React from "react";
import { useWindowDimensions, View } from "react-native";
import { useIsFocused } from "expo-router";
import { Button, RowGroup, ScreenFooter, Toast, Txt } from "../../components/ui";
import { ACCESSIBILITY_SCALE } from "../../components/ui/Row";
import { usePagedCount } from "../../components/ui/usePagedCount";
import { rules } from "../../content/acgme/rules";
import { caseDiff, caseName } from "../../content/caseName";
import type { GasCase } from "../../content/caseWorkspace";
import { bringBack, takeOut, useNotMine } from "./useNotMine";

export function NotMineButton({ id, name, disabled, onDone }: { id: string; name: string; disabled?: boolean; onDone?: () => void }) {
  return (
    <View style={{ alignItems: "flex-start", maxWidth: "100%" }}>
      <Button
        title="Not my case"
        subtle
        plain
        disabled={disabled}
        label={`Not my case: ${name}`}
        hint="Takes it off the cases to log. Its preparation stays in Plan."
        onPress={() => void takeOut(id).then((done) => done && onDone?.())}
      />
    </View>
  );
}

/**
 * Undo, on the tab in front only, so it is said once. It names no case (B-14b), nor reads as said of the case on screen.
 * It belongs in a footer, so it is in view wherever in the list the tap was. `pinned`: it is the screen's whole footer.
 * At the accessibility sizes it is one short line, a refusal included, or it would cover the screen and the footer's
 * button; VoiceOver still says it whole.
 */
export function NotMineUndo({ pinned }: { pinned?: boolean }) {
  const { ids, failed } = useNotMine();
  const inFront = useIsFocused();
  const large = useWindowDimensions().fontScale >= ACCESSIBILITY_SCALE;
  if (!inFront || !(failed || ids.length)) return null;
  const [said, more] =
    ids.length > 1 ? [`${ids.length} cases taken off.`, "Undo brings back the last one."] : ["1 case taken off.", "Its preparation stays in Plan."];
  const undo = ids.length ? () => void bringBack() : undefined;
  const whole = `${said} ${more}`;
  const toasts = large ? (
    <Toast key={ids.at(-1)} message={failed ? "Not saved. Try again." : said} spoken={failed || whole} onUndo={undo} />
  ) : (
    <>
      {failed ? <Toast message={failed} /> : null}
      {undo ? <Toast key={ids.at(-1)} message={whole} onUndo={undo} /> : null}
    </>
  );
  return pinned ? <ScreenFooter>{toasts}</ScreenFooter> : toasts;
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
