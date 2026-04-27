export interface OHLCVData {
  time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface IndicatorData {
  ma5: (number | null)[];
  ma20: (number | null)[];
  ma60: (number | null)[];
  macd: { macd: number | null; signal: number | null; histogram: number | null }[];
  rsi: (number | null)[];
  bollingerBands: { upper: number | null; middle: number | null; lower: number | null }[];
}

export interface StockInfo {
  symbol: string;
  name: string;
  currentPrice: number;
  change: number;
  changePercent: number;
  currency: string;
}

export interface AnalysisResult {
  signal: 'BUY' | 'SELL' | 'HOLD';
  confidence: number;
  summary: string;
  trend: string;
  momentum: string;
  supportResistance: string;
  volume: string;
  indicators: string;
  patterns: string;
  entry?: number;
  stopLoss?: number;
  takeProfit?: number;
  risks: string[];
}

export interface StockDataResponse {
  info: StockInfo;
  ohlcv: OHLCVData[];
  indicators: IndicatorData;
}
