import React, { createContext, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { logView } from "../content/onboarding";
import { useLock, Private } from "./AppLock";
import { useCaseRouter } from "./case/usePageCase";
import { StarSaid } from "./library/StarSaid";
import { showsStar, useRowMenu } from "./library/useRowMenu";
import { CrisisWay } from "./CrisisWay";
import { AnyFinger } from "../components/ui/Pressable";
import { StaticScope } from "../components/ui/StaticScope";
import { usePagedCount } from "../components/ui/usePagedCount";
import { View, TextInput, useWindowDimensions } from "react-native";
import { ScrollView } from "../components/ui/ScrollView";
import { PressableScale } from "../components/ui/PressableScale";
import { useNavigation, useRouter, useLocalSearchParams, Href } from "expo-router";
import { Icon } from "../components/ui/Icon";
import { caret, placeholderProps, useSearchWell } from "../components/ui/useSearchWell";
import { OnSurface } from "../components/ui/Card";
import { PAGE_SIDES } from "../components/ui/useFactLines";
import { catalog, Entry } from "../content/catalog";
import { categoryIcon, nestedRadius, radius, roleTone, textRoles, typeScale, type Tone } from "../constants/theme";
import { searchCases } from "../services/search";
import {
  asksForPreferences,
  CASES_PAGE,
  CASES_SHOWN,
  drugsSharing,
  facetSearch,
  leadingDrugs,
  LIBRARY_KINDS,
  moreCasesTitle,
  resultLayout,
  resultLines,
  rowSummary,
  stackedRow,
  SUMMARY_LINES,
  TITLE_LINES,
  topRow,
  wayDetailLines,
} from "../services/librarySearch";
import { todayFavorites } from "./today/todayView";
import { withoutAnswers, type AcgmeCase } from "../content/acgme/caseModel";
import { givenCases, openRequiredAsks } from "../content/caseWorkspace";
import { summary as caseSummary } from "./QuickLog";
import {
  preferencesStore,
  recordRecent,
  useStore,
  searchStore,
  recordSearch,
  acgmeCaseStore,
  workspaceStore,
  entryNoteStore,
} from "../services/data";
import { noteText } from "../content/entryNotes";
import { titleFitCap } from "../content/toolLive";
import { dayTitleIn } from "../utils/dayTitle";
import { localDate } from "../content/serviceDay";
import {
  Screen,
  Choice,
  sentence,
  Txt,
  Heading,
  useTheme,
  AsyncButton,
  Button,
  usePageWidth,
} from "../components/ui";
import {
  IconBox,
  SymbolName,
  Badge,
  EmptyState,
  Grid,
  Tile,
  PanelRows,
  RowBleed,
} from "../components/ui/clinical";
import { appstoreRoutes as screenRoutes } from "../content/appstore/library";
import { calculatorViewEntry, calculatorViewHref, calculatorViewOf, listedViews, viewId } from "../content/toolGroups";
/** Each App Store screen's address and, S-232, each calculator view's own (?tab=). */
const appstoreRoutes: Record<string, string> = {
  ...screenRoutes,
  ...Object.fromEntries(listedViews.map((v) => [viewId(v.tab), calculatorViewHref(v.tab)])),
};
/** A recently opened row: a catalog entry or a calculator view. */
const recentEntry = (id: string): Entry | undefined => {
  const view = calculatorViewOf(id);
  return view ? calculatorViewEntry(view) : catalog.find((e) => e.id === id);
};
export function entryRoute(entry: Entry): Href {
  if (appstoreRoutes[entry.id]) return appstoreRoutes[entry.id] as Href;
  if (entry.id === "airway") return "/(tabs)/today/airway-assessment";
  if (entry.id === "pediatric") return "/(tabs)/today/pediatric-setup";
  if (entry.id === "preflight") return "/(tabs)/today/preflight";
  if (entry.id === "block-checklist") return "/(tabs)/or/block-checklist";
  return entry.kind === "tool"
    ? { pathname: "/tool/[id]", params: { id: entry.id } }
    : entry.kind === "crisis"
      ? {
          pathname: "/(tabs)/or/crisis/[protocolId]",
          params: { protocolId: entry.id },
        }
      : { pathname: "/library/[id]", params: { id: entry.id } };
}
const icons: Record<string, SymbolName> = {
  drug: "pill",
  tool: "calculator",
  procedure: "check",
  crisis: "crisis",
  topic: "book",
  lab: "lab",
};
export function EntryRow({
  entry,
  onOpen,
  flat = false,
  href,
  hideKind = false,
  lines,
  holds = false,
}: {
  entry: Entry;
  onOpen?: () => void;
  /** A row inside a Panel (rule 2): no box of its own and no side padding; PanelRows draws the hairline between rows. */
  flat?: boolean;
  /** U4.5 (S-089): a row that opens a screen of its own (a v1.0.0 crisis protocol); it is not recorded as recent. */
  href?: Href;
  /** U4.5 (S-089): no kind line, for a list whose title already names the kind (the crisis list). */
  hideKind?: boolean;
  /**
   * U4.4 fix (density): a Library list row cuts its title to this many lines (TITLE_LINES) below AX1, and its icon sits
   * at the top beside the text instead of drifting to the middle of a tall row. Its summary is whole at every text size
   * (rowSummary; lead decision, session 4). U4.4 fix (large text): at AX1 and up the title is not cut (resultLines), so
   * long titles that share their first words stay told apart, and the row stacks (stackedRow): a small icon inline
   * above the text, no chevron, so the text has the row's whole width. S-731: that holds for every row, cut or not.
   */
  lines?: number;
  /** C3.5: held down, the row may give its page's star as the system's menu (features/library/useRowMenu.ts). Never a personal row. */
  holds?: boolean;
}) {
  const { locked } = useLock();
  const { fontScale } = useWindowDimensions();
  const { Menu } = useRowMenu();
  const menu = Menu !== null && holds && !href && showsStar(entryRoute(entry));
  const router = useCaseRouter(),
    t = useTheme(),
    // U2.3 (S-077, D-60): rose only for a crisis protocol; every other row is slate and told apart by its icon.
    tone: Tone = entry.kind === "crisis" ? roleTone.danger : "slate",
    icon: SymbolName =
      entry.kind === "drug" ? categoryIcon(entry.summary, "pill") : (icons[entry.kind] ?? "book");
  const stacked = stackedRow(fontScale);
  const nested = useContext(OnSurface);
  const bleed = useContext(RowBleed);
  // S-731: a word too long even for that draws its line a little smaller. The page's sides take 40, its panel's 32 or its own 37.
  const room = usePageWidth() - (flat ? 72 : 77);
  const fit = (text: string, size: number) => (stacked ? titleFitCap(text, room, size) : undefined);
  const row = (
    <PressableScale
      accessibilityRole="button"
      // B-25: named by its visible text (kind unless hidden, title, summary) so the spoken name contains what is on screen.
      onPress={() => {
        onOpen?.();
        if (href) return router.push(href);
        if (!locked) void recordRecent(entry.id).catch(() => {});
        // A row with a menu is a link: the link opens the page after this.
        if (!menu) router.push(entryRoute(entry));
      }}
      role={menu ? "button" : undefined}
      scale={!flat}
      highlight={flat ? bleed : undefined}
      // C1.2: the boxed row is a fill and no line in light and dark (the 4 pt tone bar went with the line: the row's icon
      // carries the tone); the line returns with the palette's edge (increased contrast, OR-dim).
      // C1.4 (S-854): inside a Card or a Panel (OnSurface) the boxed row is a step up, `raised` with the nested radius, as
      // the Accordion's header is there: the surface on the surface had no bounds. C3.2: it presses as a card does; a flat
      // row's ground turns `raised` to the sides of its surface.
      style={{
        ...(flat
          ? { paddingVertical: 12, minHeight: 64 }
          : {
              borderWidth: t.containerEdge,
              borderColor: t.line,
              backgroundColor: nested ? t.raised : t.surface,
              borderRadius: nested ? nestedRadius(16) : radius.card,
              borderCurve: "continuous",
              padding: 16,
              minHeight: 82,
            }),
        flexDirection: "row",
        alignItems: lines ? "flex-start" : "center",
        gap: 12,
      }}
    >
      {stacked ? null : <RowMark icon={icon} tone={tone} line={lines ? textRoles[hideKind ? "cardTitle" : "label"].lineHeight : undefined} />}
      <View style={{ flex: 1, gap: 4 }}>
        {stacked ? (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <RowMark icon={icon} tone={tone} />
            {!hideKind && (
              <Txt role="label" muted>
                {entry.kind.toUpperCase()}
              </Txt>
            )}
          </View>
        ) : (
          !hideKind && (
            <Txt role="label" muted>
              {entry.kind.toUpperCase()}
            </Txt>
          )
        )}
        {/* C1.4: `bold` stays on this card title: the crisis list draws this row, and bold is 700 on a crisis screen (the role's own weight is 600). */}
        <Txt role="cardTitle" bold numberOfLines={lines && resultLines(fontScale, false, lines)} maxScale={fit(entry.title, 17)}>
          {entry.title}
        </Txt>
        <Txt role="secondary" muted maxScale={fit(rowSummary(entry), 13)}>
          {rowSummary(entry)}
        </Txt>
      </View>
      {stacked ? null : (
        <View style={{ alignSelf: "center" }}>
          {/* C2.1: the kit's one chevron, muted; a crisis row keeps its rose. */}
          <Icon name="chevron-right" color={tone === "slate" ? t.muted : t.tones[tone].ink} />
        </View>
      )}
    </PressableScale>
  );
  if (menu)
    return (
      <Menu id={entry.id} href={entryRoute(entry)}>
        {row}
      </Menu>
    );
  // C3.1: a row that opens a crisis page is static wherever it stands, "Crisis protocols" among the tools too.
  return <CrisisWay to={href ?? entryRoute(entry)}>{row}</CrisisWay>;
}
/**
 * s5-a (U5.1): an EntryRow in a page's own list (related references, a case's reading, favourite setups). From AX1 it
 * stacks, as the Library list's rows do, so its words get the row's whole width: beside its icon and chevron
 * "mcg/kg/min" broke as "mcg/kg/mi" / "n". Below AX1 it is the plain row.
 */
export function RelatedRow({ entry }: { entry: Entry }) {
  const { fontScale } = useWindowDimensions();
  return <EntryRow entry={entry} lines={stackedRow(fontScale) ? TITLE_LINES : undefined} />;
}
/** One of the resident's own cases in the search results (B-30). */
function CaseHit({
  title,
  detail,
  onOpen,
  extra,
}: {
  title: string;
  detail: string;
  onOpen?: () => void;
  extra?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const { fontScale } = useWindowDimensions();
  const t = useTheme(),
    tone = "slate" as const;
  // U4.4 fix (large text): below AX1, while closed, the title takes three lines at most and the detail two; no limit at
  // AX1 and up, nor once the resident opens the row. From AX1 the row stacks as EntryRow does (stackedRow).
  const titleLines = resultLines(fontScale, expanded);
  const detailLines = resultLines(fontScale, expanded, SUMMARY_LINES);
  const stacked = stackedRow(fontScale);
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onOpen ?? (() => setExpanded(!expanded))}
      accessibilityState={onOpen ? undefined : { expanded }}
      highlight={useContext(RowBleed)}
      // U4.4 (S-088): a flat row in the results' grouped list, the same as a flat EntryRow (rule 2, no box of its own).
      // U4.4 fix: the "Your cases" label above the group names these rows, so a row has no overline of its own;
      // its title and detail are cut below AX1 while closed, with the icon at the top beside them.
      style={{
        paddingVertical: 12,
        minHeight: 64,
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
      }}
    >
      {/* U4.4 (S-088, D-60): slate like every row, told apart by the Log tab's glyph, not a case setup's clipboard. */}
      {stacked ? null : <RowMark icon="notebook" tone={tone} line={textRoles.cardTitle.lineHeight} />}
      <View style={{ flex: 1, gap: 4 }}>
        {stacked ? <RowMark icon="notebook" tone={tone} /> : null}
        <Txt role="cardTitle" numberOfLines={titleLines}>
          {title}
        </Txt>
        <Txt role="secondary" muted numberOfLines={detailLines}>
          {detail}
        </Txt>
        {expanded && extra && <Txt role="body">{extra}</Txt>}
      </View>
      {stacked ? null : (
        <View style={{ alignSelf: "center" }}>
          <Icon name="chevron-right" color={t.muted} />
        </View>
      )}
    </PressableScale>
  );
}
/** One of the resident's cases that the search can match (B-30). */
type CaseRow = {
  key: string;
  c: AcgmeCase;
  title: string;
  more?: string;
  open?: Href;
};
/** How many catalog entries render at a time (B-39). */
const CATALOG_PAGE = 40;

