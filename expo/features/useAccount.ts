/** C-06: the signed-in address for screens, kept current by Supabase Auth's state events. */
import { useEffect, useState } from "react";
import { supabase } from "../services/supabase";
import { currentEmail } from "../services/account";

export function useAccount(): {
  available: boolean;
  loaded: boolean;
  email: string | null;
} {
  const client = supabase();
  const [state, setState] = useState<{ loaded: boolean; email: string | null }>(
    { loaded: !client, email: null },
  );
  useEffect(() => {
    if (!client) return;
    let live = true;
    void currentEmail(client).then(
      (email) => live && setState({ loaded: true, email }),
      // C2.4: a session that cannot be read must not leave the page on its loading shape for good.
      () => live && setState((s) => ({ ...s, loaded: true })),
    );
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (live) setState({ loaded: true, email: session?.user.email ?? null });
    });
    return () => {
      live = false;
      data.subscription.unsubscribe();
    };
  }, [client]);
  return { available: !!client, ...state };
}
