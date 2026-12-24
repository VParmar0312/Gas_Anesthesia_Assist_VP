import React, { useState, type PropsWithChildren } from "react";
import { View } from "react-native";
import { Button, Row, RowGroup } from "../../components/ui";
import { spot } from "../../utils/tapGuard";

/** Keep drafts mounted once opened, including an unsaved note across stage switches. */
export function Details({ title, children }: PropsWithChildren<{ title: string }>) {
  const [opened, setOpened] = useState<"new" | "open" | "closed">("new");
  const open = opened === "open";
  return (
    <>
      <Button
        subtle
        title={title}
        expanded={open}
        onPress={() => setOpened(open ? "closed" : "open")}
      />
      {opened !== "new" ? (
        <View style={{ display: open ? "flex" : "none", gap: 16 }}>
          {children}
        </View>
      ) : null}
    </>
  );
}

/** A fold of the case page: its row's title and what opens under its row. */
export type Fold = { title: string; content: React.ReactNode };

/** A row the caller draws itself (a Row, or a component that returns one or nothing), and what it has open under it. */
export type OwnRow = { row: React.ReactElement; under?: React.ReactNode };

/**
 * U3.3 fix (density): the case page's Log area actions as one grouped list (RowGroup: one surface, hairline separators,
 * no border on each row) instead of a stack of outlined buttons. An action row has a chevron and opens its sheet; a
 * fold row's chevron points down or up and says expanded or collapsed, and its content opens right under that row: the
 * list parts there and goes on below it (S-420; under the whole list, at the largest text it opened off the screen). As
 * Details, a fold stays mounted once opened, so a draft in it survives closing it.
 */
export function ActionList({
  actions = [],
  folds = [],
  rows = [],
}: {
  /** `detail`: one line under the title that says where the row goes when the title alone could be read two ways. */
  /**
   * `chevron: false`, `disabled` and `hint` (S-175 critic): a row that acts in place (Restore from Trash) shows no
   * chevron, since a chevron promises a new screen, and looks inert while it runs.
   */
  actions?: readonly {
    title: string;
    detail?: string;
    onPress: () => void;
    chevron?: boolean;
    disabled?: boolean;
    hint?: string;
  }[];
  folds?: readonly Fold[];
  /**
   * U3.3 third fix pass (density): rows the caller draws itself, after the folds, in the same surface (CaseSetupList:
   * Checklist depth, Save as mine).
   */
  rows?: readonly OwnRow[];
}) {
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  if (!actions.length && !folds.length && !rows.length) return null;
  const all: (OwnRow & { closed?: boolean })[] = [
    ...actions.map((a) => ({
      row:
        a.chevron === false ? (
          // S-175 critic: a row that acts in place (Restore from Trash); every other action row is drawn as before.
          <Row
            key={a.title}
            title={a.title}
            detail={a.detail}
            onPress={a.onPress}
            chevron={false}
            disabled={a.disabled}
            hint={a.hint}
          />
        ) : (
          <Row key={a.title} title={a.title} detail={a.detail} onPress={a.onPress} />
        ),
    })),
    ...folds.map((f) => ({
      row: (
        <Row
          key={f.title}
          title={f.title}
          expanded={!!opened[f.title]}
          onPress={() => {
            // S-409: closing one shortens the page, which can put another row under the finger.
            if (opened[f.title]) spot.changed();
            setOpened((o) => ({ ...o, [f.title]: !o[f.title] }));
          }}
        />
      ),
      under:
        f.title in opened ? (
          <View key={f.title} style={{ display: opened[f.title] ? "flex" : "none", gap: 16 }}>
            {f.content}
          </View>
        ) : null,
      closed: !opened[f.title],
    })),
    ...rows,
  ];
  // One keyed list, so a surface that parts, and a fold that closes and is drawn last, unmounts nothing.
  const drawn: React.ReactNode[] = [];
  const closed: React.ReactNode[] = [];
  let surface: React.ReactElement[] = [];
  let n = 0;
  all.forEach((item, i) => {
    surface.push(item.row);
    const parts = !!item.under && !item.closed;
    if (item.under && item.closed) closed.push(item.under);
    if (!parts && i < all.length - 1) return;
    drawn.push(<RowGroup key={`rows-${n++}`}>{surface}</RowGroup>);
    surface = [];
    if (parts) drawn.push(item.under);
  });
  return <>{[...drawn, ...closed]}</>;
}
