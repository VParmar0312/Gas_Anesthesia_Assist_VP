// B-37: one lucide icon module at a time (components/ui/icons.ts); each file's default export is a LucideIcon.
declare module "lucide-react-native/dist/esm/icons/*" {
  import type { LucideIcon } from "lucide-react-native";
  const Icon: LucideIcon;
  export default Icon;
}
