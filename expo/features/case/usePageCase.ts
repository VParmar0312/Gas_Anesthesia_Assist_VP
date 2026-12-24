import { useContext } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { withCase } from "../../content/routes";
import { ShownCase } from "./usePageState";

/** S-478: the case a page belongs to: the one it shows, else the one its link names. Opened from no case, none. */
export function usePageCase(): string | undefined {
  const shown = useContext(ShownCase);
  const { caseId } = useLocalSearchParams<{ caseId?: string }>();
  return shown ?? (typeof caseId === "string" && caseId ? caseId : undefined);
}

/** S-478: useRouter for a page that may belong to a case: every page it pushes belongs to the same case. */
export function useCaseRouter(): ReturnType<typeof useRouter> {
  const router = useRouter();
  const caseId = usePageCase();
  return { ...router, push: (href, options) => router.push(withCase(href, caseId), options) };
}
