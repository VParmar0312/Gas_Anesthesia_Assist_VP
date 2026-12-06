/**
 * M-07, M-08: the case checklist on a setup page. Curated checklists cite each item and list where the sources
 * differ; others are built from the setup's own Jaffe text. Ticks last only while the page is open (no case data).
 */
import React, { useState } from "react";
import { Check, Heading, Txt } from "../components/ui";
import { Panel } from "../components/ui/clinical";
import { CaseChecklist, citeList } from "../content/caseChecklists";

export default function CaseChecklistView({ list }: { list: CaseChecklist }) {
  const [done, setDone] = useState<string[]>([]);
  const total = list.phases.reduce((n, p) => n + p.items.length, 0);
  const toggle = (k: string) =>
    setDone((v) => (v.includes(k) ? v.filter((x) => x !== k) : [...v, k]));
  return (
    <>
      <Heading>{`Case checklist (${done.length}/${total})`}</Heading>
      <Txt muted size={13}>
        {list.curated
          ? "Written for this case from several textbooks read together; each item shows its sources. Ticks last only while this page is open."
          : `Built from this case's setup (${citeList(list.phases[0]?.items[0]?.sources ?? [])}). Ticks last only while this page is open.`}
      </Txt>
      {list.phases.map((p) => (
        <Panel key={p.phase} title={p.phase} tone="teal" icon="check">
          {p.items.map((it, i) => {
            const k = `${p.phase}|${i}`;
            return (
              <React.Fragment key={k}>
                <Check
                  label={it.text}
                  checked={done.includes(k)}
                  onPress={() => toggle(k)}
                />
                {list.curated ? (
                  <Txt muted size={12}>
                    {citeList(it.sources)}
                  </Txt>
                ) : null}
              </React.Fragment>
            );
          })}
        </Panel>
      ))}
      {list.differences.length ? (
        <Panel title="Where the sources differ" tone="amber" icon="book">
          {list.differences.map((d) => (
            <React.Fragment key={d.topic}>
              <Txt bold>{d.topic}</Txt>
              <Txt size={14}>{d.detail}</Txt>
            </React.Fragment>
          ))}
        </Panel>
      ) : null}
    </>
  );
}
