import type { ReactNode } from "react";

import { EvidenceBadge } from "components/hairline/Badge/Badge";
import { BandChevron, Chev, Ring, Spark } from "components/hairline/Icons/Icons";
import { VisuallyHidden } from "components/hairline/VisuallyHidden/VisuallyHidden";
import { LabNoScript } from "components/lab/Experiment";
import {
  COLOUR_INTRO,
  COLOUR_ROLES,
  COLOUR_TABLE_HEADERS,
  CONTRAST_EVIDENCE_SOURCE,
  CONTRAST_FAIL,
  CONTRAST_INTRO,
  CONTRAST_MINIMUM,
  CONTRAST_PAIRS,
  CONTRAST_PASS,
  CONTRAST_TABLE_HEADERS,
  CONTRAST_TARGET_LABELS,
  FOCUS_INTRO,
  FOCUS_SAMPLE_LABEL,
  FOUNDATION_BLOCKS,
  ICONS,
  ICONS_INTRO,
  LAYOUT_INTRO,
  MOTION_INTRO,
  MOTION_TABLE_HEADERS,
  MOTION_USES,
  SCALE_TABLE_HEADERS,
  SHAPE_INTRO,
  SPACING_INTRO,
  TYPE_INTRO,
  TYPE_SAMPLE,
} from "data/designSystem/foundations";
import { LAB_LOAD_FAILED, LAB_NO_SCRIPT } from "data/playground";
import { formatRatio } from "features/playground/design-system/contrast";
import styles from "features/playground/design-system/DesignSystem.module.css";
import { LabExampleIsland } from "features/playground/design-system/examples/LabExampleIsland";
import { DURATION, DURATION_RANGE, type DurationToken } from "utils/motion/tokens";
import {
  contrastRatio,
  CSS_COLOR_TOKENS,
  type PaletteToken,
  THEME_PALETTE,
} from "utils/theme/palette";
import {
  BREAKPOINT_TOKENS,
  ELEVATION_TOKENS,
  FOCUS_TOKENS,
  LAYOUT_TOKENS,
  LEADING_TOKENS,
  SHAPE_TOKENS,
  SPACE_TOKENS,
  type TokenEntry,
  TYPE_TOKENS,
} from "utils/theme/scales";

const THEMES = ["light", "dark"] as const;

const tokenName = (token: PaletteToken) => CSS_COLOR_TOKENS[token].replace("--color-", "");

const Block = ({
  id,
  title,
  intro,
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  children: ReactNode;
}) => (
  <section id={id} className={styles.block} aria-labelledby={`${id}-title`}>
    <h3 id={`${id}-title`} className={styles.groupTitle}>
      {title}
    </h3>
    {intro ? <p className={styles.blockIntro}>{intro}</p> : null}
    {children}
  </section>
);

