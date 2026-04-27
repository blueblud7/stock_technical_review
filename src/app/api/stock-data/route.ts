import { NextRequest, NextResponse } from 'next/server';
import YahooFinanceClass from 'yahoo-finance2';
import { calculateIndicators } from '@/lib/indicators';
import { OHLCVData, StockDataResponse } from '@/lib/types';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const yf = new (YahooFinanceClass as any)();

const PERIOD_DAYS: Record<string, number> = {
  '1mo': 30,
  '3mo': 90,
  '6mo': 180,
  '1y': 365,
  '2y': 730,
};

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const symbol = searchParams.get('symbol');
  const period = searchParams.get('period') ?? '6mo';

  if (!symbol) {
    return NextResponse.json({ error: '종목 코드를 입력해주세요.' }, { status: 400 });
  }

  try {
    const days = PERIOD_DAYS[period] ?? 180;
    const period1 = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    type ChartResult = {
      meta: { currency?: string; regularMarketPrice?: number; chartPreviousClose?: number; longName?: string; shortName?: string; symbol?: string };
      quotes: Array<{ date: Date; open?: number; high?: number; low?: number; close?: number; adjclose?: number; volume?: number }>;
    };

    const result: ChartResult = await yf.chart(symbol, { period1, interval: '1d' });

    if (!result?.quotes?.length) {
      return NextResponse.json({ error: '데이터를 찾을 수 없습니다. 종목 코드를 확인해주세요.' }, { status: 404 });
    }

    const ohlcv: OHLCVData[] = result.quotes
      .filter(d => d.open != null && d.high != null && d.low != null && d.close != null && d.volume != null)
      .map(d => ({
        time: d.date.toISOString().split('T')[0],
        open: d.open!,
        high: d.high!,
        low: d.low!,
        close: d.close!,
        volume: d.volume!,
      }))
      .sort((a, b) => a.time.localeCompare(b.time));

    if (ohlcv.length === 0) {
      return NextResponse.json({ error: '유효한 OHLCV 데이터가 없습니다.' }, { status: 404 });
    }

    const indicators = calculateIndicators(ohlcv);

    const meta = result.meta;
    const lastClose = ohlcv[ohlcv.length - 1].close;
    const prevClose = meta.chartPreviousClose ?? ohlcv[ohlcv.length - 2]?.close ?? lastClose;
    const currentPrice = meta.regularMarketPrice ?? lastClose;
    const change = currentPrice - prevClose;
    const changePercent = (change / prevClose) * 100;

    const info = {
      symbol: symbol.toUpperCase(),
      name: meta.longName ?? meta.shortName ?? symbol,
      currentPrice,
      change,
      changePercent,
      currency: meta.currency ?? 'USD',
    };

    const response: StockDataResponse = { info, ohlcv, indicators };
    return NextResponse.json(response);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
