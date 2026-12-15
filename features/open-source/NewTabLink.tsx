import type { ComponentPropsWithoutRef } from "react";

export const NewTabLink = (props: ComponentPropsWithoutRef<"a">) => (
  <a {...props} target="_blank" rel="nofollow noopener noreferrer" />
);
