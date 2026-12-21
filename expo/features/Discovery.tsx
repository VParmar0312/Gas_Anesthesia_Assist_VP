import React, { useDeferredValue, useMemo, useState } from "react";
import { logView } from "../content/onboarding";
import { useLock, Private } from "./AppLock";
import { usePagedCount } from "../components/ui/usePagedCount";
import { View, Pressable, ScrollView } from "react-native";
import { useRouter, useLocalSearchParams, Href } from "expo-router";
import { ChevronRight } from "../components/ui/icons";
import { catalog, Entry } from "../content/catalog";
import { categoryIcon, roleTone, type Tone } from "../constants/theme";
import { searchCases, searchEntries } from "../services/search";
import type { AcgmeCase } from "../content/acgme/caseModel";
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
import { dayTitleIn } from "../utils/dayTitle";
import { localDate } from "../content/serviceDay";
import {
  Screen,
  Choice,
  sentence,
  Txt,
  Heading,
  useTheme,
  Button,
} from "../components/ui";
import {
  IconBox,
  SymbolName,
  Badge,
  SearchField,
  EmptyState,
  Grid,
  Tile,
} from "../components/ui/clinical";
import { appstoreRoutes } from "../content/appstore/library";
/** S-009: the App Store screens drawn as tiles at the top of Tools (the grid below in Discovery). */
export const TOOL_TILE_IDS = ["gas-calculators", "gas-pediatric", "gas-drugs", "gas-crisis"];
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
}: {
  entry: Entry;
  onOpen?: () => void;
  /** A row inside a Panel (rule 2): no box of its own and no side padding; PanelRows draws the hairline between rows. */
  flat?: boolean;
  /** U4.5 (S-089): a row that opens a screen of its own (a v1.0.0 crisis protocol); it is not recorded as recent. */
  href?: Href;
  /** U4.5 (S-089): no kind line, for a list whose title already names the kind (the crisis list). */
  hideKind?: boolean;
}) {
  const { locked } = useLock();
  const router = useRouter(),
    t = useTheme(),
    // U2.3 (S-077, D-60): rose only for a crisis protocol; every other row is slate and told apart by its icon.
    tone: Tone = entry.kind === "crisis" ? roleTone.danger : "slate",
    icon: SymbolName =
      entry.kind === "drug" ? categoryIcon(entry.summary, "pill") : (icons[entry.kind] ?? "book");
  return (
    <Pressable
      accessibilityRole="button"
      // B-25: named by its visible text (kind unless hidden, title, summary) so the spoken name contains what is on screen.
      onPress={() => {
        onOpen?.();
        if (href) return router.push(href);
        if (!locked) void recordRecent(entry.id).catch(() => {});
        router.push(entryRoute(entry));
      }}
      style={({ pressed }) => ({
        ...(flat
          ? { paddingVertical: 12, minHeight: 64, opacity: pressed ? 0.75 : 1 }
          : {
              borderWidth: 1,
              borderLeftWidth: 4,
              borderColor: t.tones[tone].line,
              backgroundColor: pressed ? t.tones[tone].fill : t.surface,
              borderRadius: 22,
              padding: 16,
              minHeight: 82,
            }),
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
      })}
    >
      <IconBox icon={icon} tone={tone} />
      <View style={{ flex: 1, gap: 4 }}>
        {!hideKind && (
          <Txt size={12} muted>
            {entry.kind.toUpperCase()}
          </Txt>
        )}
        <Txt size={17} bold>
          {entry.title}
        </Txt>
        <Txt size={13} muted>
          {entry.summary}
        </Txt>
      </View>
      <ChevronRight size={18} color={t.tones[tone].ink} />
    </Pressable>
  );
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
  const t = useTheme(),
    tone = "slate" as const;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onOpen ?? (() => setExpanded(!expanded))}
      accessibilityState={onOpen ? undefined : { expanded }}
      style={({ pressed }) => ({
        borderWidth: 1,
        borderLeftWidth: 4,
        borderColor: t.tones[tone].line,
        backgroundColor: pressed ? t.tones[tone].fill : t.surface,
        borderRadius: 22,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 82,
      })}
    >
      <IconBox icon="check" tone={tone} />
      <View style={{ flex: 1, gap: 4 }}>
        <Txt size={12} muted>
          YOUR CASE
        </Txt>
        <Txt size={17} bold>
          {title}
        </Txt>
        <Txt size={13} muted>
          {detail}
        </Txt>
        {expanded && extra && <Txt size={15}>{extra}</Txt>}
      </View>
      <ChevronRight size={18} color={t.tones[tone].ink} />
    </Pressable>
  );
}
/** How many of the resident's cases show above the references (B-30). */
const CASE_HITS = 5;
/** How many catalog entries render at a time (B-39). */
const CATALOG_PAGE = 40;

