/**
 * C-06: the optional Gas account, signed in with a code sent by email. One step at a time: address, code, signed in.
 * Everything on the phone works without it (D-03); the account lets server features know whose monthly allowance to
 * use (C-22, D-21). Only the address and the code are sent.
 *
 * C-08 (App Store guideline 5.1.1(v)): a signed-in resident can delete the account here. A confirm step says what is
 * deleted (the account and its profile; AI usage records are kept
 * without the account, for the spending limit) and what stays (everything on this phone, unless they also tick the
 * separate erase choice, off by default). Nothing on the phone changes unless the server confirms the deletion.
 */
import React, { useEffect, useRef, useState } from "react";
import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import {
  AsyncButton,
  Button,
  Check,
  Field,
  Heading,
  Notice,
  Screen,
  Txt,
  ScreenSkeleton,
} from "../components/ui";
import { useLoadingHold, useShapeDrawn } from "../components/ui/useLoadingHold";
import {
  cleanCode,
  DELETE_ACCOUNT,
  looksInstitutional,
  normalizeEmail,
  secondsUntilResend,
  SignInStep,
} from "../content/account";
import {
  deleteMyAccount,
  eraseGas,
  sendCode,
  signOut,
  verifyCode,
} from "../services/account";
import { answerHold } from "../content/answerHold";
import { forgetSheets } from "../content/sheetHold";
import { afterLog } from "../services/afterLog";
import { captureNote } from "../services/captureNote";
import { allStores, gasStorage, scheduleStore } from "../services/data";
import { keychain, supabase } from "../services/supabase";
import { chunkedStore, functionInvoker } from "../services/supabaseCore";
import { linkKey } from "../services/scheduleFeedCore";
import { useAccount } from "../features/useAccount";

