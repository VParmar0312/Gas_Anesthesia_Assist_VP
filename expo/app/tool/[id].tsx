import React, { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { toolDefinitions, calculateTool } from "../../content/tools";
import { choicesFromParams, prefillFromParams } from "../../content/caseSizing";
import {
  Screen,
  Txt,
  Field,
  Choice,
  Check,
  Button,
  Notice,
  Result,
  CitationPanel,
  Accordion,
  AsyncButton,
} from "../../components/ui";
import { preferencesStore, toggleFavorite, useStore } from "../../services/data";
import { Private } from "../../features/AppLock";
import { AddToCase } from "../../features/case/AddToCase";
/** "Yes"/"No" read in a sentence; a class ("III") keeps its case. */
const spoken = (v: string) => (/^(yes|no)$/i.test(v) ? v.toLowerCase() : v);

export default function Tool() {
  const params = useLocalSearchParams<{ id: string }>();
  const tool = toolDefinitions.find((t) => t.id === params.id);
  // W-06: a link from a case may carry its weight and height; only this tool's fields, in range, are taken.
  const prefill = tool ? prefillFromParams(tool, params) : {};
  // E-17: and a risk score's yes/no answers that the case states; the rest stay unanswered.
  const answered = tool ? choicesFromParams(tool, params) : {};
  return (
    <ToolContent
      key={params.id}
      id={params.id}
      prefill={prefill}
      answered={answered}
    />
  );
}
function ToolContent({
  id,
  prefill,
  answered,
}: {
  id: string;
  prefill: Record<string, string>;
  answered: Record<string, string>;
}) {
  const tool = toolDefinitions.find((t) => t.id === id);
  const { data: p } = useStore(preferencesStore);
  const [values, setValues] = useState<Record<string, string>>(() => ({
      ...prefill,
      ...answered,
    })),
    [confirmed, setConfirmed] = useState(false),
    [error, setError] = useState(""),
    [results, setResults] = useState<{ label: string; value: string }[]>([]);
  if (!tool)
    return (
      <Screen title="Tool unavailable" back>
        <Txt>Check the link or search the library.</Txt>
      </Screen>
    );
  const change = (key: string, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setResults([]);
    setError("");
    setConfirmed(false);
  };
  return (
    <Screen title={tool.title} back>
      <Notice>{tool.scope}</Notice>
      {Object.keys(prefill).length ? (
        <Notice>
          {`From the case: ${tool.fields
            .filter((f) => prefill[f.id])
            .map((f) => `${f.label.toLowerCase()} ${prefill[f.id]} ${f.unit}`)
            .join(", ")}. Check against the chart before you calculate.`}
        </Notice>
      ) : null}
      {Object.keys(answered).length ? (
        <Notice>
          {`From the case: ${tool.choices
            ?.filter((c) => answered[c.id])
            .map((c) => `${c.label}: ${spoken(answered[c.id])}`)
            .join(
              "; ",
            )}. Check each against the chart and answer the rest before you calculate.`}
        </Notice>
      ) : null}
      {tool.choices?.map((c) => (
        <Choice
          key={c.id}
          label={c.label}
          value={values[c.id] ?? c.initial ?? ""}
          onChange={(v) => change(c.id, v)}
          options={c.values}
        />
      ))}
      {tool.fields.map((f) => (
        <Field
          key={f.id}
          label={f.label}
          unit={
            f.unitFrom?.(values) ??
            (f.id === "amount" || tool.id === "units"
              ? (values.direction?.split(" → ")[0] ?? f.unit)
              : f.unit)
          }
          keyboard="decimal-pad"
          value={values[f.id] ?? ""}
          onChange={(v) => change(f.id, v)}
        />
      ))}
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
      <Button
        title="Reset inputs"
        subtle
        onPress={() => {
          setValues({});
          setResults([]);
          setError("");
          setConfirmed(false);
        }}
      />
      {error && <Notice error>{error}</Notice>}
      {results.map((r) => (
        <Result key={r.label} {...r} />
      ))}
      <Accordion title="Formula & assumptions">
        <Txt>{tool.formula}</Txt>
        <Txt muted>
          Displayed results are rounded for readability. Verify precision for
          the intended use.
        </Txt>
      </Accordion>
      <AddToCase entry={{ id: tool.id, title: tool.title, kind: "tool" }} />
      {/* S-055: a saved tool shows in Today's favorites strip and Library's Favorites, like library pages. */}
      <Private fallback={null}>
        <AsyncButton
          subtle
          title={
            p.favorites.includes(tool.id)
              ? "★ Remove favorite"
              : "☆ Save favorite"
          }
          action={() => toggleFavorite(tool.id)}
        />
      </Private>
      <CitationPanel ids={tool.sources} />
    </Screen>
  );
}
