import { Experiment, LabNoScript } from "components/lab/Experiment";
import { LabSection } from "components/lab/LabLayout";
import { ROUTING_SECTION } from "data/architectureLab/lab";
import {
  BOUNDARY_NOTES,
  BOUNDARY_TREE,
  BOUNDARY_TREE_LABEL,
  BOUNDARY_TREE_TITLE,
  NAVIGATION_COPY,
  NAVIGATION_DEFAULTS,
  NAVIGATION_EXPERIMENT,
  RENDERING_COPY,
  RENDERING_EXPERIMENT,
  ROUTING_SOURCES,
} from "data/architectureLab/routing";
import { LAB_NO_SCRIPT } from "data/playground";
import styles from "features/playground/architecture/Architecture.module.css";
import { LabIsland } from "features/playground/architecture/LabIsland";
import { navigationPlan } from "features/playground/architecture/routing/navigation";
import { NavigationView } from "features/playground/architecture/routing/NavigationView";
import {
  RENDERING_DEFAULTS,
  renderingTimelines,
} from "features/playground/architecture/routing/rendering";
import { RenderingView } from "features/playground/architecture/routing/RenderingView";
import { RenderTree } from "features/playground/architecture/viz/RenderTree";

export const RoutingSection = () => (
  <LabSection id={ROUTING_SECTION.id} title={ROUTING_SECTION.title} lede={ROUTING_SECTION.lede}>
    <Experiment
      id={NAVIGATION_EXPERIMENT.id}
      title={NAVIGATION_EXPERIMENT.title}
      evidence="illustrative"
      evidenceSource={NAVIGATION_EXPERIMENT.evidenceSource}
      summary={NAVIGATION_EXPERIMENT.summary}
      notes={NAVIGATION_EXPERIMENT.notes}
    >
      <LabIsland island="navigation">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <p className={styles.description}>
          {NAVIGATION_COPY.route(NAVIGATION_DEFAULTS.from, NAVIGATION_DEFAULTS.to)}
        </p>
        <NavigationView
          plan={navigationPlan(
            NAVIGATION_DEFAULTS.from,
            NAVIGATION_DEFAULTS.to,
            NAVIGATION_DEFAULTS
          )}
        />
      </LabIsland>
    </Experiment>
    <Experiment
      id={RENDERING_EXPERIMENT.id}
      title={RENDERING_EXPERIMENT.title}
      evidence="simulated"
      evidenceSource={RENDERING_EXPERIMENT.evidenceSource}
      summary={RENDERING_EXPERIMENT.summary}
      notes={RENDERING_EXPERIMENT.notes}
    >
      <LabIsland island="rendering">
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
        <p className={styles.panelNote}>{RENDERING_COPY.fixed}</p>
        <RenderingView timelines={renderingTimelines(RENDERING_DEFAULTS)} />
      </LabIsland>
    </Experiment>
    <section className={styles.reference} aria-labelledby="page-boundaries-title">
      <h3 id="page-boundaries-title" className={styles.referenceTitle}>
        {BOUNDARY_TREE_TITLE}
      </h3>
      <RenderTree label={BOUNDARY_TREE_LABEL} nodes={BOUNDARY_TREE} describeChange={() => ""} />
      <ul className={styles.notes}>
        {BOUNDARY_NOTES.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
      <p className={styles.sources}>
        {ROUTING_SOURCES.label}{" "}
        {ROUTING_SOURCES.links.map((link, index) => (
          <span key={link.href}>
            {index > 0 ? ", " : null}
            <a href={link.href}>{link.label}</a>
          </span>
        ))}
      </p>
    </section>
  </LabSection>
);
