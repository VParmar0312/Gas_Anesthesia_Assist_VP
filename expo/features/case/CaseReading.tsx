import React, { useState } from "react";
import { useCaseRouter } from "./usePageCase";
import { Button, Txt } from "../../components/ui";
import { caseSetupIndex as caseSetups } from "../../content/caseSetupIndex";
import { caseCalculatorLinks } from "../../content/casePrep";
import { caseDrugs, caseReading } from "../../content/caseNow";
import { caseRiskScores } from "../../content/caseRisk";
import type { GasCase } from "../../content/caseWorkspace";
import { catalog } from "../../content/catalog";
import { procedurePrimer } from "../../content/setupEntries";
import { RelatedRow, RelatedRows } from "../Discovery";
import { Details } from "./Details";

/**
 * E-17: STOP-Bang, Apfel and RCRI with the answers the case states, each with the words it came from, and what is
 * still to ask. Nothing is scored here; the tool screen scores once every question is answered.
 */
export function CaseRiskScores({ c }: { c: GasCase }) {
  const router = useCaseRouter();
  const scores = caseRiskScores(c);
  if (!scores.length) return null;
  return (
    // S-053: collapsed to its title and count; the scores open on tap.
    <Details title={`Risk scores for this case (${scores.length})`}>
      {scores.map((s) => (
        <React.Fragment key={s.toolId}>
          <Txt muted role="body">
            {`${s.title}: ${Object.keys(s.answers).length} answered from the plan (${Object.values(
              s.answers,
            )
              .map(
                (a) =>
                  `${a.label}: ${/^(yes|no)$/i.test(a.value) ? a.value.toLowerCase() : a.value}, from “${a.evidence}”`,
              )
              .join(
                "; ",
              )}). Still to ask: ${s.missing.join("; ") || "nothing"}.`}
          </Txt>
          <Button
            subtle
            title={`Open ${s.title}`}
            onPress={() =>
              router.push({
                pathname: "/tool/[id]",
                // S-227: the tool's result goes to this case, not the current one.
                params: { id: s.toolId, ...s.params, caseId: c.id },
              })
            }
          />
        </React.Fragment>
      ))}
    </Details>
  );
}

/** W-06: calculators that take this case's weight or height, opened with them filled in. */
export function CaseCalculators({ c }: { c: GasCase }) {
  const router = useCaseRouter();
  // W-06, E-16: weight, height, sex, creatinine, hemoglobin and hematocrit from the case (content/casePrep.ts).
  const { links, evidence } = caseCalculatorLinks(c);
  return (
    <Details
      title={`Calculators for this case${links.length ? ` (${links.length})` : ""}`}
    >
      {links.length ? (
        <>
          <Txt muted role="body">
            {`From the plan: ${evidence.join(", ")}. Calculators that use these open with them filled in.`}
          </Txt>
          {links.map((l) => (
            <Button
              key={l.toolId}
              subtle
              title={l.title}
              onPress={() =>
                l.pathname
                  ? router.push({
                      pathname: l.pathname as never,
                      params: { ...l.params, caseId: c.id },
                    })
                  : router.push({
                      pathname: "/tool/[id]",
                      params: { id: l.toolId, ...l.params, caseId: c.id },
                    })
              }
            />
          ))}
        </>
      ) : (
        <Txt muted role="body">
          {
            "Add a weight (with kg or lb) or a height to the plan form’s patient note, and the calculators here open with it filled in."
          }
        </Txt>
      )}
    </Details>
  );
}

/** E-19 (J-K01): the setup's procedure at a glance, opened on tap so the setup text loads only when wanted (B-40). */
export function ProcedurePrimer({ id }: { id: string }) {
  const [open, setOpen] = useState(false);
  const title =
    caseSetups.find((x) => x.id === id)?.title.replace(/: case setup$/, "") ??
    "this procedure";
  const primer = open ? procedurePrimer(id) : undefined;
  return (
    <>
      <Button
        subtle
        title={
          open
            ? `Hide the procedure at a glance`
            : `Procedure at a glance: ${title}`
        }
        onPress={() => setOpen((v) => !v)}
      />
      {primer ? (
        <>
          <Txt role="body">{primer.text}</Txt>
          {primer.positioning ? (
            <Txt role="body">{`Positioning: ${primer.positioning}`}</Txt>
          ) : null}
          {primer.section ? (
            <Txt muted role="secondary">
              {primer.section}
            </Txt>
          ) : null}
        </>
      ) : null}
    </>
  );
}

/** W-21: the drugs the case names and the pages its setups link to, Gas's own pages only. */
export function CaseDrugsAndReading({ c }: { c: GasCase }) {
  const drugs = caseDrugs(c, catalog);
  const reading = caseReading(
    c,
    catalog,
    (id) => caseSetups.find((s) => s.id === id)?.related ?? [],
  );
  if (!drugs.length && !reading.length) return null;
  return (
    <>
      {drugs.length ? (
        <Details title={`Drugs on this case (${drugs.length})`}>
          {drugs.map((e) => (
            <RelatedRow key={e.id} entry={e} />
          ))}
        </Details>
      ) : null}
      {reading.length ? (
        <Details title={`Blocks, tools and reading (${reading.length})`}>
          <RelatedRows>
            {reading.map((e) => (
              <RelatedRow key={e.id} entry={e} />
            ))}
          </RelatedRows>
        </Details>
      ) : null}
    </>
  );
}
