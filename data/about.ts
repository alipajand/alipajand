export const ABOUT_HEADING = "How I work";

export const ABOUT_PARAGRAPHS = [
  "At Emplifi, a chart update that looked fine on desktop could stall inside a mobile app. I profiled the embedded dashboard and traced the extra work through React and D3.",
  "At ControlTech I worked out API contracts with backend engineers. On LedgerGuard I owned both sides, including what the reviewer sees when a document is only partly processed.",
  "At AlwaysGeeky Games, I mentored engineers adopting a shared React library. In my independent work I built LedgerGuard’s document pipeline and TallyFolio’s PostgreSQL rules for who can confirm a transaction.",
  "When a component change affects several teams, I write down which callers will need to change. Then I pair with the engineers using it and put the agreed behaviour into Storybook and CI.",
] as const;
