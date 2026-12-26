import React, { useMemo, useState } from "react";
import { AsyncButton, Button, Field, Txt } from "../../components/ui";
import { catalog } from "../../content/catalog";
import { libraryPicks } from "../../content/caseNow";
import { addLibraryRef, type GasCase } from "../../content/caseWorkspace";

/**
 * S-054 (owner feedback run 137): from the case page itself, find a Library page, drug or calculator and put it on
 * this case, as the page's own "Add to case" button does (same item, same link back, same undo), without leaving the
 * case. Nothing is added without a tap on a result (D-51).
 */
export function AddFromLibrary({
  c,
  save,
  setNote,
}: {
  c: GasCase;
  save: (f: (x: GasCase) => GasCase) => Promise<unknown>;
  setNote: (s: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const picks = useMemo(() => libraryPicks(c, query, catalog), [c, query]);
  return (
    <>
      <Button
        subtle
        title={open ? "Hide the Library search" : "Add from the Library"}
        expanded={open}
        onPress={() => setOpen((o) => !o)}
      />
      {open ? (
        <>
          <Field
            label="Search drugs, tools, blocks, setups"
            value={query}
            onChange={setQuery}
            autoFocus
          />
          {picks.map(({ entry, on }) =>
            on ? (
              <Txt key={entry.id} muted role="secondary">
                {`On the case: ${entry.title}`}
              </Txt>
            ) : (
              <AsyncButton
                key={entry.id}
                subtle
                title={`Add ${entry.title}`}
                action={async () => {
                  await save(
                    (x) =>
                      addLibraryRef(
                        x,
                        { id: entry.id, title: entry.title, kind: entry.kind },
                        new Date(),
                      ).case,
                  );
                  setNote(
                    `Added ${entry.title} under ${entry.kind === "drug" ? "Drugs" : "Other"}, with a link to its page.`,
                  );
                }}
              />
            ),
          )}
          {query.trim().length >= 2 && !picks.length ? (
            <Txt
              muted
              role="secondary"
            >{`Nothing in the Library matches “${query.trim()}”.`}</Txt>
          ) : null}
        </>
      ) : null}
    </>
  );
}
