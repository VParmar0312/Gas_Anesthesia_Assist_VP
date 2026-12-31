import React, { type PropsWithChildren, useState } from "react";
import { CaseEditorSheet } from "../../features/CaseEditorSheet";
import { Button } from "./index";

/**
 * Read-only details in one tap. T-C3.6d (S-888, 79): the one sheet of the app, drawn over the page, so it has Close and, as it covers the
 * page's own, Crisis. Nothing is confirmed in it, so it has no footer and no Done.
 */
export function InfoSheet({ title, children }: PropsWithChildren<{ title: string }>) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button subtle title={title} onPress={() => setOpen(true)} />
      {open ? (
        <CaseEditorSheet title={title} dirty={false} closeLabel="Close" onCancel={() => setOpen(false)}>
          {children}
        </CaseEditorSheet>
      ) : null}
    </>
  );
}
