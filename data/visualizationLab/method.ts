import {
  STACK_EXPERIMENT,
  TREEMAP_EXPERIMENT,
  WATERFALL_EXPERIMENT,
} from "data/visualizationLab/composition";
import {
  HEATMAP_EXPERIMENT,
  HISTOGRAM_EXPERIMENT,
  SCATTER_EXPERIMENT,
} from "data/visualizationLab/distribution";
import { CLOUD_EXPERIMENT } from "data/visualizationLab/scale";
import {
  GRAPH_EXPERIMENT,
  SANKEY_EXPERIMENT,
  TREE_EXPERIMENT,
} from "data/visualizationLab/structure";
import {
  CANDLE_EXPERIMENT,
  CASH_FLOW_EXPERIMENT,
  OVERVIEW_EXPERIMENT,
} from "data/visualizationLab/time";

export const METHOD_COPY = {
  layersCaption: "Where each part of a chart runs",
  layersHeaders: ["Part", "Runs", "Does"],
  layers: [
    [
      "Copy (data/visualizationLab)",
      "Server and browser",
      "Every title, label, summary and source note, so wording is edited in one place and the summaries and the tables use the same words.",
    ],
    [
      "Models",
      "Server and browser",
      "Plain TypeScript: generating data, d3 scales, layouts and statistics. No React and no DOM, so each one is tested on its own.",
    ],
    [
      "Views",
      "Server, then browser",
      "Draw a chart from a model's output as SVG or HTML. They hold no state, so the server renders every chart's default state with them and the page reads without JavaScript.",
    ],
    [
      "Labs",
      "Browser, on demand",
      "Hold the state, handle the pointer and the keyboard, and run the transitions. Each is its own chunk, loaded when its chart comes near the viewport.",
    ],
    [
      "Build-time readers",
      "Build only",
      "Read the repository for the treemap, the dependency graph and the page tree, so those charts show this site as it was built.",
    ],
  ] as const,
  chartsCaption: "Each chart, how it is drawn and how it is explored",
  chartsHeaders: ["Chart", "Drawn with", "Explored with", "Data"],
  charts: [
    [CASH_FLOW_EXPERIMENT.title, "SVG", "Slider over months", "Simulated"],
    [OVERVIEW_EXPERIMENT.title, "SVG", "Slider over days, range sliders", "Simulated"],
    [CANDLE_EXPERIMENT.title, "SVG", "Slider over sessions", "Simulated"],
    [STACK_EXPERIMENT.title, "SVG", "Slider over months", "Simulated"],
    [WATERFALL_EXPERIMENT.title, "SVG", "Slider over steps", "Simulated"],
    [TREEMAP_EXPERIMENT.title, "SVG", "Tree view", "Measured at build"],
    [HISTOGRAM_EXPERIMENT.title, "SVG", "Slider over bins", "Simulated"],
    [SCATTER_EXPERIMENT.title, "SVG", "Slider over points, range sliders", "Simulated"],
    [HEATMAP_EXPERIMENT.title, "HTML table", "Grid", "Simulated"],
    [SANKEY_EXPERIMENT.title, "SVG", "Listbox", "Reported snapshot"],
    [GRAPH_EXPERIMENT.title, "SVG", "Listbox", "Measured at build"],
    [TREE_EXPERIMENT.title, "SVG", "Tree view", "Measured at build"],
    [CLOUD_EXPERIMENT.title, "Canvas", "Keys in an application region", "Simulated"],
  ] as const,
  accessTitle: "Accessibility, the same on every chart",
  access: [
    "Each drawing is one image, named by the chart's title and described by a summary written from the same data the chart draws, so the two cannot disagree.",
    "Exploring happens in a control that fits the chart's shape: a slider along a series, a grid for a matrix, a tree view for a hierarchy, a listbox for a set of nodes.",
    "No chart relies on colour alone. Series also differ by dash, marker, hatch or a direct label, and each series colour meets 3:1 against the page; shaded cells carry their value in the table and the readout.",
    "Every chart has its data as a table in the page's HTML, and the table can be copied or downloaded as CSV.",
    "Changes are announced through one live region once they settle, never on every frame of an animation or a drag.",
    "With reduced motion, or with motion paused on this site, transitions go straight to the end state and the graph replay is turned off.",
    "In forced colours the charts are drawn with the system's colours, and every control keeps a target of at least 24 by 24 pixels.",
  ],
  loadingTitle: "Loading",
  loading: [
    "d3 is imported only by the models. The server uses the models to draw the default state; in the browser they arrive inside each chart's own chunk, so no other page of this site loads d3, and this page fetches a chart's code only when the chart comes near the viewport.",
    "Transitions describe each frame in data units (a month index, a value, a node position) and project it on every frame, so axes, marks and labels move together and a change mid-way starts from where the chart is.",
  ],
};
