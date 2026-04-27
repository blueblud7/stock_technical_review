import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';
import { AnalysisResult } from '@/lib/types';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const SYSTEM_PROMPT = `당신은 전문 주식 차트 기술적 분석가입니다. 주어진 주식 차트 이미지를 분석하여 매수/매도 신호와 상세한 근거를 제공합니다.

차트에서 다음을 식별하세요:
- 주가 추세 (상승/하락/횡보)
- 이동평균선 배열과 교차 (골든크로스/데드크로스)
- 지지선과 저항선
- 캔들스틱 패턴 (도지, 망치형, 장악형 등)
- 거래량 패턴
- 보조지표 (RSI, MACD, 스토캐스틱 등이 보일 경우)
- 차트 패턴: 컵앤핸들, 헤드앤숄더, 역헤드앤숄더, 더블탑, 더블바텀, 상승/하락/대칭삼각형, 상승/하락쐐기, 강세/약세 깃발형, 돌파/이탈

반드시 다음 JSON 형식으로만 응답하세요 (다른 텍스트 없이):
{
  "signal": "BUY" | "SELL" | "HOLD",
  "confidence": 숫자(0-100),
  "summary": "한 줄 핵심 요약 (감지된 패턴명 포함)",
  "trend": "추세 분석 (2-3문장)",
  "momentum": "모멘텀 분석 (2-3문장)",
  "supportResistance": "지지/저항선 분석 (2-3문장)",
  "volume": "거래량 분석 (1-2문장, 차트에 없으면 '거래량 정보 없음')",
  "indicators": "보조지표 분석 (2-3문장, 없으면 '보조지표 미표시')",
  "patterns": "차트에서 식별된 패턴명과 매매 의미 상세 설명 (2-4문장, 없으면 '뚜렷한 패턴 없음')",
  "entry": 진입가격(숫자, 차트에서 읽을 수 없으면 null),
  "stopLoss": 손절가격(숫자, 차트에서 읽을 수 없으면 null),
  "takeProfit": 목표가격(숫자, 차트에서 읽을 수 없으면 null),
  "risks": ["리스크1", "리스크2", "리스크3"]
}`;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('image') as File;

    if (!file) {
      return NextResponse.json({ error: '이미지를 업로드해주세요.' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const base64 = Buffer.from(bytes).toString('base64');
    const mediaType = file.type || 'image/jpeg';

    const response = await client.chat.completions.create({
      model: 'gpt-5-nano',
      max_completion_tokens: 8000,
      messages: [
        { role: 'developer', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: [
            {
              type: 'image_url',
              image_url: { url: `data:${mediaType};base64,${base64}` },
            },
            {
              type: 'text',
              text: '이 주식 차트를 기술적 분석해주세요. JSON 형식으로만 응답하세요.',
            },
          ],
        },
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
