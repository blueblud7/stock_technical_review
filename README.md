# StockSkill — AI 주식 기술적 분석

주식 차트 이미지를 업로드하거나 종목코드를 입력하면 AI가 기술적 분석을 수행하고 매수/매도 신호와 상세 근거를 제공하는 웹 애플리케이션입니다.

## 주요 기능

- **종목 검색 분석** — 종목코드 입력 시 Yahoo Finance에서 실시간 데이터 수집 → 기술적 지표 자동 계산 → AI 분석
- **차트 이미지 분석** — 캡처한 차트 이미지를 업로드하면 AI Vision이 직접 분석
- **차트 패턴 감지** — 알고리즘으로 10가지 이상의 차트 패턴 자동 감지 및 차트 오버레이 표시
- **인터랙티브 차트** — 캔들스틱 + 거래량 / MACD / RSI 패널, 마우스 줌·스크롤 동기화
- **매수/매도 신호** — 신뢰도(%), 진입가/손절가/목표가, 리스크 요인 포함

### 지원 종목

| 시장 | 형식 예시 |
|------|-----------|
| 국내 KOSPI | `005930.KS` (삼성전자) |
| 국내 KOSDAQ | `035720.KQ` (카카오) |
| 미국 주식 | `AAPL`, `NVDA`, `TSLA` |
| 암호화폐 | `BTC-USD`, `ETH-USD` |

### 감지 가능한 차트 패턴

컵앤핸들, 더블탑/바텀, 헤드앤숄더/역헤드앤숄더, 상승/하락/대칭삼각형, 상승/하락쐐기, 강세/약세 깃발형, 상향돌파/하향이탈

---

## 기술 스택

- **Frontend/Backend** — Next.js 14 (App Router, TypeScript)
- **차트** — TradingView Lightweight Charts v5
- **기술적 지표** — technicalindicators (MA, MACD, RSI, 볼린저밴드)
- **주가 데이터** — yahoo-finance2
- **AI 분석** — OpenAI GPT-5 Nano (Vision 포함)
- **스타일** — Tailwind CSS

---

## 설치 및 실행

### 요구사항

- Node.js 18 이상
- OpenAI API 키

### 설치

```bash
git clone https://github.com/blueblud7/stock_technical_review.git
cd stock_technical_review
npm install
```

### 환경 변수 설정

프로젝트 루트에 `.env.local` 파일을 생성합니다:

```bash
cp .env.local.example .env.local
```

`.env.local` 파일을 열고 OpenAI API 키를 입력합니다:

```
OPENAI_API_KEY=sk-proj-...
```

> OpenAI API 키는 [platform.openai.com](https://platform.openai.com/api-keys)에서 발급받을 수 있습니다.

### 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 접속

### 프로덕션 빌드

```bash
npm run build
npm start
```

---

## 사용법

### 1. 종목코드로 분석

1. **종목 검색** 탭 선택
2. 종목코드 입력 (예: `005930.KS`, `AAPL`, `BTC-USD`)
3. 기간 선택 (1개월 ~ 2년)
4. **분석** 버튼 클릭 또는 Enter
5. 차트 로딩 후 우측 패널에서 AI 분석 결과 확인

빠른 선택 버튼으로 주요 종목 즉시 분석 가능.

### 2. 차트 이미지로 분석

1. **차트 이미지** 탭 선택
2. 증권사 앱/HTS 캡처 이미지를 드래그&드롭 또는 클릭하여 업로드
3. **차트 분석하기** 버튼 클릭
4. AI Vision이 차트를 직접 읽고 분석 결과 제공

### 3. 분석 결과 보는 법

| 항목 | 설명 |
|------|------|
| 매수 / 매도 / 관망 | AI 종합 신호 |
| 신호 강도 | 0~100% 신뢰도 |
| 진입가 | 권장 매수 진입 가격 |
| 손절가 | 리스크 관리 손절 기준 |
| 목표가 | 1차 익절 목표 가격 |
| 패턴 뱃지 | 감지된 차트 패턴 및 신뢰도 |
| 차트 오버레이 | 패턴 형태를 차트 위에 직접 표시 |

### 차트 조작

- **마우스 휠** — 줌 인/아웃
- **드래그** — 좌우 스크롤
- **이동평균선 / 볼린저밴드 / 패턴 오버레이** — 상단 토글 버튼으로 on/off

---

## 프로젝트 구조

```
src/
├── app/
│   ├── api/
│   │   ├── stock-data/route.ts      # Yahoo Finance 데이터 + 지표 계산
│   │   ├── analyze-stock/route.ts   # GPT-5 Nano 데이터 기반 분석
│   │   └── analyze-image/route.ts   # GPT-5 Nano Vision 이미지 분석
│   ├── page.tsx                     # 메인 페이지
│   └── layout.tsx
├── components/
│   ├── StockChart.tsx               # TradingView Lightweight Charts + 패턴 오버레이
│   ├── AnalysisPanel.tsx            # 분석 결과 패널
│   └── ImageUpload.tsx              # 이미지 업로드
└── lib/
    ├── types.ts                     # TypeScript 타입 정의
    ├── indicators.ts                # 기술적 지표 계산 (MA, MACD, RSI, BB)
    ├── patterns.ts                  # 차트 패턴 감지 + 오버레이 데이터
    └── utils.ts                     # 유틸리티 함수
```

---

## 주의사항

> **본 서비스는 투자 참고용 AI 분석 도구이며, 투자 권유가 아닙니다.**  
> 모든 투자 결정은 본인 판단과 책임 하에 이루어져야 합니다.

## License

MIT
