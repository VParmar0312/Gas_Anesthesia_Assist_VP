import { requireOptionalNativeModule } from "expo";

/**
 * C1.1 (design rule 11): a native package, loaded the first time it is asked for and only when its native module is in
 * this binary. The files of these packages ask for their native module or view as they load, so a plain import at the
 * top of a file would stop a bundle sent over the air to a binary made before the module was linked. `load` is
 * `() => require("the-package")`, written out at each call so Metro sees the name.
 */
export function optional<T>(module: string, load: () => T): () => T | null {
  let lib: T | null | undefined;
  return () => {
    if (lib === undefined) lib = requireOptionalNativeModule(module) != null ? load() : null;
    return lib;
  };
}
