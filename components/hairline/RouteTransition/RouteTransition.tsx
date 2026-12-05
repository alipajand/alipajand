import { type ReactNode, ViewTransition } from "react";

interface RouteTransitionProps {
  children: ReactNode;
}

/**
 * Cross-fades page content on client navigation with the View Transitions API, through
 * React's <ViewTransition>. The old page fades out in --duration-micro and the new one rises in
 * over --duration-layout (keyframes in app/globals.css). Browsers without the API, reduced
 * motion and no-JavaScript navigations simply swap pages. React starts the transition at
 * commit, after the next page has loaded, so it never delays navigation.
 */
export const RouteTransition = ({ children }: RouteTransitionProps) => (
  <ViewTransition default="none" update="hl-route">
    {children}
  </ViewTransition>
);
