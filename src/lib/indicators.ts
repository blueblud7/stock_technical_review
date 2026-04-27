import { OHLCVData, IndicatorData } from './types';
import { MACD, RSI, SMA, BollingerBands } from 'technicalindicators';

export function calculateIndicators(ohlcv: OHLCVData[]): IndicatorData {
  const closes = ohlcv.map(d => d.close);
  const n = closes.length;

  // Simple moving averages
  const sma5Raw = SMA.calculate({ period: 5, values: closes });
  const sma20Raw = SMA.calculate({ period: 20, values: closes });
  const sma60Raw = SMA.calculate({ period: 60, values: closes });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pad = <T>(arr: T[], total: number, fill: any): (T | null)[] =>
    [...Array(total - arr.length).fill(fill), ...arr];

  const ma5 = pad(sma5Raw, n, null);
  const ma20 = pad(sma20Raw, n, null);
  const ma60 = pad(sma60Raw, n, null);

  // MACD
  const macdRaw = MACD.calculate({
    values: closes,
    fastPeriod: 12,
    slowPeriod: 26,
    signalPeriod: 9,
    SimpleMAOscillator: false,
    SimpleMASignal: false,
  });
  const macd = pad(
    macdRaw.map(d => ({
      macd: d.MACD ?? null,
      signal: d.signal ?? null,
      histogram: d.histogram ?? null,
    })),
    n,
    { macd: null, signal: null, histogram: null }
  );

  // RSI
  const rsiRaw = RSI.calculate({ period: 14, values: closes });
  const rsi = pad(rsiRaw, n, null);

  // Bollinger Bands
  const bbRaw = BollingerBands.calculate({ period: 20, values: closes, stdDev: 2 });
  const bollingerBands = pad(
    bbRaw.map(d => ({ upper: d.upper, middle: d.middle, lower: d.lower })),
    n,
    { upper: null, middle: null, lower: null }
  );

  return { ma5, ma20, ma60, macd, rsi, bollingerBands } as IndicatorData;
}

export function buildIndicatorSummary(ohlcv: OHLCVData[], indicators: IndicatorData): string {
  const last = ohlcv.length - 1;
  const prev = last - 1;
  const close = ohlcv[last].close;
  const volume = ohlcv[last].volume;
  const avgVol = ohlcv.slice(-20).reduce((s, d) => s + d.volume, 0) / 20;

  const ma5 = indicators.ma5[last];
  const ma20 = indicators.ma20[last];
  const ma60 = indicators.ma60[last];
  const ma5Prev = indicators.ma5[prev];
  const ma20Prev = indicators.ma20[prev];

  const rsi = indicators.rsi[last];
  const macdVal = indicators.macd[last];
  const macdPrev = indicators.macd[prev];
  const bb = indicators.bollingerBands[last];

  const lines: string[] = [
    `[현재 가격] ${close.toLocaleString()}`,
    `[이동평균] MA5=${ma5?.toFixed(0) ?? 'N/A'}, MA20=${ma20?.toFixed(0) ?? 'N/A'}, MA60=${ma60?.toFixed(0) ?? 'N/A'}`,
  ];

  if (ma5 && ma20 && ma5Prev && ma20Prev) {
    if (ma5 > ma20 && ma5Prev <= ma20Prev) lines.push('[신호] 골든크로스 발생 (MA5 > MA20)');
    else if (ma5 < ma20 && ma5Prev >= ma20Prev) lines.push('[신호] 데드크로스 발생 (MA5 < MA20)');
    else if (ma5 > ma20) lines.push('[추세] MA5 > MA20 (단기 상승 추세)');
    else lines.push('[추세] MA5 < MA20 (단기 하락 추세)');
  }

  if (rsi !== null) {
    lines.push(`[RSI(14)] ${rsi.toFixed(1)} ${rsi > 70 ? '⚠ 과매수' : rsi < 30 ? '⚠ 과매도' : '정상 구간'}`);
  }

  if (macdVal?.macd !== null && macdVal?.signal !== null) {
    const crossUp = macdVal.macd! > macdVal.signal! && macdPrev?.macd !== null && macdPrev?.signal !== null && macdPrev.macd! <= macdPrev.signal!;
    const crossDn = macdVal.macd! < macdVal.signal! && macdPrev?.macd !== null && macdPrev?.signal !== null && macdPrev.macd! >= macdPrev.signal!;
    lines.push(`[MACD] ${macdVal.macd!.toFixed(2)} / Signal: ${macdVal.signal!.toFixed(2)} / Histogram: ${macdVal.histogram?.toFixed(2)}`);
    if (crossUp) lines.push('[신호] MACD 상향 돌파 (매수 신호)');
    if (crossDn) lines.push('[신호] MACD 하향 돌파 (매도 신호)');
  }

  if (bb?.upper && bb?.lower && bb?.middle) {
    const bbPos = ((close - bb.lower) / (bb.upper - bb.lower) * 100).toFixed(0);
    lines.push(`[볼린저밴드] 상단=${bb.upper.toFixed(0)}, 중단=${bb.middle.toFixed(0)}, 하단=${bb.lower.toFixed(0)} (위치: ${bbPos}%)`);
    if (close > bb.upper) lines.push('[신호] 볼린저밴드 상단 돌파 (과매수 주의)');
    if (close < bb.lower) lines.push('[신호] 볼린저밴드 하단 이탈 (과매도 / 반등 가능)');
  }

  const volRatio = (volume / avgVol * 100).toFixed(0);
  lines.push(`[거래량] 현재=${volume.toLocaleString()}, 20일평균 대비 ${volRatio}%`);

  // Recent OHLCV (last 10 candles)
  lines.push('\n[최근 10일 OHLCV]');
  ohlcv.slice(-10).forEach(d => {
    lines.push(`${d.time}: O=${d.open} H=${d.high} L=${d.low} C=${d.close} V=${d.volume.toLocaleString()}`);
  });

  return lines.join('\n');
}
