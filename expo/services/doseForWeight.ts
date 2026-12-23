/** S-098: the one hook that reads the doseForWeight flag. Screens import this, never services/flags (S-073). */
import { useFlags } from "./flags";

export const useDoseForWeight = (): boolean => useFlags().doseForWeight;
