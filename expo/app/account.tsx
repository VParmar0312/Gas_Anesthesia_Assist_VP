/**
 * C-06: the optional Gas account, signed in with a code sent by email. One step at a time: address, code, signed in.
 * Everything on the phone works without it (D-03); the account lets server features know whose monthly allowance to
 * use (C-22, D-21). Only the address and the code are sent.
 */
import React, { useEffect, useState } from "react";
import {
  AsyncButton,
  Button,
  Field,
  Notice,
  Screen,
  Txt,
} from "../components/ui";
import {
  cleanCode,
  looksInstitutional,
  normalizeEmail,
  secondsUntilResend,
  SignInStep,
} from "../content/account";
import { sendCode, signOut, verifyCode } from "../services/account";
import { supabase } from "../services/supabase";
import { useAccount } from "../features/useAccount";

export default function AccountScreen() {
  const client = supabase();
  const account = useAccount();
  const [step, setStep] = useState<SignInStep>({ step: "email" });
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [said, setSaid] = useState("");
  const [now, setNow] = useState(() => Date.now());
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

  if (account.email)
    return (
      <Screen title="Account" subtitle={`Signed in as ${account.email}`} back>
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
      </Screen>
    );

  const wait = step.step === "code" ? secondsUntilResend(step.sentAt, now) : 0;
  return (
    <Screen
      title="Account"
      subtitle="Optional. Everything on this phone works without it."
      back
    >
      {!account.loaded ? <Txt muted>Checking this phone…</Txt> : null}
      {said ? <Notice>{said}</Notice> : null}
      {step.step === "email" ? (
        <>
          <Txt>
            Sign in with a code sent to your email. No password. Only your
            address is sent.
          </Txt>
          <Field label="Email address" value={email} onChange={setEmail} />
          {looksInstitutional(email) ? (
            <Txt muted size={15}>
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
              setSaid("Signed in.");
            }}
          />
          <Button
            subtle
            disabled={wait > 0}
            title={
              wait > 0 ? `Send a new code in ${wait} s` : "Send a new code"
            }
            onPress={() =>
              void sendCode(client, step.email).then((r) =>
                r.ok
                  ? setStep({ ...step, sentAt: Date.now() })
                  : setSaid(r.text),
              )
            }
          />
          <Button
            subtle
            title="Use a different address"
            onPress={() => {
              setStep({ step: "email" });
              setCode("");
            }}
          />
        </>
      ) : null}
    </Screen>
  );
}
