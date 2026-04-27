'use client';

import { useEffect, useRef, useState } from 'react';
import { OHLCVData, IndicatorData } from '@/lib/types';
import { DetectedPattern } from '@/lib/patterns';

interface StockChartProps {
  ohlcv: OHLCVData[];
  indicators: IndicatorData;
  patterns?: DetectedPattern[];
}

const COLORS = {
  ma5: '#f59e0b',
  ma20: '#3b82f6',
  ma60: '#8b5cf6',
  bb: '#6b7280',
  bbMiddle: '#4b5563',
  macdLine: '#3b82f6',
  macdSignal: '#f97316',
  rsi: '#a78bfa',
};

export default function StockChart({ ohlcv, indicators, patterns }: StockChartProps) {
  const mainRef = useRef<HTMLDivElement>(null);
  const macdRef = useRef<HTMLDivElement>(null);
  const rsiRef = useRef<HTMLDivElement>(null);
  const [showBB, setShowBB] = useState(true);
  const [showMA, setShowMA] = useState(true);
  const [showPattern, setShowPattern] = useState(true);

  useEffect(() => {
    if (!mainRef.current || !macdRef.current || !rsiRef.current) return;

    let destroyFns: Array<() => void> = [];

    import('lightweight-charts').then(lc => {
      const { createChart, CandlestickSeries, LineSeries, HistogramSeries } = lc as {
        createChart: typeof lc.createChart;
        CandlestickSeries: (typeof lc)[keyof typeof lc];
        LineSeries: (typeof lc)[keyof typeof lc];
        HistogramSeries: (typeof lc)[keyof typeof lc];
      };

      const commonOpts = {
        layout: { background: { color: '#0f1117' }, textColor: '#9ca3af' },
        grid: { vertLines: { color: '#1f2937' }, horzLines: { color: '#1f2937' } },
        crosshair: { mode: 1 },
        timeScale: { borderColor: '#374151', timeVisible: true },
        rightPriceScale: { borderColor: '#374151' },
        handleScale: { mouseWheel: true, pinch: true },
      };

      const width = mainRef.current!.clientWidth || 800;

      // Main chart
      const mainChart = createChart(mainRef.current!, { ...commonOpts, width, height: 380 });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const candleSeries = mainChart.addSeries(CandlestickSeries as any, {
        upColor: '#22c55e',
        downColor: '#ef4444',
        borderUpColor: '#22c55e',
        borderDownColor: '#ef4444',
        wickUpColor: '#22c55e',
        wickDownColor: '#ef4444',
      });
      candleSeries.setData(ohlcv);

      // Volume
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const volSeries = mainChart.addSeries(HistogramSeries as any, {
        priceFormat: { type: 'volume' },
        priceScaleId: 'volume',
      });
      mainChart.priceScale('volume').applyOptions({ scaleMargins: { top: 0.85, bottom: 0 } });
      volSeries.setData(ohlcv.map(d => ({
        time: d.time,
        value: d.volume,
        color: d.close >= d.open ? '#22c55e33' : '#ef444433',
      })));

      const maLineData = (arr: (number | null)[]) =>
        ohlcv.map((d, i) => arr[i] !== null ? { time: d.time, value: arr[i]! } : null).filter(Boolean) as { time: string; value: number }[];

      if (showMA) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ma5s = mainChart.addSeries(LineSeries as any, { color: COLORS.ma5, lineWidth: 1, title: 'MA5' });
        ma5s.setData(maLineData(indicators.ma5));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ma20s = mainChart.addSeries(LineSeries as any, { color: COLORS.ma20, lineWidth: 1, title: 'MA20' });
        ma20s.setData(maLineData(indicators.ma20));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ma60s = mainChart.addSeries(LineSeries as any, { color: COLORS.ma60, lineWidth: 1, title: 'MA60' });
        ma60s.setData(maLineData(indicators.ma60));
      }

      if (showBB) {
        const bbData = (key: 'upper' | 'middle' | 'lower') =>
          ohlcv.map((d, i) => {
            const v = indicators.bollingerBands[i]?.[key];
            return v != null ? { time: d.time, value: v } : null;
          }).filter(Boolean) as { time: string; value: number }[];

        const lineStyle = 2; // dashed
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const bbU = mainChart.addSeries(LineSeries as any, { color: COLORS.bb, lineWidth: 1, lineStyle, title: 'BB+' });
        bbU.setData(bbData('upper'));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const bbM = mainChart.addSeries(LineSeries as any, { color: COLORS.bbMiddle, lineWidth: 1, lineStyle });
        bbM.setData(bbData('middle'));
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const bbL = mainChart.addSeries(LineSeries as any, { color: COLORS.bb, lineWidth: 1, lineStyle, title: 'BB-' });
        bbL.setData(bbData('lower'));
      }

      // Pattern overlays — draw top 2 patterns
      if (showPattern && patterns && patterns.length > 0) {
        const topPatterns = patterns.slice(0, 2);
        const allMarkers: {
          time: string;
          position: 'aboveBar' | 'belowBar' | 'inBar';
          color: string;
          shape: 'arrowDown' | 'arrowUp' | 'circle' | 'square';
          text?: string;
          size?: number;
        }[] = [];

        topPatterns.forEach(p => {
          // Draw trendlines / necklines
          p.lines.forEach(line => {
            if (line.points.length < 2) return;
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const ls = mainChart.addSeries(LineSeries as any, {
              color: line.color,
              lineWidth: 1,
              lineStyle: line.dashed ? 2 : 0,
              lastValueVisible: false,
              priceLineVisible: false,
            });
            ls.setData(line.points as { time: string; value: number }[]);
          });

          // Collect markers
          p.markers.forEach(m => {
            allMarkers.push({
              time: m.time,
              position: m.position,
              color: m.color,
              shape: m.shape,
              text: m.text,
              size: 1,
            });
          });
        });

        if (allMarkers.length > 0) {
          // Sort by time
          allMarkers.sort((a, b) => a.time.localeCompare(b.time));
          import('lightweight-charts').then(lcm => {
            const { createSeriesMarkers } = lcm as { createSeriesMarkers?: (series: unknown, markers: unknown[]) => void };
            if (createSeriesMarkers) {
              createSeriesMarkers(candleSeries, allMarkers);
            }
          });
        }
      }

      mainChart.timeScale().fitContent();
      destroyFns.push(() => mainChart.remove());

      // MACD chart
      const macdChart = createChart(macdRef.current!, { ...commonOpts, width, height: 150 });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const macdLine = macdChart.addSeries(LineSeries as any, { color: COLORS.macdLine, lineWidth: 1, title: 'MACD' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const macdSignal = macdChart.addSeries(LineSeries as any, { color: COLORS.macdSignal, lineWidth: 1, title: 'Signal' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const macdHist = macdChart.addSeries(HistogramSeries as any, { title: 'Hist' });

      macdLine.setData(ohlcv.map((d, i) => {
        const v = indicators.macd[i]?.macd;
        return v != null ? { time: d.time, value: v } : null;
      }).filter(Boolean) as { time: string; value: number }[]);

      macdSignal.setData(ohlcv.map((d, i) => {
        const v = indicators.macd[i]?.signal;
        return v != null ? { time: d.time, value: v } : null;
      }).filter(Boolean) as { time: string; value: number }[]);

      macdHist.setData(ohlcv.map((d, i) => {
        const v = indicators.macd[i]?.histogram;
        return v != null ? { time: d.time, value: v, color: v >= 0 ? '#22c55e88' : '#ef444488' } : null;
      }).filter(Boolean) as { time: string; value: number; color: string }[]);

      macdChart.timeScale().fitContent();
      destroyFns.push(() => macdChart.remove());

      // RSI chart
      const rsiChart = createChart(rsiRef.current!, { ...commonOpts, width, height: 150 });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const rsiLine = rsiChart.addSeries(LineSeries as any, { color: COLORS.rsi, lineWidth: 1, title: 'RSI(14)' });

      const rsiData = ohlcv.map((d, i) => {
        const v = indicators.rsi[i];
        return v != null ? { time: d.time, value: v } : null;
      }).filter(Boolean) as { time: string; value: number }[];

      rsiLine.setData(rsiData);

      if (rsiData.length > 0) {
        const t1 = rsiData[0].time;
        const t2 = rsiData[rsiData.length - 1].time;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ob = rsiChart.addSeries(LineSeries as any, { color: '#ef444466', lineWidth: 1, lineStyle: 2 });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const os = rsiChart.addSeries(LineSeries as any, { color: '#22c55e66', lineWidth: 1, lineStyle: 2 });
        ob.setData([{ time: t1, value: 70 }, { time: t2, value: 70 }]);
        os.setData([{ time: t1, value: 30 }, { time: t2, value: 30 }]);
      }

      rsiChart.timeScale().fitContent();
      destroyFns.push(() => rsiChart.remove());

      // Sync time scales
      const charts = [mainChart, macdChart, rsiChart];
      charts.forEach((chart, i) => {
        chart.timeScale().subscribeVisibleLogicalRangeChange(range => {
          if (!range) return;
          charts.forEach((other, j) => {
            if (i !== j) other.timeScale().setVisibleLogicalRange(range);
          });
        });
      });

      const handleResize = () => {
        const w = mainRef.current?.clientWidth ?? 800;
        charts.forEach(c => c.applyOptions({ width: w }));
      };
      window.addEventListener('resize', handleResize);
      destroyFns.push(() => window.removeEventListener('resize', handleResize));
    });

    return () => {
      destroyFns.forEach(fn => fn());
      destroyFns = [];
    };
  }, [ohlcv, indicators, showBB, showMA, patterns, showPattern]);

  return (
    <div className="w-full">
      <div className="flex gap-3 mb-3 px-3 pt-3">
        <button
          onClick={() => setShowMA(v => !v)}
          className={`px-3 py-1 text-xs rounded border transition-colors ${showMA ? 'border-amber-500 text-amber-400 bg-amber-500/10' : 'border-gray-700 text-gray-500'}`}
        >
          이동평균선
        </button>
        <button
          onClick={() => setShowBB(v => !v)}
          className={`px-3 py-1 text-xs rounded border transition-colors ${showBB ? 'border-gray-400 text-gray-300 bg-gray-500/10' : 'border-gray-700 text-gray-500'}`}
        >
          볼린저밴드
        </button>
        {patterns && patterns.length > 0 && (
          <button
            onClick={() => setShowPattern(v => !v)}
            className={`px-3 py-1 text-xs rounded border transition-colors ${showPattern ? 'border-purple-500 text-purple-400 bg-purple-500/10' : 'border-gray-700 text-gray-500'}`}
          >
            패턴 오버레이
          </button>
        )}
        <div className="flex items-center gap-3 ml-2 text-xs text-gray-500">
          <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-amber-500 inline-block"></span>MA5</span>
          <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-blue-500 inline-block"></span>MA20</span>
          <span className="flex items-center gap-1"><span className="w-4 h-0.5 bg-violet-500 inline-block"></span>MA60</span>
        </div>
      </div>
      <div ref={mainRef} className="w-full" />
      <div className="text-xs text-gray-500 px-3 py-1 bg-[#0f1117] border-t border-gray-800">MACD (12, 26, 9)</div>
      <div ref={macdRef} className="w-full" />
      <div className="text-xs text-gray-500 px-3 py-1 bg-[#0f1117] border-t border-gray-800">RSI (14)</div>
      <div ref={rsiRef} className="w-full" />
    </div>
  );
}