// A lock transition discards both the typed and deferred queries, including any recent search.
export default function Discovery() {
  const { locked } = useLock();
  return <SearchPage key={locked ? "public" : "private"} />;
}
function SearchPage() {
  const { locked } = useLock();
  const params = useLocalSearchParams<{ kind?: string; trip?: string }>(),
    router = useRouter();
  // A link to the procedure setups (?kind=procedure, Plan's "Find a procedure", U4.1) opens that kind with no class filter and an empty search, also when Library is already open; adjusted during
  // render when the link changes (React: "adjusting state when a prop changes"). S-880: `trip` is new at each tap of that row,
  // so the same link followed again is a new one; it stays in the address, so Back, a copied address and a reload open the
  // same list. What is chosen is one state with the link it was chosen under: every change makes a new one, and one from
  // before the link that React plays again is seen to be older.
  const kindLink = params.kind === "procedure" ? params.kind : undefined;
  const link = kindLink && `${kindLink} ${params.trip ?? ""}`;
  const opened = { link, query: "", kind: (kindLink ?? "all") as string, category: "All classes" };
  const [asked, setAsked] = useState(opened);
  if (asked.link !== link) setAsked(link ? opened : { ...asked, link });
  const { query, kind, category } = asked;
  const setQuery = (query: string) => setAsked((a) => ({ ...a, query }));
  const setKind = (kind: string) => setAsked((a) => ({ ...a, kind }));
  const setCategory = (category: string) => setAsked((a) => ({ ...a, category }));
  const { data: p } = useStore(preferencesStore);
  const { data: searches } = useStore(searchStore);
  // B-39: the search text is deferred so typing stays responsive, and the list shows CATALOG_PAGE entries at a time
  // (best matches first), so rendering is bound by the page, not the catalog's 643 entries. Screen is a ScrollView,
  // where a nested FlatList would not virtualize, hence pages.
  const deferredQuery = useDeferredValue(query);
  const { data: notes } = useStore(entryNoteStore);
  const notesById = useMemo(
    () => (locked ? {} : noteText(notes)),
    [notes, locked],
  );
  const entries = useMemo(
    () => facetSearch(catalog, deferredQuery, kind, category, notesById),
    [deferredQuery, kind, category, notesById],
  );
  // B-30: prepared cases (with their notes and plan) and logged cases match the same search. A logged case that came
  // from a prepared case (same random label) shows once, as the prepared case, which has its own page.
  const pages = useStore(workspaceStore);
  const prepared = pages.data;
  const { data: logged } = useStore(acgmeCaseStore);
  const caseRows = useMemo((): CaseRow[] => {
    if (locked || kind !== "all") return [];
    const ids = new Set(prepared.map((w) => w.draft.caseId));
    return [
      ...prepared.map((w) => {
        // S-377: found and named by the ASA class and age band it was given, never by a placeholder; as the log's below.
        const c = withoutAnswers(w.draft, openRequiredAsks(w));
        return {
          key: `w-${w.id}`,
          c,
          title: c.procedure || caseSummary(c),
          more: `${w.notes ?? ""} ${w.planText ?? ""}`,
          open: `/case/${w.id}` as Href,
        };
      }),
      ...givenCases(logged.filter((c) => !ids.has(c.caseId)), pages.loaded && !pages.error ? prepared : undefined)
        .map((c) => ({
          key: `l-${c.caseId}`,
          c,
          title: c.procedure || caseSummary(c),
          open: logView(p.role).acgme
            ? (`/file/${c.caseId}` as Href)
            : undefined,
        })),
    ];
  }, [prepared, pages.loaded, pages.error, logged, kind, locked, p.role]);
  const caseHits = useMemo(() => searchCases(caseRows, deferredQuery, (h) => h), [caseRows, deferredQuery]);
  // S-218: asked for, the matching cases show a page at a time (CASES_PAGE); a new search starts at two again.
  const caseKey = deferredQuery + "\n" + kind;
  const [openCasesFor, setOpenCasesFor] = useState<string | null>(null);
  const casesOpen = openCasesFor === caseKey;
  const [casesShown, showMoreCases] = usePagedCount(caseKey, CASES_PAGE);
  const [shown, showMore] = usePagedCount(
    `${deferredQuery}\n${kind}\n${category}`,
    CATALOG_PAGE,
  );
  const categories = [
    "All classes",
    ...new Set(catalog.filter((e) => e.kind === "drug").map((e) => e.summary)),
  ];
  // U4.4 (S-088): Today's search bar opens Library with ?focus=1. The field takes focus, also when Library is already
  // open, and the param is cleared so going back to Library later does not raise the keyboard again.
  // S-901: by this page's own setParams; the router's misses it as the search bar first shows the tab.
  const { focus } = useLocalSearchParams<{ focus?: string }>();
  const navigation = useNavigation();
  const inputRef = useRef<SearchInput | null>(null);
  useEffect(() => {
    if (focus !== "1") return;
    inputRef.current?.focus();
    navigation.setParams({ focus: undefined } as never);
  }, [focus, navigation]);
  // U4.4 (S-088): the keyboard's Search key opens the top row the list shows, as tapping it would: the best reference,
  // else (no reference matches) the first of the resident's cases. Both are recomputed from the typed text, never the
  // deferred copy, which can lag a keystroke behind. A case row with no page of its own (it only unfolds) and an empty
  // list leave the list as it is. Opening a case records no search: the recent searches hold no patient details.
  const openTopRow = () => {
    if (!query.trim()) return;
    const top = topRow(
      searchCases(caseRows, query, (h) => h),
      facetSearch(catalog, query, kind, category, notesById),
    );
    if (top?.case) {
      if (top.case.open) router.push(top.case.open);
      return;
    }
    if (!top && asksForPreferences(query)) return router.push("/attending");
    if (!top?.entry) return;
    // S-217: a name more than one drug shares opens none of them, a short name ("neo") or a class word ("opioid"): the
    // field gives up focus on submit (the TextInput default), so the keyboard closes and the resident picks a row.
    if (drugsSharing(catalog, query).has(top.entry.id)) return;
    if (!locked) {
      void recordSearch(query).catch(() => {});
      void recordRecent(top.entry.id).catch(() => {});
    }
    router.push(entryRoute(top.entry));
  };
  // U4.4 (S-088): the Library root's own blocks (tiles, favourites, recents, More in Library) show with no facet.
  const root = kind === "all";
  const asksPreferences = asksForPreferences(deferredQuery);
  // S-204: from AX1 (stackedRow) the root's four ways in are list rows instead of the 2x2 tiles.
  const { fontScale } = useWindowDimensions();
  const waysAsRows = stackedRow(fontScale);
  const favorites = todayFavorites(p.favorites, catalog, p.favorites.length).shown;
  const recents = p.recents
    .slice(0, 4)
    .map(recentEntry)
    .filter((e) => !!e);
  // U4.4 fix (hierarchy): with case rows showing, the best reference (or the drugs of one short name,
  // "neo", S-217) stands alone above them and the rest follow.
  const results = resultLayout(entries, caseHits, shown, casesOpen ? casesShown : CASES_SHOWN, leadingDrugs(deferredQuery));
  // U4.4 fix 6 (copy): no "0 references" line under the no-results state; the count shows only when there is a row.
  const count = entries.length ? (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 8,
      }}
    >
      <Txt
        muted
      >{`${entries.length} reference${entries.length === 1 ? "" : "s"}`}</Txt>
      <Badge label="OFFLINE COLLECTION" ground="page" />
    </View>
  ) : null;
  // U4.4 fix 6 (copy): the button names what it clears: the text alone, or the text and the facet or class too.
  const clear = {
    title: kind === "all" && category === "All classes" ? "Clear search" : "Clear search and filters",
    onPress: () => {
      setQuery("");
      setKind("all");
      setCategory("All classes");
    },
  };
  return (
    // U4.4 (S-088): the Library root opens on its search field, with no line above it.
    <Screen title="Library">
      <LibrarySearchField
        value={query}
        onChange={setQuery}
        onSubmit={openTopRow}
        inputRef={inputRef}
        placeholder={kind === "procedure" ? "Search procedures…" : undefined}
      />
      {/* U4.4 (S-088): while the field has text the results come first, right under it. A facet chosen before typing
          still applies, so it is named here with a way out instead of hiding behind the type chips: the button widens
          the search to every type. */}
      {!!query && kind !== "all" && (
        <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
          <Txt muted role="body">
            {`Type: ${sentence(kind)}${kind === "drug" && category !== "All classes" ? ` · ${category}` : ""}`}
          </Txt>
          <Button
            title="Search all types"
            plain
            onPress={() => {
              setKind("all");
              setCategory("All classes");
            }}
          />
        </View>
      )}
      {!locked && !query && searches.length > 0 && (
        <>
          <Txt muted role="secondary">
            RECENT SEARCHES · NO PATIENT DETAILS
          </Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {searches.map((q) => (
              <Button
                key={q}
                title={q}
                subtle
                onPress={() => {
                  setQuery(q);
                  setKind("all");
                }}
              />
            ))}
            {/* A reason the button gives stands above it, no wider than the screen. */}
            <View style={{ gap: 8, maxWidth: "100%" }}>
              <AsyncButton
                title="Clear recent searches"
                subtle
                busyTitle="Clearing…"
                action={() => searchStore.update(() => [])}
              />
            </View>
          </View>
        </>
      )}
      {!query && root && (
        <>
          {/* U2.3b (S-077, D-60): every category tile is slate and told apart by its icon; rose only for Crisis.
              U4.4 (S-088): the four ways in that the search field does not give at a glance. They sit right under the field
              (and the recent searches), above Favorites and Recently opened, so the Crisis tile stays on the first screen
              however many favourites the resident keeps (D-74: /library has no header Crisis because of this). */}
          {!waysAsRows ? (
            <Grid>
              <Tile
                title="Case setups"
                subtitle="By procedure"
                tone="slate"
                icon="check"
                plain
                onPress={() => setKind("procedure")}
              />
              <Tile
                title="Nerve blocks"
                subtitle="Volumes, images"
                tone="slate"
                icon="drugs"
                plain
                onPress={() => setKind("block")}
              />
              <Tile
                title="Calculators"
                subtitle="Fluids, drips"
                tone="slate"
                icon="calculator"
                plain
                onPress={() => setKind("tool")}
              />
              {/* C3.1: static, as every way to Crisis: it never depends on the motion engine. */}
              <StaticScope>
                <AnyFinger.Provider value>
                  <Tile
                    title="Crisis"
                    // C2.P (papercuts-c2r 20): one line on an iPhone SE, as the other three, so no tile keeps an empty one.
                    subtitle="Step by step"
                    tone="rose"
                    icon="crisis"
                    plain
                    onPress={() => router.push("/(tabs)/or/crisis")}
                  />
                </AnyFinger.Provider>
              </StaticScope>
            </Grid>
          ) : (
            // S-204: at the accessibility text sizes (AX1 and up) the four ways in are one grouped list of rows, as More
            // in Library is drawn there. Crisis comes first: in the tiles' order its row began at 905 px on an iPhone SE
            // at AX5 (fold 667 px) and at 717 px at AX2. It keeps its rose icon and stays outside the lock.
            <RowGroup>
              <WayRow
                title="Crisis"
                detail="Step by step"
                tone="rose"
                icon="crisis"
                anyFinger
                onPress={() => router.push("/(tabs)/or/crisis")}
              />
              <WayRow
                title="Case setups"
                detail="By procedure"
                tone="slate"
                icon="check"
                onPress={() => setKind("procedure")}
              />
              <WayRow
                title="Nerve blocks"
                detail="Volumes, images"
                tone="slate"
                icon="drugs"
                onPress={() => setKind("block")}
              />
              <WayRow
                title="Calculators"
                detail="Fluids, drips"
                tone="slate"
                icon="calculator"
                onPress={() => setKind("tool")}
              />
            </RowGroup>
          )}
          {/* U4.4 (S-088): then the resident's own references: favourites, then recently opened, each a grouped list
              (one surface, a hairline between rows). U4.4 fix 4 (states): each shows only when it has a row; an empty
              Favorites heading and its hint took about 80 px of the first screen and offered nothing to tap. */}
          <Private fallback={null}>
            {favorites.length ? (
              <>
                <Heading>Favorites</Heading>
                <RowList entries={favorites} keyPrefix="fav" />
              </>
            ) : null}
            {/* S-006: recently opened references moved here from Today. */}
            {recents.length ? (
              <>
                <Heading>Recently opened</Heading>
                <RowList entries={recents} keyPrefix="recent" />
              </>
            ) : null}
          </Private>
        </>
      )}
      {/* U4.4 (S-088): the root's tiles are the one way in; the chips switch facets once one is chosen. */}
      {!query && !root && (
        <Choice
          label="Browse by type"
          display={sentence}
          value={kind}
          onChange={(v) => {
            setKind(v);
            setCategory("All classes");
          }}
          options={LIBRARY_KINDS}
        />
      )}
      {!query && kind === "drug" && (
        <>
          <Txt bold role="body">
            Drug class
          </Txt>
          <ScrollView
            horizontal
            keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false}
            // S-886 (7): as Log's chip rows, it scrolls to the screen's edges, over the page's sides.
            style={{ marginHorizontal: -PAGE_SIDES / 2 }}
            contentContainerStyle={{ gap: 8, paddingHorizontal: PAGE_SIDES / 2 }}
          >
            {categories.map((c) => (
              <Button
                key={c}
                title={c}
                subtle
                selected={c === category}
                onPress={() => setCategory(c)}
              />
            ))}
          </ScrollView>
        </>
      )}
      {!query && count}
      {!query && root && (
        // U4.4 (S-088): the other Library shortcuts, each one tap from the root, below the four ways in and the
        // resident's own lists. U4.4 fix 4: after the reference count, which says what the collection holds before the
        // shortcuts into it. U4.4 fix 6 (rule 2): one grouped list like Favorites and Recently opened (icon, title, one
        // line of detail, chevron, a hairline between rows); the 2x2 tiles are kept for the four ways in above.
        <>
          <Heading>More in Library</Heading>
          <RowGroup>
            <ShortcutRow
              title="Pharmacology"
              detail="Source-linked drug cards"
              icon="pill"
              onPress={() => setKind("drug")}
            />
            <ShortcutRow
              title="Labs & ABG"
              detail="Interpretation & arithmetic"
              icon="lab"
              onPress={() => router.push("/library/labs")}
            />
            <ShortcutRow
              title="Anticoagulation"
              detail="Match the exact scenario"
              icon="clock"
              onPress={() => router.push("/library/anticoag")}
            />
            <ShortcutRow
              title="Cheat sheets"
              detail="Doses, limits and first steps on one screen"
              icon="book"
              onPress={() => router.push("/library/cheat-sheets")}
            />
            {/* S-006: the airway assessment and its observations and OSA screening moved here from Today's tiles. */}
            <ShortcutRow
              title="Airway"
              detail="Observations & OSA"
              icon="airway"
              onPress={() => router.push("/airway-assessment")}
            />
            {/* F-09 (U7.3): the row names no one, so it can stay on the public root; the page waits for the unlock. */}
            <ShortcutRow
              title="Attending preferences"
              detail="What each attending asks for"
              icon="you"
              onPress={() => router.push("/attending")}
            />
          </RowGroup>
        </>
      )}
      {/* U4.4 (S-088): the results as grouped lists of flat rows (rule 2: one surface, a hairline between rows, no box
          per row). U4.4 fix (hierarchy): the best reference comes first; the resident's matching cases follow under one
          "Your cases" label, two at most until more are asked for; then the other references. With no case match the
          references are one list. */}
      {results.top.length > 0 && (
        <RowGroup>
          {results.top.map((e) => (
            <ResultRow key={e.id} entry={e} query={query} />
          ))}
        </RowGroup>
      )}
      {results.cases.length > 0 && (
        <>
          <Heading>Your cases</Heading>
          <RowGroup>
            {results.cases.map((h) => (
              <CaseHit
                key={h.key}
                title={h.title}
                detail={`${dayTitleIn(h.c.date, localDate())} · ${h.c.caseId}${h.c.procedure ? ` · ${caseSummary(h.c)}` : ""}`}
                extra={
                  h.open
                    ? undefined
                    : [
                        h.c.site || "Site not set",
                        h.c.attending || "Attending not set",
                        ...(h.c.tags ?? []),
                      ].join(" · ")
                }
                onOpen={h.open ? () => router.push(h.open!) : undefined}
              />
            ))}
            {results.hiddenCases > 0 && (
              <ShowAllRow
                title={moreCasesTitle(results.cases.length, caseHits.length)}
                onPress={casesOpen ? showMoreCases : () => setOpenCasesFor(caseKey)}
              />
            )}
          </RowGroup>
        </>
      )}
      {results.more.length > 0 && (
        <>
          <Heading>More references</Heading>
          <RowGroup>
            {results.more.map((e) => (
              <ResultRow key={e.id} entry={e} query={query} />
            ))}
          </RowGroup>
        </>
      )}
      {entries.length > shown && (
        <Button
          title={`Show ${Math.min(CATALOG_PAGE, entries.length - shown)} more (${shown} of ${entries.length} shown)`}
          subtle
          onPress={showMore}
        />
      )}
      {/* S-570: a search for the attendings' preferences ended on "No matching references". */}
      {asksPreferences && (
        <RowGroup>
          <ShortcutRow
            title="Attending preferences"
            detail="What each attending asks for"
            icon="you"
            onPress={() => router.push("/attending")}
          />
        </RowGroup>
      )}
      {entries.length ? null : asksPreferences ? (
        <Button subtle {...clear} />
      ) : (
        <EmptyState
          spot="magnifier"
          title="No matching references"
          detail="Try a generic name or an abbreviation."
          action={clear}
        />
      )}
      {!!query && count}
      <Txt muted role="secondary">
        Content is bundled for offline access. External sources require a
        connection.
      </Txt>
      {/* S-888 (62): it speaks of a result. Once the four ways in are there instead, the Crisis tile is among them, and on an iPhone SE
          with the keyboard up a message stood over it. */}
      {!query && root ? null : <StarSaid />}
    </Screen>
  );
}
/**
 * U4.4 (S-088): one grouped list: flat rows on one surface with a hairline between them (rule 2: a fill, no border; C2.3,
 * S-859: the palette's edge in increased contrast and OR-dim, as on Card and Panel).
 * U4.4 fix 4 (large text): from AX1 the group drops its fill and side padding (a plain list, the hairlines kept), so a
 * row's text has the screen's whole text column and a word that fits the screen is never broken by the group's inset.
 */
