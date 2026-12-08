import React, { useState } from "react";
import { useLocalSearchParams } from "expo-router";
import { toolDefinitions, calculateTool } from "../../content/tools";
import { prefillFromParams } from "../../content/caseSizing";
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
} from "../../components/ui";
export default function Tool() {
  const params = useLocalSearchParams<{ id: string }>();
  const tool = toolDefinitions.find((t) => t.id === params.id);
  // W-06: a link from a case may carry its weight and height; only this tool's fields, in range, are taken.
  const prefill = tool ? prefillFromParams(tool, params) : {};
  return <ToolContent key={params.id} id={params.id} prefill={prefill} />;
}
function ToolContent({
  id,
  prefill,
}: {
  id: string;
  prefill: Record<string, string>;
}) {
  const tool = toolDefinitions.find((t) => t.id === id);
  const [values, setValues] = useState<Record<string, string>>(prefill),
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
          {`From the case: ${Object.entries(prefill)
            .map(([k, v]) => `${k} ${v} ${k === "weight" ? "kg" : "cm"}`)
            .join(", ")}. Check against the chart before you calculate.`}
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
      <CitationPanel ids={tool.sources} />
    </Screen>
  );
}
