import { type ReactNode, ViewTransition } from "react";

interface RouteTransitionProps {
  children: ReactNode;
}

export const RouteTransition = ({ children }: RouteTransitionProps) => (
  <ViewTransition default="none" update="hl-route">
    {children}
  </ViewTransition>
);