export default function AccountScreen() {
  const client = supabase();
  const account = useAccount();
  const ready = useLoadingHold(account.loaded);
  const drawn = useShapeDrawn(ready);
  const [step, setStep] = useState<SignInStep>({ step: "email" });
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [said, setSaid] = useState("");
  /** S-872: `said` is a refusal (a new code that was not sent), so it is drawn as an error. */
  const [refused, setRefused] = useState(false);
  /** S-888 (10): the code screen in hand. An answer that comes after it was left is no longer this screen's to show. */
  const screen = useRef(0);
  const say = (text: string, refusal = false) => {
    setSaid(text);
    setRefused(refusal);
  };
  const [now, setNow] = useState(() => Date.now());
  const [deleting, setDeleting] = useState(false);
  const [erase, setErase] = useState(false);
  useEffect(() => {
    if (step.step !== "code") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [step.step]);

  if (!client)
    return (
      <Screen title="Account" subtitle="Optional" back>
        <Txt>
          Sign-in is not available in this version. Everything on this phone
          works without an account.
        </Txt>
      </Screen>
    );

  if (!ready)
    return (
      <Screen title="Account" subtitle="Optional. Everything on this phone works without it." back>
        <ScreenSkeleton shape="form" label="Checking this phone for your account" />
      </Screen>
    );

  if (account.email)
    return (
      <Screen title="Account" subtitle={`Signed in as ${account.email}`} back arrived={drawn}>
        {said ? <Notice>{said}</Notice> : null}
        <Txt>
          Your account lets Gas build suggestions for a case from your
          de-identified plan and keeps that use within your monthly allowance.
          Your cases stay on this phone.
        </Txt>
        <AsyncButton
          title="Sign out on this phone"
          action={async () => {
            const r = await signOut(client);
            if (!r.ok) throw Error(r.text);
            setStep({ step: "email" });
            setCode("");
            setSaid("");
          }}
        />
        {!deleting ? (
          <Button
            title={DELETE_ACCOUNT.open}
            subtle
            danger
            onPress={() => {
              setErase(false);
              setSaid("");
              setDeleting(true);
            }}
          />
        ) : (
          <>
            <Heading>{DELETE_ACCOUNT.title}</Heading>
            <Txt>{DELETE_ACCOUNT.deletes}</Txt>
            <Txt>{DELETE_ACCOUNT.stays}</Txt>
            <Check
              label={DELETE_ACCOUNT.eraseChoice}
              checked={erase}
              onPress={() => setErase((v) => !v)}
            />
            {erase ? <Txt>{DELETE_ACCOUNT.eraseLeaves}</Txt> : null}
            <AsyncButton
              title={
                erase ? DELETE_ACCOUNT.confirmErase : DELETE_ACCOUNT.confirm
              }
              busyTitle={DELETE_ACCOUNT.busy}
              danger
              action={async () => {
                const r = await deleteMyAccount(
                  {
                    invoke: functionInvoker(client, "delete-account"),
                    signOut: () => signOut(client),
                    erasePhone: async () => {
                      await scheduleStore.load();
                      afterLog.forget();
                      answerHold.forget();
                      forgetSheets();
                      const k = keychain();
                      await eraseGas(gasStorage, {
                        stores: [...allStores.map(({ store }) => store), captureNote],
                        links: k ? chunkedStore(k) : null,
                        linkKeys: scheduleStore
                          .snapshot()
                          .data.feeds.map((f) => linkKey(f.id)),
                        // Gas schedules only its own reminders (FilingReminder.tsx), so cancelling all of them is safe.
                        notifications:
                          Platform.OS === "ios" || Platform.OS === "android"
                            ? {
                                cancelAll:
                                  Notifications.cancelAllScheduledNotificationsAsync,
                              }
                            : null,
                      });
                    },
                  },
                  { confirmed: true, erasePhone: erase },
                );
                if (!r.ok) throw Error(r.text);
                setDeleting(false);
                setErase(false);
                setStep({ step: "email" });
                setCode("");
                say(r.text);
              }}
            />
            <Button
              title={DELETE_ACCOUNT.cancel}
              subtle
              onPress={() => {
                setDeleting(false);
                setErase(false);
              }}
            />
          </>
        )}
      </Screen>
    );

  const wait = step.step === "code" ? secondsUntilResend(step.sentAt, now) : 0;
  return (
    <Screen
      title="Account"
      subtitle="Optional. Everything on this phone works without it."
      back
      arrived={drawn}
    >
      {said && refused ? <Notice error>{said}</Notice> : null}
      {said && !refused ? <Notice>{said}</Notice> : null}
      {step.step === "email" ? (
        <>
          <Txt>
            Sign in with a code sent to your email. No password. Only your
            address is sent.
          </Txt>
          <Field label="Email address" value={email} onChange={setEmail} />
          {looksInstitutional(email) ? (
            <Txt muted role="body">
              A personal address keeps working after training ends.
            </Txt>
          ) : null}
          <AsyncButton
            title="Email me a code"
            action={async () => {
              const r = await sendCode(client, email);
              if (!r.ok) throw Error(r.text);
              setStep({
                step: "code",
                email: normalizeEmail(email),
                sentAt: Date.now(),
              });
              setSaid("");
            }}
          />
        </>
      ) : step.step === "code" ? (
        <>
          <Txt>{`Enter the code sent to ${step.email}.`}</Txt>
          <Field
            label="Code from the email"
            value={code}
            onChange={(v) => setCode(cleanCode(v).slice(0, 10))}
            keyboard="decimal-pad"
          />
          <AsyncButton
            title="Sign in"
            action={async () => {
              const r = await verifyCode(client, step.email, code);
              if (!r.ok) throw Error(r.text);
              screen.current += 1;
              say("Signed in.");
            }}
          />
          <Button
            subtle
            disabled={wait > 0}
            title={
              wait > 0 ? `Send a new code in ${wait} s` : "Send a new code"
            }
            onPress={() => {
              const asked = screen.current;
              void sendCode(client, step.email).then((r) => {
                // S-888 (10): signed in since, or another address: not the code screen this was asked from.
                if (asked !== screen.current) return;
                if (r.ok) setStep({ ...step, sentAt: Date.now() });
                // S-872: a code that was sent takes the refusal before it off the page.
                say(r.ok ? "" : r.text, !r.ok);
              });
            }}
          />
          <Button
            subtle
            title="Use a different address"
            onPress={() => {
              screen.current += 1;
              setStep({ step: "email" });
              setCode("");
              say("");
            }}
          />
        </>
      ) : null}
    </Screen>
  );
}
