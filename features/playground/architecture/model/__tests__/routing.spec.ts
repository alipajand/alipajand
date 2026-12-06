/**
 * @jest-environment node
 */
import { planNavigation, type RouteTree } from "features/playground/architecture/model/routing";

const TREE: RouteTree = {
  nodes: {
    root: { id: "root", file: "app/layout.tsx", kind: "layout", segment: "" },
    home: { id: "home", file: "app/page.tsx", kind: "page", segment: "" },
    dash: { id: "dash", file: "app/dashboard/layout.tsx", kind: "layout", segment: "dashboard" },
    overview: {
      id: "overview",
      file: "app/dashboard/page.tsx",
      kind: "page",
      segment: "dashboard",
      dynamic: true,
    },
    invoices: {
      id: "invoices",
      file: "app/dashboard/invoices/page.tsx",
      kind: "page",
      segment: "dashboard/invoices",
      dynamic: true,
    },
    settingsTemplate: {
      id: "settingsTemplate",
      file: "app/settings/template.tsx",
      kind: "template",
      segment: "settings",
    },
    settings: { id: "settings", file: "app/settings/page.tsx", kind: "page", segment: "settings" },
    billing: {
      id: "billing",
      file: "app/settings/billing/page.tsx",
      kind: "page",
      segment: "settings/billing",
    },
  },
  routes: [
    { path: "/", chain: ["root", "home"] },
    { path: "/dashboard", chain: ["root", "dash", "overview"] },
    { path: "/dashboard/invoices", chain: ["root", "dash", "invoices"] },
    { path: "/settings", chain: ["root", "settingsTemplate", "settings"] },
    { path: "/settings/billing", chain: ["root", "settingsTemplate", "billing"] },
  ],
  boundaries: { loading: ["dashboard"], error: ["dashboard"] },
};

const quick = { slow: false, fail: false };
const outcomes = (plan: ReturnType<typeof planNavigation>) =>
  Object.fromEntries(plan.segments.map((segment) => [segment.node.id, segment.outcome]));
const kinds = (plan: ReturnType<typeof planNavigation>) => plan.steps.map((step) => step.kind);

describe("planNavigation", () => {
  it("keeps shared layouts and renders the new page", () => {
    const plan = planNavigation(TREE, "/dashboard", "/dashboard/invoices", quick);
    expect(outcomes(plan)).toEqual({
      root: "kept",
      dash: "kept",
      invoices: "rendered",
      overview: "unmounted",
    });
  });

  it("mounts layouts that the previous route did not have and unmounts the ones it leaves", () => {
    const plan = planNavigation(TREE, "/", "/dashboard", quick);
    expect(outcomes(plan)).toMatchObject({ root: "kept", dash: "mounted", home: "unmounted" });
  });

  it("prefetches a static route in full and a dynamic one down to its loading boundary", () => {
    expect(kinds(planNavigation(TREE, "/", "/settings", quick))[0]).toBe("prefetch-full");
    const dynamic = planNavigation(TREE, "/", "/dashboard", quick);
    expect(dynamic.steps[0]).toEqual({ kind: "prefetch-partial", file: "dashboard/loading.tsx" });
  });

  it("shows the loading fallback for slow dynamic data and streams the page in", () => {
    expect(
      kinds(planNavigation(TREE, "/dashboard", "/dashboard/invoices", { slow: true, fail: false }))
    ).toEqual(["prefetch-partial", "keep-layouts", "show-fallback", "stream-page", "show-page"]);
  });

  it("keeps the old page on screen when a slow dynamic route has no loading boundary", () => {
    const tree = { ...TREE, boundaries: { ...TREE.boundaries, loading: [] } };
    const plan = planNavigation(tree, "/", "/dashboard", { slow: true, fail: false });
    expect(kinds(plan)).toContain("wait-old-page");
    expect(kinds(plan)[0]).toBe("prefetch-none");
  });

  it("catches a page error in the nearest error boundary and falls back to the root otherwise", () => {
    const caught = planNavigation(TREE, "/", "/dashboard", { slow: false, fail: true });
    expect(caught.steps.at(-1)).toEqual({ kind: "catch-error", file: "dashboard/error.tsx" });
    expect(outcomes(caught).overview).toBe("failed");
    const uncaught = planNavigation(TREE, "/", "/settings", { slow: false, fail: true });
    expect(uncaught.steps.at(-1)?.kind).toBe("root-error");
  });

  it("remounts a template when the child segment under it changes", () => {
    const plan = planNavigation(TREE, "/settings", "/settings/billing", quick);
    expect(outcomes(plan).settingsTemplate).toBe("remounted");
    expect(kinds(plan)).toContain("reset-template");
    expect(outcomes(planNavigation(TREE, "/", "/settings", quick)).settingsTemplate).toBe(
      "mounted"
    );
  });

  it("rejects routes it does not know", () => {
    expect(() => planNavigation(TREE, "/", "/missing", quick)).toThrow("Unknown route /missing");
  });
});
