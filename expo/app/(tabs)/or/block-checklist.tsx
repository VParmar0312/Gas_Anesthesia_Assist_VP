import React, { useState } from "react";
import { useCaseRouter } from "../../../features/case/usePageCase";
import {
  Screen,
  Txt,
  Heading,
  Check,
  Choice,
  Field,
  AsyncButton,
  Button,
  Card,
  Notice,
} from "../../../components/ui";
import { Panel } from "../../../components/ui/clinical";
import {
  blockChecklist,
  blockNames,
  blockNoteText,
  GUIDANCE,
  SIDES,
} from "../../../content/blockChecklist";
import { localProducts } from "../../../utils/localAnesthetic";
import { exportText } from "../../../services/export";

/**
 * H-34: pre-block checklist and block note. State lives only on this screen (nothing is stored), and the note has no
 * field for patient details (D-07).
 */
export default function BlockChecklist() {
  const router = useCaseRouter();
  const [checked, setChecked] = useState<string[]>([]);
  const [block, setBlock] = useState(""),
    [side, setSide] = useState(""),
    [agent, setAgent] = useState(""),
    [percent, setPercent] = useState(""),
    [volumeMl, setVolumeMl] = useState(""),
    [guidance, setGuidance] = useState(""),
    [catheter, setCatheter] = useState("");
  const [note, setNote] = useState(""),
    [failure, setFailure] = useState("");
  const toggle = (id: string) =>
    setChecked((c) =>
      c.includes(id) ? c.filter((x) => x !== id) : [...c, id],
    );
  const build = () =>
    blockNoteText({
      block,
      side,
      agent,
      percent,
      volumeMl,
      guidance,
      catheter,
      checked,
    });
  return (
    <Screen
      title="Pre-block checklist"
      subtitle="Nothing on this screen is saved. Do not enter patient details."
      back
    >
      <Card>
        <Txt bold>
          {checked.length} of {blockChecklist.length} confirmed
        </Txt>
        <Txt muted role="secondary">
          Barash 9e ch 36; M&M 7e ch 46.
        </Txt>
      </Card>
      {(["Before", "During", "After"] as const).map((stage) => (
        <Panel key={stage} title={stage} icon="check">
          {blockChecklist
            .filter((i) => i.stage === stage)
            .map((i) => (
              <Check
                key={i.id}
                label={i.label}
                checked={checked.includes(i.id)}
                onPress={() => toggle(i.id)}
              />
            ))}
        </Panel>
      ))}
      <Button
        title="Check the dose: nerve block volume planner"
        subtle
        onPress={() =>
          router.push({ pathname: "/tool/[id]", params: { id: "block-plan" } })
        }
      />
      <Heading>Block note</Heading>
      <Choice
        label="Block"
        options={blockNames}
        value={block}
        onChange={setBlock}
      />
      <Choice label="Side" options={SIDES} value={side} onChange={setSide} />
      <Choice
        label="Local anesthetic"
        options={Object.keys(localProducts)}
        value={agent}
        onChange={setAgent}
      />
      <Field
        label="Concentration"
        unit="% w/v"
        keyboard="decimal-pad"
        value={percent}
        onChange={setPercent}
      />
      <Field
        label="Volume"
        unit="mL"
        keyboard="decimal-pad"
        value={volumeMl}
        onChange={setVolumeMl}
      />
      <Choice
        label="Guidance"
        options={GUIDANCE}
        value={guidance}
        onChange={setGuidance}
      />
      <Choice
        label="Catheter"
        options={["No", "Yes"]}
        value={catheter}
        onChange={setCatheter}
      />
      {failure && <Notice error>{failure}</Notice>}
      <AsyncButton
        title="Write the note"
        action={async () => {
          setFailure("");
          try {
            setNote(build());
          } catch (e) {
            setNote("");
            setFailure((e as Error).message);
          }
        }}
      />
      {!!note && (
        <Card>
          <Txt>{note}</Txt>
        </Card>
      )}
      {!!note && (
        <AsyncButton
          title="Share or save the note"
          action={async () => {
            await exportText("block-note.txt", note, "text/plain");
          }}
        />
      )}
    </Screen>
  );
}
