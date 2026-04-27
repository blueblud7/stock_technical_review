'use client';

import { AnalysisResult, StockInfo } from '@/lib/types';
import { formatPrice } from '@/lib/utils';
import { TrendingUp, TrendingDown, Minus, ShieldAlert, Target, AlertTriangle, BarChart2, Activity, LineChart, Layers, Shapes } from 'lucide-react';

interface AnalysisPanelProps {
  result: AnalysisResult;
  info?: StockInfo;
  detectedPatterns?: import('@/lib/patterns').DetectedPattern[];
}

const signalConfig = {
  BUY: {
    label: '매수',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
    border: 'border-emerald-500/40',
    icon: TrendingUp,
    barColor: 'bg-emerald-500',
  },
  SELL: {
    label: '매도',
    color: 'text-red-400',
    bg: 'bg-red-500/10',
    border: 'border-red-500/40',
    icon: TrendingDown,
    barColor: 'bg-red-500',
  },
  HOLD: {
    label: '관망',
    color: 'text-yellow-400',
    bg: 'bg-yellow-500/10',
    border: 'border-yellow-500/40',
    icon: Minus,
    barColor: 'bg-yellow-500',
  },
};

const patternTypeConfig = {
  bullish: { color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30', dot: 'bg-emerald-400' },
  bearish: { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/30', dot: 'bg-red-400' },
  neutral: { color: 'text-yellow-400', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', dot: 'bg-yellow-400' },
};

function Section({ icon: Icon, title, children }: { icon: React.ElementType; title: string; children: React.ReactNode }) {
  return (
    <div className="bg-[#161b27] border border-gray-800 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={15} className="text-blue-400" />
        <span className="text-sm font-semibold text-gray-300">{title}</span>
      </div>
      <p className="text-sm text-gray-400 leading-relaxed">{children}</p>
    </div>
  );
}

export default function AnalysisPanel({ result, info, detectedPatterns }: AnalysisPanelProps) {
  const cfg = signalConfig[result.signal];
  const SignalIcon = cfg.icon;

  return (
    <div className="space-y-4">
      {/* Signal Header */}
      <div className={`rounded-xl border ${cfg.border} ${cfg.bg} p-5`}>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-full ${cfg.bg} border ${cfg.border} flex items-center justify-center`}>
              <SignalIcon size={24} className={cfg.color} />
            </div>
            <div>
              <div className={`text-3xl font-black ${cfg.color}`}>{cfg.label}</div>
              <div className="text-xs text-gray-500 mt-0.5">신호 강도 {result.confidence}%</div>
            </div>
          </div>
          {info && (
            <div className="text-right">
              <div className="text-xs text-gray-500">{info.symbol}</div>
              <div className="text-lg font-bold text-white">{formatPrice(info.currentPrice, info.currency)}</div>
              <div className={`text-sm ${info.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {info.changePercent >= 0 ? '+' : ''}{info.changePercent.toFixed(2)}%
              </div>
            </div>
          )}
        </div>

        <div className="mb-3">
          <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className={`h-full ${cfg.barColor} rounded-full transition-all duration-700`}
              style={{ width: `${result.confidence}%` }}
            />
          </div>
        </div>

        <p className="text-base text-white font-medium">{result.summary}</p>
      </div>

      {/* Detected Patterns (from algo) */}
      {detectedPatterns && detectedPatterns.length > 0 && (
        <div className="bg-[#161b27] border border-gray-800 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <Shapes size={15} className="text-purple-400" />
            <span className="text-sm font-semibold text-gray-300">감지된 차트 패턴</span>
          </div>
          <div className="flex flex-wrap gap-2 mb-3">
            {detectedPatterns.map((p, i) => {
              const pc = patternTypeConfig[p.type];
              return (
                <span
                  key={i}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${pc.bg} ${pc.border} ${pc.color}`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${pc.dot}`} />
                  {p.nameKr}
                  <span className="text-gray-500 font-normal">{p.confidence}%</span>
                </span>
              );
            })}
          </div>
          {detectedPatterns.slice(0, 2).map((p, i) => (
            <p key={i} className="text-xs text-gray-500 leading-relaxed mb-1">{p.nameKr}: {p.description}</p>
          ))}
        </div>
      )}

      {/* Price Targets */}
      {(result.entry || result.stopLoss || result.takeProfit) && (
        <div className="grid grid-cols-3 gap-3">
          {result.entry && (
            <div className="bg-[#161b27] border border-gray-800 rounded-xl p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <Target size={12} className="text-blue-400" />
                <span className="text-xs text-gray-500">진입가</span>
              </div>
              <div className="text-base font-bold text-blue-400">{result.entry.toLocaleString()}</div>
            </div>
          )}
          {result.stopLoss && (
            <div className="bg-[#161b27] border border-gray-800 rounded-xl p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <ShieldAlert size={12} className="text-red-400" />
                <span className="text-xs text-gray-500">손절가</span>
              </div>
              <div className="text-base font-bold text-red-400">{result.stopLoss.toLocaleString()}</div>
            </div>
          )}
          {result.takeProfit && (
            <div className="bg-[#161b27] border border-gray-800 rounded-xl p-3 text-center">
              <div className="flex items-center justify-center gap-1 mb-1">
                <TrendingUp size={12} className="text-emerald-400" />
                <span className="text-xs text-gray-500">목표가</span>
              </div>
              <div className="text-base font-bold text-emerald-400">{result.takeProfit.toLocaleString()}</div>
            </div>
          )}
        </div>
      )}

      {/* Analysis Sections */}
      <div className="grid grid-cols-1 gap-3">
        <Section icon={LineChart} title="추세 분석">{result.trend}</Section>
        <Section icon={Activity} title="모멘텀">{result.momentum}</Section>
        <Section icon={Layers} title="지지 / 저항">{result.supportResistance}</Section>
        <Section icon={BarChart2} title="거래량">{result.volume}</Section>
        <Section icon={TrendingUp} title="보조지표 종합">{result.indicators}</Section>
        {result.patterns && result.patterns !== '뚜렷한 패턴 없음' && (
          <Section icon={Shapes} title="패턴 분석">{result.patterns}</Section>
        )}
      </div>

      {/* Risks */}
      {result.risks?.length > 0 && (
        <div className="bg-[#161b27] border border-orange-900/40 rounded-xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={15} className="text-orange-400" />
            <span className="text-sm font-semibold text-gray-300">리스크 요인</span>
          </div>
          <ul className="space-y-2">
            {result.risks.map((risk, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-gray-400">
                <span className="text-orange-400 mt-0.5">•</span>
                {risk}
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="text-xs text-gray-600 text-center pt-1">
        본 분석은 AI 기술적 분석 참고용이며 투자 권유가 아닙니다.
      </p>
    </div>
  );
}
