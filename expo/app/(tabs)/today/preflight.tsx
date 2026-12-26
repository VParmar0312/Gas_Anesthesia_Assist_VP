import React, { useState } from "react";
import {
  Screen,
  Txt,
  Heading,
  Check,
  AsyncButton,
  Notice,
  Field,
  Card,
  Choice,
  Button,
  CitationPanel,
} from "../../../components/ui";
import { useCaseRouter } from "../../../features/case/usePageCase";
import { StoreUnread } from "../../../features/StoreHealth";
import { View } from "react-native";
import {
  checklistStore,
  freshSession,
  preferencesStore,
  useStore,
} from "../../../services/data";
import {
  preparationItems,
  checklistProgress,
} from "../../../content/preparation";
import { Panel, PanelRows, Progress, type SymbolName } from "../../../components/ui/clinical";
import {
  caseTypeRooms,
  caseTypeItems,
  roomGroups,
} from "../../../content/roomSetup";
import { setupEntries } from "../../../content/setupEntries";
import {
  CHECKOUT_MODES,
  CHECKOUT_SOURCES,
  checkoutSession,
  resetCaseCheckout,
  type CheckoutMode,
} from "../../../content/machineCheckout";
import { stampTitle } from "../../../utils/dayTitle";
// U2.3c (S-133, D-60): the room's panels are all slate, so each is told apart by its own icon, not by colour.
const groupIcon: Record<string, SymbolName> = {
  "Machine & monitoring": "activity",
  "Suction & airway": "airway",
  "Access & medications": "pill",
  "Special equipment & rescue": "layers",
};
const GENERAL = "General only";
const items = preparationItems.map((i) => [i.id, i.label]);
export default function Preparation() {
  const { data: s, loaded, error } = useStore(checklistStore),
    { data: p } = useStore(preferencesStore);
  const [custom, setCustom] = useState(""),
    [failure, setFailure] = useState(""),
    [reset, setReset] = useState(false),
    [typeLabel, setTypeLabel] = useState(GENERAL),
    [mode, setMode] = useState<CheckoutMode>("daily");
  const router = useCaseRouter();
  const room = caseTypeRooms.find((r) => r.label === typeLabel);
  const typeItems = room ? caseTypeItems(room.id) : [];
  const stale =
    new Date(s.startedAt).toDateString() !== new Date().toDateString();
  const checkout = checkoutSession(mode);
  const [confirmNext, setConfirmNext] = useState(false);
  const completed = checkout.filter((item) =>
    s.checked.includes(item.id),
  ).length;
  const all = [
    ...items,
    ...checkout.map((i) => [i.id, i.task]),
    ...typeItems.map((i) => [i.id, i.label]),
    ...s.custom.map((label, i) => [`custom-${i}`, label]),
  ];
  const toggle = (id: string) => {
    setFailure("");
    void checklistStore
      .update((v) => ({
        ...v,
        checked: v.checked.includes(id)
          ? v.checked.filter((x) => x !== id)
          : [...v.checked, id],
      }))
      .catch((e) => setFailure(e.message));
  };
  return (
    <Screen
      title="Room preparation"
      subtitle="Checks are kept with this preparation session until you start a new one."
      back
    >
      <StoreUnread store={checklistStore} />
      {failure ? <Notice error>{failure}</Notice> : null}
      <Card>
        <Txt bold>Session started {stampTitle(s.startedAt)}</Txt>
        <Txt>
          {s.checked.filter((id) => all.some(([key]) => key === id)).length} /{" "}
          {all.length} items checked
        </Txt>
        <Txt muted>
          Completion records your checks; it does not certify room or patient
          readiness.
        </Txt>
      </Card>
      {stale && (
        <Notice caution>
          Previous-day session. Start a new session before using this checklist
          for current preparation.
        </Notice>
      )}
      <Progress
        label="Session checks"
        value={
          checklistProgress(
            s,
            undefined,
            [...checkout, ...typeItems].map((i) => i.id),
          ).done
        }
        total={all.length}
      />
      {[...new Set(preparationItems.map((i) => i.group))].map((group) => {
        const groupItems = preparationItems.filter((i) => i.group === group);
        return (
          <Panel
            key={group}
            title={group}
            tone={groupItems[0].tone}
            icon={groupIcon[group] ?? "book"}
          >
            <PanelRows bleed={16}>
              {groupItems.map(({ id, label }) => (
                <Check
                  key={id}
                  flat
                  label={label}
                  checked={s.checked.includes(id)}
                  disabled={!loaded || stale || !!error}
                  onPress={() => toggle(id)}
                />
              ))}
            </PanelRows>
          </Panel>
        );
      })}
      <Panel title="Anesthesia machine checkout" tone="slate" icon="check">
        <Txt muted>
          The 2008 ASA checkout list. Your machine&apos;s manual and your
          department&apos;s checklist come first; many machines run some of
          these steps themselves.
        </Txt>
        <Choice
          label="Checkout for"
          options={CHECKOUT_MODES.map((m) => m.label)}
          value={CHECKOUT_MODES.find((m) => m.id === mode)?.label ?? ""}
          onChange={(label) => {
            setConfirmNext(false);
            setMode(
              CHECKOUT_MODES.find((m) => m.label === label)?.id ?? "daily",
            );
          }}
        />
        <Txt
          bold
        >{`${mode === "case" ? "Before this case" : "Daily checkout"} · ${completed} of ${checkout.length} checked`}</Txt>
        {mode === "case" && (
          <>
            <Txt muted>
              Start the next case to clear these checks. Daily checks and room
              items stay as they are.
            </Txt>
            {confirmNext && loaded && !stale && !error ? (
              <>
                <AsyncButton
                  title="Clear these checks for the next case"
                  action={async () => {
                    await checklistStore.update((v) => ({
                      ...v,
                      checked: resetCaseCheckout(v.checked),
                    }));
                    setConfirmNext(false);
                  }}
                />
                <Button
                  subtle
                  title="Keep these checks"
                  onPress={() => setConfirmNext(false)}
                />
              </>
            ) : (
              <Button
                subtle
                title="Start the next case"
                disabled={!completed || !loaded || stale || !!error}
                onPress={() => setConfirmNext(true)}
              />
            )}
          </>
        )}
        <PanelRows bleed={16}>
          {checkout.map((i) => (
            <View key={i.id} style={{ paddingBottom: 8 }}>
              <Check
                flat
                label={i.task}
                checked={s.checked.includes(i.id)}
                disabled={!loaded || stale || !!error}
                onPress={() => toggle(i.id)}
              />
              <Txt muted>
                {i.how} ({i.who})
              </Txt>
            </View>
          ))}
        </PanelRows>
        <CitationPanel ids={CHECKOUT_SOURCES} />
      </Panel>
      <Choice
        label="Add room items for a case type"
        options={[GENERAL, ...caseTypeRooms.map((r) => r.label)]}
        value={typeLabel}
        onChange={setTypeLabel}
      />
      {room && (
        <Panel title={`${room.label} room`} tone="slate" icon="plan">
          {roomGroups.map((group) => {
            const groupItems = typeItems.filter((i) => i.group === group);
            return groupItems.length ? (
              <React.Fragment key={group}>
                <Txt bold>{group}</Txt>
                <PanelRows bleed={16}>
                  {groupItems.map(({ id, label }) => (
                    <Check
                      key={id}
                      flat
                      label={label}
                      checked={s.checked.includes(id)}
                      disabled={!loaded || stale || !!error}
                      onPress={() => toggle(id)}
                    />
                  ))}
                </PanelRows>
              </React.Fragment>
            ) : null;
          })}
          <Txt muted>
            From the room sections of these case setups; open one for the full
            plan.
          </Txt>
          {room.setups.map((id) => (
            <Button
              key={id}
              title={
                setupEntries
                  .find((e) => e.id === id)
                  ?.title.replace(/: case setup$/, "") ?? id
              }
              subtle
              onPress={() => router.push(`/library/${id}`)}
            />
          ))}
          <CitationPanel ids={room.sources} />
        </Panel>
      )}
      {!!s.custom.length && (
        <Panel title="Your local checks" tone="slate" icon="you">
          <PanelRows bleed={16}>
            {s.custom.map((label, i) => (
              <Check
                key={i}
                flat
                label={label}
                checked={s.checked.includes(`custom-${i}`)}
                disabled={!loaded || stale || !!error}
                onPress={() => toggle(`custom-${i}`)}
              />
            ))}
          </PanelRows>
        </Panel>
      )}
      <Heading>Local preparation notes</Heading>
      <Txt>
        {p.concentrations ||
          "No local concentrations saved. Verify each product and local preparation policy."}
      </Txt>
      <Field
        label="Add a reusable local checklist item (no patient details)"
        value={custom}
        onChange={setCustom}
      />
      <AsyncButton
        title="Add item"
        action={async () => {
          if (!custom.trim()) throw Error("Enter an item.");
          if (custom.length > 160) throw Error("Use 160 characters or fewer.");
          await checklistStore.update((v) => ({
            ...v,
            custom: [...v.custom, custom.trim()],
          }));
          setCustom("");
        }}
      />
      {!reset ? (
        <AsyncButton
          title="Start new preparation session"
          action={async () => setReset(true)}
        />
      ) : (
        <Notice caution>
          <Txt>
            Clear all checkmarks and start a new session? Custom checklist items
            will be kept.
          </Txt>
          <AsyncButton
            title="Confirm new session"
            action={async () => {
              await checklistStore.update((v) => ({
                ...freshSession(),
                custom: v.custom,
              }));
              setReset(false);
            }}
          />
          <AsyncButton
            title="Keep current session"
            action={async () => setReset(false)}
          />
        </Notice>
      )}
    </Screen>
  );
}
