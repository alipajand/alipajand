import { NAVIGATION_TREE } from "data/architectureLab/routing";
import {
  planNavigation,
  type NavigationOptions,
} from "features/playground/architecture/model/routing";

export const NAVIGATION_PATHS = NAVIGATION_TREE.routes.map((route) => route.path);

export const navigationPlan = (from: string, to: string, options: NavigationOptions) =>
  from === to ? null : planNavigation(NAVIGATION_TREE, from, to, options);
