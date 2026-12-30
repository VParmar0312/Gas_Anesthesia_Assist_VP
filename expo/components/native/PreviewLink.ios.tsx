import React from "react";
import { Link } from "expo-router";
import { PreviewLinkTwin, type PreviewLinkProps } from "./twins";
import { useNativeOn } from "./useNativeOn";

export type { PreviewAction, PreviewLinkProps } from "./twins";

/**
 * C1.1 (design rule 11, spike S4): a link with the system's long-press peek and menu. A row that shows private text is
 * always the plain link: a peek or a menu label would be drawn outside the lock cover; `privateRow` is required, and
 * only an explicit false draws the peek or the menu. No zoom transition (spike S4:
 * no-go). With nothing to peek at and no action it is the plain link too.
 *
 * C3.5: `asChild`, so the row is the caller's own element and not a text round it; `push`, as every row of Gas opens its page
 * (Link's own way is to go back to a page that is open already). The link adds its press after the row's own, so the row does
 * not go anywhere itself; and it adds `role="link"`, so a row that reads as a button says `role="button"`. The row's style is
 * a plain object: the link spreads it.
 */
/** The SF Symbols name as expo-router's menu action types it. */
type MenuIcon = React.ComponentProps<typeof Link.MenuAction>["icon"];

export function PreviewLink(props: PreviewLinkProps) {
  const on = useNativeOn("previewLink");
  const { href, children, preview = false, actions = [], privateRow } = props;
  // Closed by default: anything but an explicit `privateRow={false}` is the plain link.
  if (!on || privateRow !== false || (!preview && actions.length === 0)) return <PreviewLinkTwin {...props} />;
  return (
    <Link href={href} push asChild>
      <Link.Trigger>{children}</Link.Trigger>
      {preview ? <Link.Preview /> : null}
      {actions.length ? (
        <Link.Menu>
          {actions.map((a) => (
            <Link.MenuAction
              key={a.title}
              title={a.title}
              icon={a.icon as MenuIcon}
              destructive={a.destructive}
              onPress={a.onPress}
            />
          ))}
        </Link.Menu>
      ) : null}
    </Link>
  );
}
