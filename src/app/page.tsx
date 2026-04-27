'use client';

import { useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import ImageUpload from '@/components/ImageUpload';
import AnalysisPanel from '@/components/AnalysisPanel';
import { StockDataResponse, AnalysisResult } from '@/lib/types';
import { detectPatterns, DetectedPattern } from '@/lib/patterns';
import { Search, Image as ImageIcon, Loader2, ChevronDown, TrendingUp } from 'lucide-react';

const StockChart = dynamic(() => import('@/components/StockChart'), { ssr: false });

const PERIOD_OPTIONS = [
  { label: '1개월', value: '1mo' },
  { label: '3개월', value: '3mo' },
  { label: '6개월', value: '6mo' },
  { label: '1년', value: '1y' },
  { label: '2년', value: '2y' },
];

const QUICK_SYMBOLS = [
  { label: '삼성전자', value: '005930.KS' },
  { label: 'SK하이닉스', value: '000660.KS' },
  { label: '카카오', value: '035720.KQ' },
  { label: 'AAPL', value: 'AAPL' },
  { label: 'NVDA', value: 'NVDA' },
  { label: 'BTC-USD', value: 'BTC-USD' },
  { label: 'ETH-USD', value: 'ETH-USD' },
];

type Tab = 'stock' | 'image';
type Phase = 'idle' | 'loading-data' | 'loading-analysis' | 'done' | 'error';

export default function Home() {
  const [tab, setTab] = useState<Tab>('stock');
  const [symbol, setSymbol] = useState('');
  const [period, setPeriod] = useState('6mo');
  const [phase, setPhase] = useState<Phase>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [stockData, setStockData] = useState<StockDataResponse | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | undefined>();
  const [detectedPatterns, setDetectedPatterns] = useState<DetectedPattern[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleStockAnalyze = async (sym?: string) => {
    const target = sym ?? symbol.trim().toUpperCase();
    if (!target) return;
    setPhase('loading-data');
    setErrorMsg('');
    setAnalysis(null);
    setStockData(null);

    try {
      const dataRes = await fetch(`/api/stock-data?symbol=${encodeURIComponent(target)}&period=${period}`);
      const data: StockDataResponse & { error?: string } = await dataRes.json();
      if (!dataRes.ok || data.error) throw new Error(data.error ?? '데이터 로딩 실패');

      setStockData(data);
      setDetectedPatterns(detectPatterns(data.ohlcv));
      setPhase('loading-analysis');

      const analysisRes = await fetch('/api/analyze-stock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ info: data.info, ohlcv: data.ohlcv, indicators: data.indicators }),
      });
      const analysisData: AnalysisResult & { error?: string } = await analysisRes.json();
      if (!analysisRes.ok || analysisData.error) throw new Error(analysisData.error ?? '분석 실패');

      setAnalysis(analysisData);
      setPhase('done');
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : '오류가 발생했습니다.');
      setPhase('error');
    }
  };

  const handleImageAnalyze = async () => {
    if (!imageFile) return;
    setPhase('loading-analysis');
    setErrorMsg('');
    setAnalysis(null);

    try {
      const form = new FormData();
      form.append('image', imageFile);

      const res = await fetch('/api/analyze-image', { method: 'POST', body: form });
      const data: AnalysisResult & { error?: string } = await res.json();
      if (!res.ok || data.error) throw new Error(data.error ?? '분석 실패');

      setAnalysis(data);
      setPhase('done');
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : '오류가 발생했습니다.');
      setPhase('error');
    }
  };

  const handleTabChange = (t: Tab) => {
    setTab(t);
    setPhase('idle');
    setAnalysis(null);
    setStockData(null);
    setErrorMsg('');
  };

  const isLoading = phase === 'loading-data' || phase === 'loading-analysis';

  return (
    <div className="min-h-screen bg-[#0a0e18] text-white">
      {/* Header */}
      <header className="border-b border-gray-800 bg-[#0f1117]">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <TrendingUp size={18} />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white leading-none">StockSkill</h1>
            <p className="text-xs text-gray-500">AI 기술적 분석</p>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {/* Tabs */}
        <div className="flex gap-1 bg-[#161b27] rounded-xl p-1 mb-6 w-fit">
          <button
            onClick={() => handleTabChange('stock')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === 'stock' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <Search size={15} />
            종목 검색
          </button>
          <button
            onClick={() => handleTabChange('image')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              tab === 'image' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-gray-200'
            }`}
          >
            <ImageIcon size={15} />
            차트 이미지
          </button>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">
          {/* Left: Input + Chart */}
          <div className="space-y-5">
            {tab === 'stock' && (
              <>
                {/* Search bar */}
                <div className="flex gap-2">
                  <div className="flex-1 flex gap-2">
                    <input
                      ref={inputRef}
                      type="text"
                      value={symbol}
                      onChange={e => setSymbol(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleStockAnalyze()}
                      placeholder="종목코드 입력 (예: 005930.KS, AAPL, BTC-USD)"
                      className="flex-1 bg-[#161b27] border border-gray-700 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 transition-colors"
                    />
                    <div className="relative">
                      <select
                        value={period}
                        onChange={e => setPeriod(e.target.value)}
                        className="appearance-none bg-[#161b27] border border-gray-700 rounded-xl px-4 py-3 pr-8 text-sm text-gray-300 focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        {PERIOD_OPTIONS.map(o => (
                          <option key={o.value} value={o.value}>{o.label}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                    </div>
                  </div>
                  <button
                    onClick={() => handleStockAnalyze()}
                    disabled={isLoading || !symbol.trim()}
                    className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed px-5 py-3 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2"
                  >
                    {isLoading ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
                    분석
                  </button>
                </div>

                {/* Quick symbols */}
                <div className="flex flex-wrap gap-2">
                  {QUICK_SYMBOLS.map(s => (
                    <button
                      key={s.value}
                      onClick={() => { setSymbol(s.value); handleStockAnalyze(s.value); }}
                      className="px-3 py-1.5 bg-[#161b27] hover:bg-[#1c2235] border border-gray-700 hover:border-gray-600 rounded-lg text-xs text-gray-400 hover:text-gray-200 transition-all"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </>
            )}

            {tab === 'image' && (
              <div className="space-y-4">
                <ImageUpload
                  onImageSelect={(file, preview) => {
                    setImageFile(file);
                    setImagePreview(preview);
                    setAnalysis(null);
                    setPhase('idle');
                  }}
                  preview={imagePreview}
                  onClear={() => {
                    setImageFile(null);
                    setImagePreview(undefined);
                    setAnalysis(null);
                    setPhase('idle');
                  }}
                />
                {imageFile && !isLoading && (
                  <button
                    onClick={handleImageAnalyze}
                    className="w-full bg-blue-600 hover:bg-blue-700 py-3 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2"
                  >
                    <TrendingUp size={16} />
                    차트 분석하기
                  </button>
                )}
              </div>
            )}

            {/* Loading states */}
            {phase === 'loading-data' && (
              <div className="flex items-center gap-3 text-sm text-gray-400 bg-[#161b27] border border-gray-800 rounded-xl px-4 py-3">
                <Loader2 size={15} className="animate-spin text-blue-400" />
                주가 데이터 및 지표 계산 중...
              </div>
            )}
            {phase === 'loading-analysis' && (
              <div className="flex items-center gap-3 text-sm text-gray-400 bg-[#161b27] border border-gray-800 rounded-xl px-4 py-3">
                <Loader2 size={15} className="animate-spin text-purple-400" />
                AI 기술적 분석 중...
              </div>
            )}
            {phase === 'error' && (
              <div className="flex items-center gap-3 text-sm text-red-400 bg-red-500/5 border border-red-900/50 rounded-xl px-4 py-3">
                오류: {errorMsg}
              </div>
            )}

            {/* Stock info bar */}
            {stockData && (
              <div className="flex items-center gap-4 bg-[#161b27] border border-gray-800 rounded-xl px-4 py-3">
                <div>
                  <div className="text-xs text-gray-500">{stockData.info.symbol}</div>
                  <div className="text-sm font-semibold text-white truncate max-w-[200px]">{stockData.info.name}</div>
                </div>
                <div className="ml-auto text-right">
                  <div className="text-lg font-bold text-white">
                    {stockData.info.currentPrice.toLocaleString()}
                    <span className="text-xs text-gray-500 ml-1">{stockData.info.currency}</span>
                  </div>
                  <div className={`text-sm ${stockData.info.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {stockData.info.changePercent >= 0 ? '+' : ''}{stockData.info.changePercent.toFixed(2)}%
                  </div>
                </div>
              </div>
            )}

            {/* Chart */}
            {stockData && (
              <div className="bg-[#0f1117] border border-gray-800 rounded-xl overflow-hidden">
                <StockChart ohlcv={stockData.ohlcv} indicators={stockData.indicators} patterns={detectedPatterns} />
              </div>
            )}

            {/* Mobile: show analysis below chart */}
            {analysis && (
              <div className="xl:hidden">
                <AnalysisPanel result={analysis} info={stockData?.info} detectedPatterns={detectedPatterns} />
              </div>
            )}
          </div>

          {/* Right: Analysis */}
          <div className="hidden xl:block">
            {analysis ? (
              <AnalysisPanel result={analysis} info={stockData?.info} detectedPatterns={detectedPatterns} />
            ) : (
              <div className="bg-[#161b27] border border-gray-800 rounded-xl p-8 text-center text-gray-600 h-64 flex flex-col items-center justify-center gap-3">
                <TrendingUp size={32} className="text-gray-700" />
                <div>
                  <p className="text-sm text-gray-500">종목을 검색하거나</p>
                  <p className="text-sm text-gray-500">차트 이미지를 업로드하면</p>
                  <p className="text-sm text-gray-500">AI 분석 결과가 여기에 표시됩니다</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
