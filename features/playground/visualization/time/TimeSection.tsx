import { LabSection } from "components/lab/LabLayout";
import { SIMULATED_SOURCE, TIME_SECTION } from "data/visualizationLab/lab";
import {
  CANDLE_DATA,
  CANDLE_DEFAULTS,
  CANDLE_EXPERIMENT,
  CANDLE_RANGE_SESSIONS,
  CASH_FLOW_DATA,
  CASH_FLOW_DEFAULTS,
  CASH_FLOW_EXPERIMENT,
  DAILY_DATA,
  OVERVIEW_EXPERIMENT,
} from "data/visualizationLab/time";
import {
  candleView,
  createCandles,
  movingAverage,
} from "features/playground/visualization/model/candles";
import { cashFlowRows, createCashFlow } from "features/playground/visualization/model/cashFlow";
import { cashFlowFrame } from "features/playground/visualization/model/cashFlowChart";
import { createDailyEvents } from "features/playground/visualization/model/timeSeries";
import { AVERAGE_WINDOW, CandleView } from "features/playground/visualization/time/CandleView";
import { CashFlowView } from "features/playground/visualization/time/CashFlowView";
import {
  overviewDefaults,
  OverviewView,
} from "features/playground/visualization/time/OverviewView";
import { DEFAULT_WIDTH } from "features/playground/visualization/viz/constants";
import { ExperimentFrame } from "features/playground/visualization/viz/ExperimentFrame";

export const TimeSection = () => {
  const rows = cashFlowRows(
    createCashFlow(CASH_FLOW_DATA.seed, CASH_FLOW_DATA.first, CASH_FLOW_DATA.months)
  );
  const points = createDailyEvents(DAILY_DATA.seed, DAILY_DATA);
  const overview = overviewDefaults(points);
  const candles = createCandles(CANDLE_DATA.seed, CANDLE_DATA.start, CANDLE_DATA.sessions);
  const averages = movingAverage(candles, AVERAGE_WINDOW);
  return (
    <LabSection id={TIME_SECTION.id} title={TIME_SECTION.title} lede={TIME_SECTION.lede}>
      <ExperimentFrame
        copy={CASH_FLOW_EXPERIMENT}
        evidence="simulated"
        evidenceSource={SIMULATED_SOURCE}
        island="cashFlow"
      >
        <CashFlowView
          rows={rows}
          settings={CASH_FLOW_DEFAULTS}
          frame={cashFlowFrame(rows, CASH_FLOW_DEFAULTS)}
          width={DEFAULT_WIDTH}
        />
      </ExperimentFrame>
      <ExperimentFrame
        copy={OVERVIEW_EXPERIMENT}
        evidence="simulated"
        evidenceSource={SIMULATED_SOURCE}
        island="overview"
      >
        <OverviewView
          points={points}
          settings={overview}
          shown={overview.window}
          width={DEFAULT_WIDTH}
        />
      </ExperimentFrame>
      <ExperimentFrame
        copy={CANDLE_EXPERIMENT}
        evidence="simulated"
        evidenceSource={SIMULATED_SOURCE}
        island="candles"
      >
        <CandleView
          candles={candles}
          averages={averages}
          settings={CANDLE_DEFAULTS}
          view={candleView(
            candles,
            CANDLE_RANGE_SESSIONS[CANDLE_DEFAULTS.range],
            CANDLE_DEFAULTS.average ? averages : undefined
          )}
          width={DEFAULT_WIDTH}
        />
      </ExperimentFrame>
    </LabSection>
  );
};
