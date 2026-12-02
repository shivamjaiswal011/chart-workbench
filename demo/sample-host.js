// A made-up fixed host for the demo page: 320 sessions of one invented stock. Every value
// here is the host's job (P1); the workbench only draws it.
const SESSIONS = 320;
const START = Date.UTC(2025, 7, 4);
const DAY_MS = 86_400_000;

function seededRandom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function sessionDates(count) {
  const dates = [];
  for (let day = 0; dates.length < count; day++) {
    const date = new Date(START + day * DAY_MS);
    if (date.getUTCDay() !== 0 && date.getUTCDay() !== 6) dates.push(date.toISOString().slice(0, 10));
  }
  return dates;
}

function dailyBars() {
  const random = seededRandom(7);
  let close = 1200;
  return sessionDates(SESSIONS).map((time) => {
    const open = close * (1 + (random() - 0.5) * 0.01);
    close = open * (1 + (random() - 0.47) * 0.035);
    const high = Math.max(open, close) * (1 + random() * 0.012);
    const low = Math.min(open, close) * (1 - random() * 0.012);
    const volume = Math.round(4e6 + random() * 9e6);
    const delivered = Math.round(volume * (0.3 + random() * 0.4));
    return { time, open, high, low, close, volume, volumeParts: [{ label: 'Delivered', value: delivered }] };
  });
}

function movingAverage(bars, length) {
  return bars.map((bar, index) => {
    if (index + 1 < length) return { time: bar.time };
    const window = bars.slice(index + 1 - length, index + 1);
    return { time: bar.time, value: window.reduce((sum, each) => sum + each.close, 0) / length };
  });
}

function deliveryPlots(bars) {
  const random = seededRandom(11);
  let level = 0;
  const points = bars.map((bar) => {
    level = level * 0.9 + (random() - 0.5) * 0.12;
    return { time: bar.time, value: level };
  });
  const extremes = points.filter((point) => Math.abs(point.value) > 0.11);
  const marks = extremes.map((point) => ({
    time: point.time,
    side: 'on',
    colour: point.value > 0 ? 'series-green' : 'series-red',
    text: point.value > 0 ? "Year's top 10%: heavy delivery" : "Year's bottom 10%: light delivery",
  }));
  return [
    { kind: 'guide', value: 0, colour: 'line-strong' },
    { kind: 'line', name: '', colour: 'series-blue', format: 'percent', points },
    { kind: 'dots', marks },
  ];
}

const QUADRANTS = [
  { colour: 'series-green', label: 'Long build-up' },
  { colour: 'series-aqua', label: 'Short covering' },
  { colour: 'series-red', label: 'Short build-up' },
  { colour: 'series-orange', label: 'Long unwinding' },
];

function quadrantPlots(bars) {
  const random = seededRandom(23);
  const points = bars.map((bar) => {
    const quadrant = QUADRANTS[Math.floor(random() * QUADRANTS.length)];
    return { time: bar.time, value: 1, colour: quadrant.colour };
  });
  return [{ kind: 'strip', key: QUADRANTS, points }];
}

function ownershipPlots(bars) {
  // A filing every quarter: the value holds until the next one, whatever the bars' length.
  const quarter = (day) => Math.floor((new Date(`${day}T00:00:00Z`) - START) / (91 * DAY_MS));
  const held = (start, drift) => bars.map((bar) => ({ time: bar.time, value: start + quarter(bar.time) * drift }));
  return [
    { kind: 'line', name: 'FII', colour: 'series-blue', stepped: true, points: held(39.4, -0.8) },
    { kind: 'line', name: 'DII', colour: 'series-orange', stepped: true, points: held(41.2, 0.6) },
  ];
}

function reversalPlots(bars) {
  const lows = bars.filter((bar, index) => index % 47 === 20);
  const marks = lows.map((bar) => ({ time: bar.time, side: 'below', colour: 'series-green', text: 'Reversal day at a low' }));
  return [{ kind: 'dots', marks }];
}

// Weekly and monthly bars are the host's to build (P1): here, by calendar week and month.
function groupedBars(bars, keyOf) {
  const groups = new Map();
  for (const bar of bars) groups.set(keyOf(bar.time), [...(groups.get(keyOf(bar.time)) ?? []), bar]);
  return [...groups.values()].map((sessions) => ({
    time: sessions[0].time,
    open: sessions[0].open,
    high: Math.max(...sessions.map((bar) => bar.high)),
    low: Math.min(...sessions.map((bar) => bar.low)),
    close: sessions.at(-1).close,
    volume: sessions.reduce((sum, bar) => sum + bar.volume, 0),
  }));
}

function weekOf(day) {
  const date = new Date(`${day}T00:00:00Z`);
  const monday = date.getTime() - ((date.getUTCDay() + 6) % 7) * DAY_MS;
  return new Date(monday).toISOString().slice(0, 10);
}

const monthOf = (day) => day.slice(0, 7);

function sampleHost() {
  const bars = dailyBars();
  const weekly = groupedBars(bars, weekOf);
  const monthly = groupedBars(bars, monthOf);
  const dailyOnly = { W: 'daily only', M: 'daily only' };
  const indicator = (id, name, family, placement, plots) => ({ id, name, family, placement, shownAtStart: true, plots: { D: plots }, unavailable: dailyOnly });
  const average = [{ kind: 'line', name: '', colour: 'series-violet', points: movingAverage(bars, 50) }];
  const cutoff = [{ kind: 'arrows', marks: [{ time: bars[260].time, side: 'above', text: 'Cutoff' }] }];
  // As in the first host: only ownership has a weekly and a monthly reading.
  const ownership = indicator('ownership', 'FII and DII', 'Ownership', 'pane', ownershipPlots(bars));
  ownership.plots.W = ownershipPlots(weekly);
  ownership.plots.M = ownershipPlots(monthly);
  ownership.shownAtStart = false;
  const shortAverage = indicator('average20', '20-session average', 'On the price', 'price', [{ kind: 'line', name: '', colour: 'series-orange', points: movingAverage(bars, 20) }]);
  shortAverage.shownAtStart = false;
  return {
    storageKey: 'demo',
    chart: {
      timeframes: [
        { id: 'D', label: 'Daily', shortLabel: 'D', bars },
        { id: 'W', label: 'Weekly', shortLabel: 'W', bars: weekly },
        { id: 'M', label: 'Monthly', shortLabel: 'M', bars: monthly },
      ],
      indicators: [
        indicator('average', '50-session average', 'On the price', 'price', average),
        shortAverage,
        indicator('reversals', 'Reversal days', 'On the price', 'price', reversalPlots(bars)),
        indicator('cutoff', 'Drill cutoff', 'On the price', 'price', cutoff),
        indicator('delivery', 'Delivery against its year', 'Delivery', 'pane', deliveryPlots(bars)),
        indicator('quadrant', 'OI quadrant', 'Futures', 'pane', quadrantPlots(bars)),
        ownership,
      ],
    },
  };
}

window.sampleHost = sampleHost;
