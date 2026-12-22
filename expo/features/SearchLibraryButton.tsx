import { useRouter } from "expo-router";
import { Button } from "../components/ui";

/** S-333: the way on from a page an old link no longer finds. It said to search the library and had no way there. */
export function SearchLibraryButton() {
  const router = useRouter();
  return (
    <Button
      title="Search the library"
      onPress={() => router.dismissTo("/(tabs)/library")}
    />
  );
}
