import { OHLCVData } from './types';

export interface OverlayLine {
  points: { time: string; value: number }[];
  color: string;
  dashed?: boolean;
}

export interface OverlayMarker {
  time: string;
  position: 'aboveBar' | 'belowBar';
  shape: 'arrowDown' | 'arrowUp' | 'circle';
  text: string;
  color: string;
}

export interface DetectedPattern {
  name: string;
  nameKr: string;
  type: 'bullish' | 'bearish' | 'neutral';
  confidence: number;
  description: string;
  lines: OverlayLine[];
  markers: OverlayMarker[];
}

function findExtrema(closes: number[], window = 5): { peaks: number[]; troughs: number[] } {
  const peaks: number[] = [];
  const troughs: number[] = [];
  for (let i = window; i < closes.length - window; i++) {
    const slice = closes.slice(i - window, i + window + 1);
    if (closes[i] === Math.max(...slice)) peaks.push(i);
    if (closes[i] === Math.min(...slice)) troughs.push(i);
  }
  return { peaks, troughs };
}

function pctDiff(a: number, b: number) {
  return Math.abs(a - b) / ((a + b) / 2);
}

function linReg(values: number[]): number {
  const n = values.length;
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  const num = values.reduce((s, y, i) => s + (i - meanX) * (y - meanY), 0);
  const den = values.reduce((s, _, i) => s + (i - meanX) ** 2, 0);
  return den === 0 ? 0 : num / den / meanY;
}

const BULL_COLOR = '#22c55e';
const BEAR_COLOR = '#ef4444';
const NEUTRAL_COLOR = '#f59e0b';