// A lock transition discards both the typed and deferred queries, including any recent search.
export default function Discovery(
  props: React.ComponentProps<typeof SearchPage>,
) {
  const { locked } = useLock();
  return <SearchPage key={locked ? "public" : "private"} {...props} />;
}
function SearchPage({
  initialKind = "all",
  title = "Library",
  lead,
}: {
  initialKind?: string;
  title?: string;
  /** Shown above the search (the Plan tab puts Tonight's board here). */
  lead?: React.ReactNode;
}) {
  const { locked } = useLock();
  const params = useLocalSearchParams<{ kind?: string }>(),
    router = useRouter();
  // A link to the drug list (?kind=drug) or to the procedure setups (?kind=procedure, Plan's "Find a procedure", U4.1)
  // opens that kind with no class filter and an empty search, also when Library is already open; adjusted during
  // render when the link changes (React: "adjusting state when a prop changes").
  const kindLink =
    initialKind === "all" && (params.kind === "drug" || params.kind === "procedure") ? params.kind : undefined;
  const [query, setQuery] = useState(""),
    [kind, setKind] = useState(kindLink ?? initialKind),
    [category, setCategory] = useState("All classes");
  const [lastKindLink, setLastKindLink] = useState(kindLink);
  if (kindLink !== lastKindLink) {
    setLastKindLink(kindLink);
    if (kindLink) {
      setKind(kindLink);
      setCategory("All classes");
      setQuery("");
    }
  }
  const { data: p, loaded: prefsLoaded, error: prefsError } = useStore(preferencesStore);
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
    () =>
      searchEntries(catalog, deferredQuery, kind, notesById).filter(
        (e) =>
          (kind !== "drug" ||
            category === "All classes" ||
            e.summary === category) &&
          // S-009 (one entry per concept): while the Tools tiles show, their four App Store screens are not listed
          // again below them; a search still finds them.
          !(title === "Tools" && !deferredQuery && TOOL_TILE_IDS.includes(e.id)),
      ),
    [deferredQuery, kind, category, notesById, title],
  );
  // B-30: prepared cases (with their notes and plan) and logged cases match the same search. A logged case that came
  // from a prepared case (same random label) shows once, as the prepared case, which has its own page.
  const { data: prepared } = useStore(workspaceStore);
  const { data: logged } = useStore(acgmeCaseStore);
  const caseHits = useMemo(() => {
    if (locked || kind !== "all") return [];
    const ids = new Set(prepared.map((w) => w.draft.caseId));
    type Hit = {
      key: string;
      c: AcgmeCase;
      title: string;
      more?: string;
      open?: Href;
    };
    const all: Hit[] = [
      ...prepared.map((w) => ({
        key: `w-${w.id}`,
        c: w.draft,
        title: w.draft.procedure || caseSummary(w.draft),
        more: `${w.notes ?? ""} ${w.planText ?? ""}`,
        open: `/case/${w.id}` as Href,
      })),
      ...logged
        .filter((c) => !ids.has(c.caseId))
        .map((c) => ({
          key: `l-${c.caseId}`,
          c,
          title: c.procedure || caseSummary(c),
          open: logView(p.role).acgme
            ? (`/file/${c.caseId}` as Href)
            : undefined,
        })),
    ];
    return searchCases(all, deferredQuery, (h) => h);
  }, [prepared, logged, deferredQuery, kind, locked, p.role]);
  const [caseCount, moreCases] = usePagedCount(
    deferredQuery + "\n" + kind,
    CASE_HITS,
  );
  const [shown, showMore] = usePagedCount(
    `${deferredQuery}\n${kind}\n${category}`,
    CATALOG_PAGE,
  );
  const categories = [
    "All classes",
    ...new Set(catalog.filter((e) => e.kind === "drug").map((e) => e.summary)),
  ];
  return (
    <Screen
      title={title}
      subtitle={
        title === "Tools"
          ? "See the inputs. Understand the result."
          : title === "Plan"
            ? "Equipment, context and a shared plan."
            : "Clinical context, a little easier to find."
      }
    >
      {lead}
      <SearchField
        value={query}
        onChange={setQuery}
        placeholder={kind === "procedure" ? "Search procedures…" : undefined}
      />
      {!locked && !query && searches.length > 0 && (
        <>
          <Txt muted size={13}>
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
            <Button
              title="Clear recent searches"
              subtle
              onPress={() => {
                void searchStore.update(() => []).catch(() => {});
              }}
            />
          </View>
        </>
      )}
      <Choice
        label="Browse by type"
        display={sentence}
        value={kind}
        onChange={(v) => {
          setKind(v);
          setCategory("All classes");
        }}
        options={["all", "procedure", "drug", "lab", "topic", "tool", "crisis"]}
      />
      {kind === "drug" && (
        <>
          <Txt bold size={15}>
            Drug class
          </Txt>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}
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
      {/* U2.3b (S-077, D-60): every category tile is slate and told apart by its icon; rose only for Crisis protocols.
          Amber here read as the caution it means on drug pages. */}
      {!query && title === "Tools" && (
        <Grid>
          <Tile
            title="Clinical calculators"
            subtitle="Weight, fluids, blood, LA, MAC, PONV, drips, antibiotics"
            icon="calculator"
            tone="slate"
            onPress={() => router.push("/appstore/calculators")}
          />
          <Tile
            title="Pediatric sizing"
            subtitle="ETT, LMA, blade, doses"
            icon="baby"
            tone="slate"
            onPress={() => router.push("/appstore/pediatric")}
          />
          <Tile
            title="Drug reference"
            subtitle="67 drugs and anticoagulation"
            icon="pill"
            tone="slate"
            onPress={() => router.push("/appstore/references")}
          />
          <Tile
            title="Crisis protocols"
            subtitle="13 step-by-step protocols"
            icon="crisis"
            tone="rose"
            onPress={() => router.push("/appstore/crisis")}
          />
        </Grid>
      )}
      {!query && title === "Prepare" && (
        <Grid>
          <Tile
            title="Room setup"
            subtitle="Resume your preparation"
            icon="check"
            tone="slate"
            onPress={() => router.push("/preflight")}
          />
          <Tile
            title="Pediatric sizing"
            subtitle="ETT, LMA, blade, doses"
            icon="baby"
            tone="slate"
            onPress={() => router.push("/appstore/pediatric")}
          />
          <Tile
            title="Pediatric checklist"
            subtitle="Saved age, weight & checks"
            icon="list"
            tone="slate"
            onPress={() => router.push("/pediatric-setup")}
          />
          <Tile
            title="Airway assessment"
            subtitle="Mallampati, LEMON, STOP-Bang"
            icon="airway"
            tone="slate"
            onPress={() => router.push("/appstore/airway")}
          />
        </Grid>
      )}
      {!query && kind === "all" && (
        <>
          <Grid>
            <Tile
              title="Pharmacology"
              subtitle="Source-linked drug cards"
              tone="slate"
              icon="pill"
              onPress={() => setKind("drug")}
            />
            <Tile
              title="Labs & ABG"
              subtitle="Interpretation & arithmetic"
              tone="slate"
              icon="lab"
              onPress={() => router.push("/library/labs")}
            />
            <Tile
              title="Anticoagulation"
              subtitle="Match the exact scenario"
              tone="slate"
              icon="clock"
              onPress={() => router.push("/library/anticoag")}
            />
            <Tile
              title="Cheat sheets"
              subtitle="Doses, limits and first steps on one screen"
              tone="slate"
              icon="book"
              onPress={() => router.push("/library/cheat-sheets")}
            />
            {/* S-006: the airway assessment and its observations and OSA screening moved here from Today's tiles. */}
            <Tile
              title="Airway"
              subtitle="Observations & OSA"
              tone="slate"
              icon="airway"
              onPress={() => router.push("/airway-assessment")}
            />
          </Grid>
          <Private fallback={null}>
            <Heading>Favorites</Heading>
            {p.favorites.length ? (
              catalog
                .filter((e) => p.favorites.includes(e.id))
                .map((e) => <EntryRow entry={e} key={e.id} />)
            ) : prefsLoaded && !prefsError ? (
              <Txt muted size={15}>
                Save useful references from their detail pages.
              </Txt>
            ) : null}
            {/* S-006: recently opened references moved here from Today. */}
            {p.recents.length ? <Heading>Recently opened</Heading> : null}
            {p.recents
              .slice(0, 4)
              .map((id) => catalog.find((e) => e.id === id))
              .filter((e) => !!e)
              .map((e) => (
                <EntryRow entry={e} key={`recent-${e.id}`} />
              ))}
          </Private>
        </>
      )}
      {caseHits.length > 0 && (
        <>
          <Heading>{`Your cases (${caseHits.length})`}</Heading>
          {caseHits.slice(0, caseCount).map((h) => (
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
          {caseHits.length > caseCount && (
            <Button
              title={`Show more cases (${caseCount} of ${caseHits.length} shown)`}
              subtle
              onPress={moreCases}
            />
          )}
        </>
      )}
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
        <Badge label="OFFLINE COLLECTION" />
      </View>
      {entries.slice(0, shown).map((e) => (
        <EntryRow
          key={e.id}
          entry={e}
          onOpen={() => {
            if (!locked) void recordSearch(query).catch(() => {});
          }}
        />
      ))}
      {entries.length > shown && (
        <Button
          title={`Show ${Math.min(CATALOG_PAGE, entries.length - shown)} more (${shown} of ${entries.length} shown)`}
          subtle
          onPress={showMore}
        />
      )}
      {!entries.length && (
        <>
          <EmptyState
            title="No matching references"
            detail="Try a generic name, abbreviation, or a different content type."
            icon="book"
          />
          <Button
            title="Clear search and filters"
            subtle
            onPress={() => {
              setQuery("");
              setKind(initialKind);
              setCategory("All classes");
            }}
          />
        </>
      )}
      <Txt muted size={12}>
        Content is bundled for offline access. External sources require a
        connection. Review states are shown within each reference.
      </Txt>
    </Screen>
  );
}