const ScaleTable = ({
  caption,
  tokens,
  sample,
}: {
  caption: string;
  tokens: readonly TokenEntry[];
  sample?: (token: TokenEntry) => ReactNode;
}) => (
  <div className={styles.tableScroll} role="region" aria-label={`${caption} table`} tabIndex={0}>
    <table className={styles.propsTable}>
      <caption>
        <VisuallyHidden>{caption}</VisuallyHidden>
      </caption>
      <thead>
        <tr>
          <th scope="col">{SCALE_TABLE_HEADERS.name}</th>
          <th scope="col">{SCALE_TABLE_HEADERS.value}</th>
          <th scope="col">{SCALE_TABLE_HEADERS.use}</th>
          {sample ? (
            <th scope="col">
              <VisuallyHidden>{SCALE_TABLE_HEADERS.sample}</VisuallyHidden>
            </th>
          ) : null}
        </tr>
      </thead>
      <tbody>
        {tokens.map((token) => (
          <tr key={token.name}>
            <th scope="row">
              <code>{token.name}</code>
            </th>
            <td>
              <code>{token.value}</code>
            </td>
            <td>{token.use}</td>
            {sample ? <td className={styles.sampleCell}>{sample(token)}</td> : null}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const Swatch = ({ hex }: { hex: string }) => (
  <span className={styles.swatch}>
    <span className={styles.chip} style={{ background: hex }} aria-hidden="true" />
    <code>{hex}</code>
  </span>
);

const ICON_COMPONENTS = { Spark, Ring, Chev, BandChevron } as const;

/** Tokens, values and contrast, rendered on the server from the JS mirrors of the stylesheet. */
export const Foundations = () => (
  <>
    <Block {...FOUNDATION_BLOCKS.colour} intro={COLOUR_INTRO}>
      <div
        className={styles.tableScroll}
        role="region"
        aria-label={`${FOUNDATION_BLOCKS.colour.title} table`}
        tabIndex={0}
      >
        <table className={styles.propsTable}>
          <caption>
            <VisuallyHidden>{FOUNDATION_BLOCKS.colour.title}</VisuallyHidden>
          </caption>
          <thead>
            <tr>
              <th scope="col">{COLOUR_TABLE_HEADERS.token}</th>
              <th scope="col">{COLOUR_TABLE_HEADERS.light}</th>
              <th scope="col">{COLOUR_TABLE_HEADERS.dark}</th>
              <th scope="col">{COLOUR_TABLE_HEADERS.role}</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(CSS_COLOR_TOKENS) as PaletteToken[]).map((token) => (
              <tr key={token}>
                <th scope="row">
                  <code>{CSS_COLOR_TOKENS[token]}</code>
                </th>
                <td>
                  <Swatch hex={THEME_PALETTE.light[token]} />
                </td>
                <td>
                  <Swatch hex={THEME_PALETTE.dark[token]} />
                </td>
                <td>{COLOUR_ROLES[token]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Block>

    <Block {...FOUNDATION_BLOCKS.contrast} intro={CONTRAST_INTRO}>
      <p>
        <EvidenceBadge kind="measured" source={CONTRAST_EVIDENCE_SOURCE} />
      </p>
      <div
        className={styles.tableScroll}
        role="region"
        aria-label={`${FOUNDATION_BLOCKS.contrast.title} table`}
        tabIndex={0}
      >
        <table className={styles.propsTable}>
          <caption>
            <VisuallyHidden>{FOUNDATION_BLOCKS.contrast.title}</VisuallyHidden>
          </caption>
          <thead>
            <tr>
              <th scope="col">{CONTRAST_TABLE_HEADERS.pair}</th>
              <th scope="col">{CONTRAST_TABLE_HEADERS.target}</th>
              <th scope="col">{CONTRAST_TABLE_HEADERS.light}</th>
              <th scope="col">{CONTRAST_TABLE_HEADERS.dark}</th>
            </tr>
          </thead>
          <tbody>
            {CONTRAST_PAIRS.map((pair) => (
              <tr key={`${pair.foreground}-${pair.background}`}>
                <th scope="row">
                  <code>{tokenName(pair.foreground)}</code> on{" "}
                  <code>{tokenName(pair.background)}</code>
                </th>
                <td>{CONTRAST_TARGET_LABELS[pair.target]}</td>
                {THEMES.map((theme) => {
                  const palette = THEME_PALETTE[theme];
                  const ratio = contrastRatio(palette[pair.foreground], palette[pair.background]);
                  const minimum = CONTRAST_MINIMUM[pair.target];
                  return (
                    <td key={theme}>
                      {pair.target === "text" ? (
                        <span
                          className={styles.pairSample}
                          style={{
                            color: palette[pair.foreground],
                            background: palette[pair.background],
                          }}
                          aria-hidden="true"
                        >
                          Aa
                        </span>
                      ) : (
                        // A line rather than letters: these pairs are not meant for text.
                        <span
                          className={styles.pairLine}
                          style={{ background: palette[pair.background] }}
                          aria-hidden="true"
                        >
                          <span style={{ background: palette[pair.foreground] }} />
                        </span>
                      )}{" "}
                      <span className={styles.ratio}>{formatRatio(ratio)}</span>
                      {minimum === null ? null : (
                        <span className={styles.mute}>
                          {" "}
                          {ratio >= minimum ? CONTRAST_PASS : CONTRAST_FAIL}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Block>

    <Block {...FOUNDATION_BLOCKS.type} intro={TYPE_INTRO}>
      <ul className={styles.typeList}>
        {TYPE_TOKENS.map((token) => (
          <li key={token.name}>
            <span className={styles.typeMeta}>
              <code>{token.name}</code> <code className={styles.mute}>{token.value}</code>
            </span>
            <span
              className={token.name === "--text-label" ? styles.typeLabel : styles.typeSample}
              style={{ fontSize: `var(${token.name})` }}
            >
              {TYPE_SAMPLE}
            </span>
          </li>
        ))}
      </ul>
      <ScaleTable
        caption={`${FOUNDATION_BLOCKS.type.title}: leading and tracking`}
        tokens={LEADING_TOKENS}
      />
    </Block>

    <Block {...FOUNDATION_BLOCKS.spacing} intro={SPACING_INTRO}>
      <ScaleTable
        caption={FOUNDATION_BLOCKS.spacing.title}
        tokens={SPACE_TOKENS}
        sample={(token) => (
          <span
            className={styles.spaceBar}
            style={{ inlineSize: `var(${token.name})` }}
            aria-hidden="true"
          />
        )}
      />
    </Block>

    <Block {...FOUNDATION_BLOCKS.layout} intro={LAYOUT_INTRO}>
      <div className={styles.grid12} aria-hidden="true">
        {Array.from({ length: 12 }, (_, index) => (
          <span key={index}>{index + 1}</span>
        ))}
      </div>
      <ScaleTable caption={`${FOUNDATION_BLOCKS.layout.title}: layout`} tokens={LAYOUT_TOKENS} />
      <ScaleTable
        caption={`${FOUNDATION_BLOCKS.layout.title}: breakpoints`}
        tokens={BREAKPOINT_TOKENS}
      />
    </Block>

    <Block {...FOUNDATION_BLOCKS.shape} intro={SHAPE_INTRO}>
      <ScaleTable
        caption={`${FOUNDATION_BLOCKS.shape.title}: strokes and radius`}
        tokens={SHAPE_TOKENS}
        sample={(token) =>
          token.name === "--radius-pill" ? (
            <span className={styles.pillSample} aria-hidden="true" />
          ) : (
            <span
              className={styles.strokeSample}
              style={{ borderBlockStartWidth: `var(${token.name})` }}
              aria-hidden="true"
            />
          )
        }
      />
      <ScaleTable
        caption={`${FOUNDATION_BLOCKS.shape.title}: surfaces and stacking`}
        tokens={ELEVATION_TOKENS}
        sample={(token) =>
          token.name.startsWith("--surface") ? (
            <span
              className={styles.surfaceSample}
              style={{ background: `var(${token.name})` }}
              aria-hidden="true"
            />
          ) : null
        }
      />
    </Block>

    <Block {...FOUNDATION_BLOCKS.focus} intro={FOCUS_INTRO}>
      <p>
        <span className={styles.focusSample}>{FOCUS_SAMPLE_LABEL}</span>
      </p>
      <ScaleTable caption={FOUNDATION_BLOCKS.focus.title} tokens={FOCUS_TOKENS} />
    </Block>

    <Block {...FOUNDATION_BLOCKS.icons} intro={ICONS_INTRO}>
      <ul className={styles.iconList}>
        {ICONS.map(({ name, use }) => {
          const Icon = ICON_COMPONENTS[name];
          return (
            <li key={name}>
              <span className={styles.iconBox}>
                <Icon className={name === "Chev" ? undefined : styles.icon} />
              </span>
              <code>{name}</code>
              <span className={styles.mute}>{use}</span>
            </li>
          );
        })}
      </ul>
    </Block>

    <Block {...FOUNDATION_BLOCKS.motion} intro={MOTION_INTRO}>
      <div
        className={styles.tableScroll}
        role="region"
        aria-label={`${FOUNDATION_BLOCKS.motion.title} table`}
        tabIndex={0}
      >
        <table className={styles.propsTable}>
          <caption>
            <VisuallyHidden>{FOUNDATION_BLOCKS.motion.title}</VisuallyHidden>
          </caption>
          <thead>
            <tr>
              <th scope="col">{MOTION_TABLE_HEADERS.name}</th>
              <th scope="col">{MOTION_TABLE_HEADERS.value}</th>
              <th scope="col">{MOTION_TABLE_HEADERS.range}</th>
              <th scope="col">{MOTION_TABLE_HEADERS.use}</th>
            </tr>
          </thead>
          <tbody>
            {(Object.keys(DURATION) as DurationToken[]).map((token) => (
              <tr key={token}>
                <th scope="row">
                  <code>--duration-{token}</code>
                </th>
                <td>
                  <code>{DURATION[token]}ms</code>
                </td>
                <td>
                  {DURATION_RANGE[token][0]}–{DURATION_RANGE[token][1]}ms
                </td>
                <td>{MOTION_USES[token]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <LabExampleIsland example="motion" loadFailed={LAB_LOAD_FAILED}>
        <LabNoScript>{LAB_NO_SCRIPT}</LabNoScript>
      </LabExampleIsland>
    </Block>
  </>
);