export function detectPatterns(ohlcv: OHLCVData[]): DetectedPattern[] {
  if (ohlcv.length < 30) return [];

  const closes = ohlcv.map(d => d.close);
  const highs = ohlcv.map(d => d.high);
  const lows = ohlcv.map(d => d.low);
  const volumes = ohlcv.map(d => d.volume);
  const times = ohlcv.map(d => d.time);
  const n = closes.length;
  const { peaks, troughs } = findExtrema(closes, 5);
  const patterns: DetectedPattern[] = [];

  // --- Double Top ---
  if (peaks.length >= 2) {
    const p1i = peaks[peaks.length - 2];
    const p2i = peaks[peaks.length - 1];
    const p1 = closes[p1i], p2 = closes[p2i];
    const neckLine = Math.min(...closes.slice(p1i, p2i + 1));
    if (pctDiff(p1, p2) < 0.03 && p2i - p1i > 5 && closes[n - 1] < neckLine * 1.02) {
      patterns.push({
        name: 'Double Top', nameKr: '더블탑', type: 'bearish',
        confidence: Math.round(75 - pctDiff(p1, p2) * 1000),
        description: `두 고점(${p1.toFixed(0)}, ${p2.toFixed(0)}) 형성. 넥라인(${neckLine.toFixed(0)}) 이탈 시 하락 가속.`,
        lines: [
          { points: [{ time: times[p1i], value: neckLine }, { time: times[n - 1], value: neckLine }], color: BEAR_COLOR, dashed: true },
        ],
        markers: [
          { time: times[p1i], position: 'aboveBar', shape: 'arrowDown', text: '①', color: BEAR_COLOR },
          { time: times[p2i], position: 'aboveBar', shape: 'arrowDown', text: '②', color: BEAR_COLOR },
        ],
      });
    }
  }

  // --- Double Bottom ---
  if (troughs.length >= 2) {
    const t1i = troughs[troughs.length - 2];
    const t2i = troughs[troughs.length - 1];
    const t1 = closes[t1i], t2 = closes[t2i];
    const neckLine = Math.max(...closes.slice(t1i, t2i + 1));
    if (pctDiff(t1, t2) < 0.03 && t2i - t1i > 5 && closes[n - 1] > neckLine * 0.98) {
      patterns.push({
        name: 'Double Bottom', nameKr: '더블바텀', type: 'bullish',
        confidence: Math.round(75 - pctDiff(t1, t2) * 1000),
        description: `두 저점(${t1.toFixed(0)}, ${t2.toFixed(0)}) 지지. 넥라인(${neckLine.toFixed(0)}) 돌파 시 상승 전환.`,
        lines: [
          { points: [{ time: times[t1i], value: neckLine }, { time: times[n - 1], value: neckLine }], color: BULL_COLOR, dashed: true },
        ],
        markers: [
          { time: times[t1i], position: 'belowBar', shape: 'arrowUp', text: '①', color: BULL_COLOR },
          { time: times[t2i], position: 'belowBar', shape: 'arrowUp', text: '②', color: BULL_COLOR },
        ],
      });
    }
  }

  // --- Head and Shoulders ---
  if (peaks.length >= 3) {
    const li = peaks[peaks.length - 3], hi = peaks[peaks.length - 2], ri = peaks[peaks.length - 1];
    const l = closes[li], h = closes[hi], r = closes[ri];
    if (h > l && h > r && pctDiff(l, r) < 0.05 && (h - l) / h > 0.03) {
      const neckLine = Math.min(closes[li], closes[ri]);
      patterns.push({
        name: 'Head & Shoulders', nameKr: '헤드앤숄더', type: 'bearish',
        confidence: Math.min(85, 60 + Math.round(((h - Math.max(l, r)) / h) * 200)),
        description: `좌어깨(${l.toFixed(0)}) → 머리(${h.toFixed(0)}) → 우어깨(${r.toFixed(0)}). 넥라인(${neckLine.toFixed(0)}) 이탈 시 하락 반전.`,
        lines: [
          { points: [{ time: times[li], value: closes[li] }, { time: times[ri], value: closes[ri] }], color: BEAR_COLOR, dashed: true },
        ],
        markers: [
          { time: times[li], position: 'aboveBar', shape: 'circle', text: 'L', color: BEAR_COLOR },
          { time: times[hi], position: 'aboveBar', shape: 'arrowDown', text: 'H', color: BEAR_COLOR },
          { time: times[ri], position: 'aboveBar', shape: 'circle', text: 'R', color: BEAR_COLOR },
        ],
      });
    }
  }

  // --- Inverse Head and Shoulders ---
  if (troughs.length >= 3) {
    const li = troughs[troughs.length - 3], hi = troughs[troughs.length - 2], ri = troughs[troughs.length - 1];
    const l = closes[li], h = closes[hi], r = closes[ri];
    if (h < l && h < r && pctDiff(l, r) < 0.05 && (Math.min(l, r) - h) / h > 0.03) {
      const neckLine = Math.max(closes[li], closes[ri]);
      patterns.push({
        name: 'Inverse H&S', nameKr: '역헤드앤숄더', type: 'bullish',
        confidence: Math.min(85, 60 + Math.round(((Math.min(l, r) - h) / h) * 200)),
        description: `좌어깨(${l.toFixed(0)}) → 머리(${h.toFixed(0)}) → 우어깨(${r.toFixed(0)}). 넥라인(${neckLine.toFixed(0)}) 돌파 시 강한 반등.`,
        lines: [
          { points: [{ time: times[li], value: closes[li] }, { time: times[ri], value: closes[ri] }], color: BULL_COLOR, dashed: true },
        ],
        markers: [
          { time: times[li], position: 'belowBar', shape: 'circle', text: 'L', color: BULL_COLOR },
          { time: times[hi], position: 'belowBar', shape: 'arrowUp', text: 'H', color: BULL_COLOR },
          { time: times[ri], position: 'belowBar', shape: 'circle', text: 'R', color: BULL_COLOR },
        ],
      });
    }
  }

  // --- Cup and Handle ---
  if (n >= 60) {
    const cupSection = closes.slice(n - 60, n - 5);
    const handleSection = closes.slice(n - 10, n);
    const cupLeft = cupSection[0];
    const cupBottom = Math.min(...cupSection);
    const cupRight = cupSection[cupSection.length - 1];
    const handleLow = Math.min(...handleSection);
    const cupDepth = (Math.min(cupLeft, cupRight) - cupBottom) / Math.min(cupLeft, cupRight);
    const handlePullback = (cupRight - handleLow) / cupRight;

    if (pctDiff(cupLeft, cupRight) < 0.05 && cupDepth > 0.08 && cupDepth < 0.35 && handlePullback > 0.02 && handlePullback < 0.15) {
      const rimLevel = Math.min(cupLeft, cupRight);
      const cupStartIdx = n - 60;
      const cupEndIdx = n - 5;
      patterns.push({
        name: 'Cup & Handle', nameKr: '컵앤핸들', type: 'bullish',
        confidence: Math.round(65 + cupDepth * 80),
        description: `U자형 컵(깊이 ${(cupDepth * 100).toFixed(1)}%) + 핸들(조정 ${(handlePullback * 100).toFixed(1)}%). 핸들 상단 돌파 시 매수 신호.`,
        lines: [
          { points: [{ time: times[cupStartIdx], value: rimLevel }, { time: times[cupEndIdx], value: rimLevel }], color: BULL_COLOR, dashed: true },
        ],
        markers: [
          { time: times[cupStartIdx], position: 'aboveBar', shape: 'circle', text: '컵시작', color: BULL_COLOR },
          { time: times[n - 5], position: 'aboveBar', shape: 'circle', text: '컵끝', color: BULL_COLOR },
          { time: times[n - 1], position: 'belowBar', shape: 'arrowUp', text: '핸들', color: BULL_COLOR },
        ],
      });
    }
  }

  // --- Triangle / Wedge patterns ---
  const recentCloses = closes.slice(-30);
  const recentHighs = highs.slice(-30);
  const recentLows = lows.slice(-30);
  const rn = recentCloses.length;
  const startIdx = n - rn;

  if (rn >= 15) {
    const highSlope = linReg(recentHighs);
    const lowSlope = linReg(recentLows);
    const highRange = Math.max(...recentHighs) - Math.min(...recentHighs);
    const avgPrice = recentCloses.reduce((a, b) => a + b, 0) / rn;
    const relRange = highRange / avgPrice;

    const trendLine = (slope: number, values: number[], key: 'max' | 'min') => {
      const base = key === 'max' ? Math.max(...values) : Math.min(...values);
      const startVal = base + slope * (-values.length / 2) * base;
      const endVal = base + slope * (values.length / 2) * base;
      return [
        { time: times[startIdx], value: Math.max(0, startVal) },
        { time: times[n - 1], value: Math.max(0, endVal) },
      ];
    };

    if (relRange < 0.12 && relRange > 0.02) {
      if (Math.abs(highSlope) < 0.001 && lowSlope > 0.001) {
        patterns.push({
          name: 'Ascending Triangle', nameKr: '상승삼각형', type: 'bullish', confidence: 68,
          description: `수평 저항 + 상승 지지선 수렴. 저항선 돌파 시 강한 상승 예상.`,
          lines: [
            { points: trendLine(highSlope, recentHighs, 'max'), color: BULL_COLOR, dashed: false },
            { points: trendLine(lowSlope, recentLows, 'min'), color: BULL_COLOR, dashed: true },
          ],
          markers: [],
        });
      } else if (Math.abs(lowSlope) < 0.001 && highSlope < -0.001) {
        patterns.push({
          name: 'Descending Triangle', nameKr: '하락삼각형', type: 'bearish', confidence: 68,
          description: `수평 지지 + 하락 저항선 수렴. 지지선 이탈 시 하락 돌파 가능.`,
          lines: [
            { points: trendLine(highSlope, recentHighs, 'max'), color: BEAR_COLOR, dashed: true },
            { points: trendLine(lowSlope, recentLows, 'min'), color: BEAR_COLOR, dashed: false },
          ],
          markers: [],
        });
      } else if (highSlope < -0.001 && lowSlope > 0.001) {
        patterns.push({
          name: 'Symmetrical Triangle', nameKr: '대칭삼각형', type: 'neutral', confidence: 65,
          description: `고점 하락 + 저점 상승으로 수렴. 방향성 돌파 대기 구간.`,
          lines: [
            { points: trendLine(highSlope, recentHighs, 'max'), color: NEUTRAL_COLOR, dashed: false },
            { points: trendLine(lowSlope, recentLows, 'min'), color: NEUTRAL_COLOR, dashed: false },
          ],
          markers: [],
        });
      } else if (highSlope > 0.001 && lowSlope > 0.001) {
        patterns.push({
          name: 'Rising Wedge', nameKr: '상승쐐기', type: 'bearish', confidence: 65,
          description: `고점·저점 모두 상승하나 폭 좁아짐. 하향 이탈 시 하락 반전 경고.`,
          lines: [
            { points: trendLine(highSlope, recentHighs, 'max'), color: BEAR_COLOR, dashed: false },
            { points: trendLine(lowSlope, recentLows, 'min'), color: BEAR_COLOR, dashed: true },
          ],
          markers: [],
        });
      } else if (highSlope < -0.001 && lowSlope < -0.001) {
        patterns.push({
          name: 'Falling Wedge', nameKr: '하락쐐기', type: 'bullish', confidence: 65,
          description: `고점·저점 모두 하락하나 폭 좁아짐. 상향 돌파 시 반등 신호.`,
          lines: [
            { points: trendLine(highSlope, recentHighs, 'max'), color: BULL_COLOR, dashed: true },
            { points: trendLine(lowSlope, recentLows, 'min'), color: BULL_COLOR, dashed: false },
          ],
          markers: [],
        });
      }
    }
  }

  // --- Bull/Bear Flag ---
  if (n >= 20) {
    const poleReturn = (closes[n - 11] - closes[n - 21]) / closes[n - 21];
    const flagReturn = (closes[n - 1] - closes[n - 11]) / closes[n - 11];
    const flagVol = volumes.slice(n - 10).reduce((a, b) => a + b, 0) / 10;
    const poleVol = volumes.slice(n - 20, n - 10).reduce((a, b) => a + b, 0) / 10;

    if (poleReturn > 0.06 && flagReturn > -0.05 && flagReturn < 0.01 && flagVol < poleVol) {
      const flagHigh = Math.max(...closes.slice(n - 10));
      const flagLow = Math.min(...closes.slice(n - 10));
      patterns.push({
        name: 'Bull Flag', nameKr: '강세 깃발형', type: 'bullish', confidence: 70,
        description: `급등(${(poleReturn * 100).toFixed(1)}%) 후 거래량 감소하며 조정. 상단 돌파 시 추가 상승.`,
        lines: [
          { points: [{ time: times[n - 10], value: flagHigh }, { time: times[n - 1], value: flagHigh }], color: BULL_COLOR, dashed: true },
          { points: [{ time: times[n - 10], value: flagLow }, { time: times[n - 1], value: flagLow }], color: BULL_COLOR, dashed: true },
        ],
        markers: [
          { time: times[n - 11], position: 'aboveBar', shape: 'arrowUp', text: '폴', color: BULL_COLOR },
          { time: times[n - 1], position: 'belowBar', shape: 'circle', text: '깃발', color: BULL_COLOR },
        ],
      });
    } else if (poleReturn < -0.06 && flagReturn < 0.05 && flagReturn > -0.01 && flagVol < poleVol) {
      const flagHigh = Math.max(...closes.slice(n - 10));
      const flagLow = Math.min(...closes.slice(n - 10));
      patterns.push({
        name: 'Bear Flag', nameKr: '약세 깃발형', type: 'bearish', confidence: 70,
        description: `급락(${(Math.abs(poleReturn) * 100).toFixed(1)}%) 후 거래량 감소하며 반등. 하단 이탈 시 추가 하락.`,
        lines: [
          { points: [{ time: times[n - 10], value: flagHigh }, { time: times[n - 1], value: flagHigh }], color: BEAR_COLOR, dashed: true },
          { points: [{ time: times[n - 10], value: flagLow }, { time: times[n - 1], value: flagLow }], color: BEAR_COLOR, dashed: true },
        ],
        markers: [
          { time: times[n - 11], position: 'belowBar', shape: 'arrowDown', text: '폴', color: BEAR_COLOR },
          { time: times[n - 1], position: 'aboveBar', shape: 'circle', text: '깃발', color: BEAR_COLOR },
        ],
      });
    }
  }

  // --- Breakout / Breakdown ---
  if (n >= 20) {
    const range20High = Math.max(...highs.slice(n - 21, n - 1));
    const range20Low = Math.min(...lows.slice(n - 21, n - 1));
    const lastVol = volumes[n - 1];
    const avgVol20 = volumes.slice(n - 21, n - 1).reduce((a, b) => a + b, 0) / 20;

    if (closes[n - 1] > range20High && lastVol > avgVol20 * 1.3) {
      patterns.push({
        name: 'Breakout', nameKr: '상향 돌파', type: 'bullish', confidence: 75,
        description: `20일 고점(${range20High.toFixed(0)}) 거래량 동반 상향 돌파. 돌파 지지 여부 확인 필요.`,
        lines: [
          { points: [{ time: times[n - 21], value: range20High }, { time: times[n - 1], value: range20High }], color: BULL_COLOR, dashed: true },
        ],
        markers: [
          { time: times[n - 1], position: 'belowBar', shape: 'arrowUp', text: '돌파', color: BULL_COLOR },
        ],
      });
    } else if (closes[n - 1] < range20Low && lastVol > avgVol20 * 1.3) {
      patterns.push({
        name: 'Breakdown', nameKr: '하향 이탈', type: 'bearish', confidence: 75,
        description: `20일 저점(${range20Low.toFixed(0)}) 거래량 동반 하향 이탈. 추가 하락 압력 주의.`,
        lines: [
          { points: [{ time: times[n - 21], value: range20Low }, { time: times[n - 1], value: range20Low }], color: BEAR_COLOR, dashed: true },
        ],
        markers: [
          { time: times[n - 1], position: 'aboveBar', shape: 'arrowDown', text: '이탈', color: BEAR_COLOR },
        ],
      });
    }
  }

  return patterns.sort((a, b) => b.confidence - a.confidence);
}
