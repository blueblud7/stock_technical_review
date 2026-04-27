import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { buildIndicatorSummary } from '@/lib/indicators';
import { detectPatterns } from '@/lib/patterns';
import { OHLCVData, IndicatorData, StockInfo, AnalysisResult } from '@/lib/types';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `당신은 전문 주식 기술적 분석가입니다. 주어진 주가 데이터, 기술적 지표, 차트 패턴을 종합 분석하여 매수/매도 신호와 근거를 제공합니다.

반드시 다음 JSON 형식으로만 응답하세요 (다른 텍스트 없이):
{
  "signal": "BUY" | "SELL" | "HOLD",
  "confidence": 숫자(0-100),
  "summary": "한 줄 핵심 요약 (패턴명 포함)",
  "trend": "추세 분석 (2-3문장)",
  "momentum": "모멘텀 분석 (2-3문장)",
  "supportResistance": "지지/저항선 분석 (2-3문장)",
  "volume": "거래량 분석 (1-2문장)",
  "indicators": "보조지표 종합 분석 (2-3문장)",
  "patterns": "감지된 차트 패턴 해석 및 매매 의미 (2-4문장, 패턴이 없으면 '뚜렷한 패턴 없음')",
  "entry": 진입가격(숫자, 없으면 null),
  "stopLoss": 손절가격(숫자, 없으면 null),
  "takeProfit": 목표가격(숫자, 없으면 null),
  "risks": ["리스크1", "리스크2", "리스크3"]
}`;

export async function POST(req: NextRequest) {
  try {
    const { info, ohlcv, indicators }: { info: StockInfo; ohlcv: OHLCVData[]; indicators: IndicatorData } = await req.json();

    const detectedPatterns = detectPatterns(ohlcv);
    const patternText = detectedPatterns.length > 0
      ? detectedPatterns.map(p => `- ${p.nameKr}(${p.name}): 신뢰도 ${p.confidence}%, ${p.type === 'bullish' ? '강세' : p.type === 'bearish' ? '약세' : '중립'} / ${p.description}`).join('\n')
      : '- 뚜렷한 차트 패턴 없음';

    const summary = buildIndicatorSummary(ohlcv, indicators);

    const userMessage = `종목: ${info.name} (${info.symbol})
현재가: ${info.currentPrice.toLocaleString()} ${info.currency}
등락: ${info.change >= 0 ? '+' : ''}${info.change.toFixed(2)} (${info.changePercent >= 0 ? '+' : ''}${info.changePercent.toFixed(2)}%)

[감지된 차트 패턴]
${patternText}

[기술적 지표]
${summary}

위 데이터를 종합하여 기술적 분석을 수행하고 JSON으로 응답해주세요.`;

    const response = await client.chat.completions.create({
      model: 'gpt-5-nano',
      max_completion_tokens: 8000,
      messages: [
        { role: 'developer', content: SYSTEM_PROMPT },
        { role: 'user', content: userMessage },
      ],
    });

    const text = response.choices[0]?.message?.content ?? '';
    if (!text) throw new Error('모델 응답이 비어있습니다.');
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error(`JSON 파싱 실패: ${text.slice(0, 100)}`);
    const result: AnalysisResult = JSON.parse(jsonMatch[0]);
    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : '분석 중 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
