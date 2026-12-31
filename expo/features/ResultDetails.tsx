import React from "react";
import { Section, Txt } from "../components/ui";
import { Panel } from "../components/ui/clinical";
import { InfoSheet } from "../components/ui/InfoSheet";
import { space } from "../constants/theme";
import { type BuildRecord, measuredRules } from "../content/ai/resultDetails";

/** D-51. Case-level history, since suggestions may come from more than one pass. */
export function ResultDetails({ builds = [] }: { builds?: BuildRecord[] }) {
  const { date, total, perField } = measuredRules;
  return (
    <InfoSheet title="About this result">
      <Txt>
        Gas reads your plan on this phone. With permission, AI also reads the
        de-identified text. Gas checks the response against the plan and flags
        suggestions. Suggestions are in testing. Check each one before logging.
      </Txt>
      <Section label="Results for this case" within={space.md}>
        {!builds.length ? (
          <Txt muted>Version details were not saved for these suggestions.</Txt>
        ) : null}
        {builds.map((b, index) => (
          <Panel
            key={b.at + index}
            title={new Date(b.at).toLocaleString()}
            icon="clock"
          >
            <Txt>{`Model · ${b.model ?? "Not reported"}`}</Txt>
            <Txt>{`Prompt · ${b.prompt ?? "Not reported"}`}</Txt>
            <Txt>{`On device · ${b.rules}`}</Txt>
          </Panel>
        ))}
        <Txt muted>
          Earlier suggestions may lack version details. Gas has no accuracy score
          for the AI on this case.
        </Txt>
      </Section>
      {builds.some((b) => b.rules === measuredRules.version) ? (
        <Section label="On-device checks" within={space.md}>
          <Panel title={date} subtitle={measuredRules.version} tone="slate">
            <Txt>{`On ${total} synthetic plans, Gas matched the expected anesthesia type on ${perField.anesthesia} of ${total}.`}</Txt>
            <Txt>{`Age band, ASA class, emergency status, category, weight, height, setup and attending each matched on ${perField.ageBand} of ${total}.`}</Txt>
          </Panel>
          <Txt muted>
            These examples helped tune the rules and include missing values and
            invalid plans. It measures field extraction by the phone. It cannot
            predict clinical accuracy.
          </Txt>
        </Section>
      ) : null}
    </InfoSheet>
  );
}
