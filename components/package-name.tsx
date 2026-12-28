import { Fragment } from "react";

/** The name of a package. A long one breaks after an underscore and not inside a word. */
export function PackageName({ name }: { name: string }) {
  return name.split("_").map((part, i) => (
    <Fragment key={part}>
      {i > 0 && (
        <>
          _<wbr />
        </>
      )}
      {part}
    </Fragment>
  ));
}