function RowGroup({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const plain = stackedRow(fontScale);
  const slot = rowSlot(children);
  return (
    <View style={plain ? undefined : { backgroundColor: t.surface, borderRadius: 22, paddingHorizontal: 16, borderWidth: t.containerEdge, borderColor: t.line, overflow: "hidden" }}>
      {/* C2.R (S-863 item 3): the hairline as the kit's RowGroup draws it: from the text of the group's rows (their icons'
          one slot and the gap, 12) to the surface's edge (its 16 pt side). */}
      <RowSlot.Provider value={slot}>
        <PanelRows inset={plain ? 0 : slot + 12} bleed={plain ? 0 : 16}>{children}</PanelRows>
      </RowSlot.Provider>
    </View>
  );
}
/** C2.1: the slot a row's icon stands in below AX1; a crisis row's square (IconBox) is wider. */
const ROW_SLOT = 28;
const CRISIS_SLOT = 46;
const RowSlot = createContext(ROW_SLOT);
/** One slot for a list's rows: the crisis square's width where one of them is a crisis protocol (`entry`), else the icon's. */
function rowSlot(rows: React.ReactNode): number {
  const crisis = React.Children.toArray(rows).some((row) => (row as { props?: { entry?: Entry } }).props?.entry?.kind === "crisis");
  return crisis ? CRISIS_SLOT : ROW_SLOT;
}
/**
 * C2.1: a page's own list of rows, so the text of every row starts at one edge, a crisis protocol's too. `crisis`: the rows
 * stand under a list of crisis protocols (the crisis list's last row), so they take that list's slot.
 */
export function RelatedRows({ children, crisis = false }: { children: React.ReactNode; crisis?: boolean }) {
  return <RowSlot.Provider value={crisis ? CRISIS_SLOT : rowSlot(children)}>{children}</RowSlot.Provider>;
}
/**
 * C2.1 (S-853, S-860 item 5): a list row's leading icon: no square behind it, the muted ink, 20 pt in its list's
 * slot (28 pt; 46 in a list that holds a crisis row, so every row's text starts at one edge); `line`
 * is the leading of the row's first line, for a row whose icon stands beside that line, not in its middle. From AX1 (the
 * row is stacked) it is bare, as large as the text asks (1x to 2x), and shares the text's leading edge (papercuts-c2r 9).
 * A crisis row keeps its rose square until the crisis screens' unit (C9). `squareScale` grows that square with the text,
 * for the one crisis row that stands in a list of bare icons (WayRow), so its icon is not the smallest there.
 */
function RowMark({ icon, tone, line, squareScale }: { icon: SymbolName; tone: Tone; line?: number; squareScale?: number }) {
  const { fontScale } = useWindowDimensions();
  const slot = useContext(RowSlot);
  const stacked = stackedRow(fontScale);
  if (tone !== "slate") return <IconBox icon={icon} tone={tone} small={stacked} scale={squareScale} />;
  const mark = <Icon name={icon} scale={fontScale} />;
  if (stacked) return mark;
  return (
    <View style={{ width: slot, height: line && line * fontScale, alignItems: "center", justifyContent: "center" }}>
      {mark}
    </View>
  );
}
/**
 * C2.1 (S-855 item 7): at the accessibility sizes the page's title drops to the card title's size, so a way in was as large
 * as "Library" above it. Its label is drawn a step under it there (15 against 17, still over its 13 pt detail), and
 * smaller only where its longest word would not fit the page; Txt shows a capped label in the Large Content Viewer.
 */
function useWayCap(title: string): number | undefined {
  const { fontScale } = useWindowDimensions();
  const room = usePageWidth() - 40;
  if (!stackedRow(fontScale)) return undefined;
  const { fontSize } = textRoles.cardTitle;
  return Math.min((fontScale * typeScale.subhead.size) / fontSize, titleFitCap(title, room, fontSize) ?? fontScale);
}
/** U4.4 (S-088): favourites and recently opened, each a grouped list like the results. */
function RowList({ entries, keyPrefix }: { entries: Entry[]; keyPrefix: string }) {
  return (
    <RowGroup>
      {entries.map((e) => (
        <EntryRow entry={e} key={`${keyPrefix}-${e.id}`} flat lines={TITLE_LINES} />
      ))}
    </RowGroup>
  );
}
/**
 * S-204: one of the Library root's four ways in from AX1 up, where the 2x2 tiles become one grouped list (RowGroup). It is
 * drawn as More in Library's rows are drawn there (ShortcutRow, stacked): a small icon above the text and no chevron, so
 * the title has the row's whole width and no word splits; one line of detail below AX3 and none from AX3
 * (wayDetailLines), so the four rows stay short and Crisis stays on the first screen. 44 pt at least, named by its
 * visible text. The tone is the Tile's: slate, rose only for Crisis (D-60).
 * C3.1: static, all four: one of them is the way to Crisis, which never depends on the motion engine.
 */
function WayRow({
  title,
  detail,
  tone,
  icon,
  anyFinger = false,
  onPress,
}: {
  title: string;
  detail: string;
  tone: Tone;
  icon: SymbolName;
  /** S-895: it answers while another finger rests on the screen. */
  anyFinger?: boolean;
  onPress: () => void;
}) {
  const { fontScale } = useWindowDimensions();
  const detailLines = wayDetailLines(fontScale);
  return (
    <StaticScope>
      <PressableScale
        anyFinger={anyFinger}
        accessibilityRole="button"
        onPress={onPress}
        style={{
          minHeight: 44,
          paddingVertical: 12,
          gap: 4,
        }}
      >
        <RowMark icon={icon} tone={tone} squareScale={fontScale} />
        <Txt role="cardTitle" maxScale={useWayCap(title)}>
          {title}
        </Txt>
        {detailLines ? (
          <Txt role="secondary" muted numberOfLines={detailLines}>
            {detail}
          </Txt>
        ) : null}
      </PressableScale>
    </StaticScope>
  );
}
/** U4.4 (S-088): one reference in the results; opening it keeps the typed text as a recent search. */
function ResultRow({ entry, query }: { entry: Entry; query: string }) {
  const { locked } = useLock();
  return (
    <EntryRow
      entry={entry}
      flat
      lines={TITLE_LINES}
      onOpen={() => {
        if (!locked) void recordSearch(query).catch(() => {});
      }}
      holds
    />
  );
}
/**
 * U4.4 fix (hierarchy): the last row of the "Your cases" group, a 44 pt row named by its visible text, with a chevron
 * like the Log tab's Logged row (slate, not the accent: a list row, not a text button).
 */
function ShowAllRow({ title, onPress }: { title: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      highlight={useContext(RowBleed)}
      style={{
        minHeight: 44,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
      }}
    >
      <View style={{ flex: 1 }}>
        <Txt size={17}>{title}</Txt>
      </View>
      <Icon name="chevron-right" color={t.muted} />
    </PressableScale>
  );
}
/**
 * U4.4 fix 6 (rule 2): one shortcut in More in Library, a flat row of the grouped list: a slate icon, the title, one line
 * of detail below AX1 (the detail is a place's description, not clinical text) and a chevron; 44 pt at least, named by
 * its visible text. From AX1 it stacks as EntryRow does: a small icon inline above the text, no chevron, no line limit.
 */
function ShortcutRow({
  title,
  detail,
  icon,
  onPress,
}: {
  title: string;
  detail: string;
  icon: SymbolName;
  onPress: () => void;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const stacked = stackedRow(fontScale);
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      highlight={useContext(RowBleed)}
      style={{
        minHeight: 44,
        paddingVertical: 12,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
      }}
    >
      {stacked ? null : <RowMark icon={icon} tone="slate" />}
      <View style={{ flex: 1, gap: 4 }}>
        {stacked ? <RowMark icon={icon} tone="slate" /> : null}
        <Txt role="cardTitle" maxScale={useWayCap(title)}>
          {title}
        </Txt>
        <Txt role="secondary" muted numberOfLines={resultLines(fontScale, false, 1)}>
          {detail}
        </Txt>
      </View>
      {stacked ? null : <Icon name="chevron-right" color={t.muted} />}
    </PressableScale>
  );
}
/** The Library field's input, for the screen that focuses it (U4.4: Library opened from Today's search bar). */
type SearchInput = React.ComponentRef<typeof TextInput>;
/**
 * U4.4 (S-088): Library's search field. It looks like the kit's SearchField (components/ui/clinical.tsx), which U4.4
 * leaves alone (C2.2: both take the shared search well, components/ui/useSearchWell.ts), and adds the keyboard's Search key (onSubmit), a ref the screen focuses (inputRef), and a clear button
 * shown only while there is text. U4.4 fix (native feel): focus shows on the rounded field, as Field's does: a 2 px
 * accent (teal) border at the field's radius. On the web the browser's square outline on the inner input is removed
 * (it ran into the icon and the corners), so this border is the visible focus indicator there too. The extra pixel
 * comes out of the padding and the input's height, so nothing moves on focus.
 */
function LibrarySearchField({
  placeholder = "Search drugs, tools, labs…",
  value,
  onChange,
  onSubmit,
  inputRef,
}: {
  value: string;
  placeholder?: string;
  onChange: (s: string) => void;
  /** The keyboard's Search key. */
  onSubmit: () => void;
  /** Lets the screen focus the field. */
  inputRef: React.RefObject<SearchInput | null>;
}) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  const [focused, setFocused] = useState(false);
  const [room, setRoom] = useState(0);
  const well = useSearchWell(focused);
  return (
    <View style={well.box}>
      <Icon name="search" scale={fontScale} />
      <TextInput
        ref={inputRef}
        {...caret(t)}
        {...placeholderProps(placeholder, value, room, fontScale)}
        onLayout={(e) => setRoom(e.nativeEvent.layout.width)}
        accessibilityLabel="Search names, aliases or topics"
        placeholder={placeholder}
        placeholderTextColor={t.muted}
        value={value}
        onChangeText={onChange}
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        autoCorrect={false}
        spellCheck={false}
        autoCapitalize="none"
        style={well.input}
      />
      {/* U4.4 (S-088): clears the text and keeps the field focused; shown only while there is text. */}
      {value ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          hitSlop={4}
          onPress={() => {
            onChange("");
            inputRef.current?.focus();
          }}
          style={{
            width: 44,
            height: 44,
            marginRight: -12,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="close" />
        </PressableScale>
      ) : null}
    </View>
  );
}
