# SmartStore Analyzer 🔍

네이버 스마트스토어 상세페이지를 전문가 시점에서 자동 분석하고,
심각도별 개선 보고서를 생성하는 웹 애플리케이션입니다.

## 기술 스택

- **프론트엔드**: Next.js 16 + TypeScript + Tailwind CSS
- **백엔드**: Next.js API Routes + Puppeteer
- **데이터베이스**: Supabase (PostgreSQL + Storage)
- **배포**: Vercel

## 주요 기능

| 기능 | 설명 |
|------|------|
| 🔍 자동 크롤링 | Puppeteer로 상세페이지를 자동 크롤링 |
| 📊 전문가 분석 | SEO, 비주얼, 신뢰도, UX, 안전인증 등 10가지 항목 분석 |
| 📸 스크린샷 캡처 | 페이지 전체를 스크롤하며 스크린샷 캡처 |
| 📝 보고서 생성 | 심각도별 이슈 카드, 강점, 액션 플랜 포함 |
| 💾 Supabase 저장 | 보고서와 스크린샷을 Supabase에 자동 저장 |
| 🚀 Vercel 배포 | Vercel로 원클릭 배포 |

## 시작하기

### 1. 패키지 설치

```bash
npm install
```

### 2. 환경변수 설정

`.env.local` 파일을 편집하세요:

```env
# Supabase 설정 (Supabase 대시보드에서 확인)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Vercel 배포 시 true로 설정
IS_VERCEL=false
```

### 3. Supabase 설정

1. [Supabase](https://supabase.com)에서 새 프로젝트를 생성합니다.
2. SQL Editor에서 `supabase-schema.sql` 파일의 내용을 실행합니다.
3. Storage에서 `screenshots` 버킷이 생성되었는지 확인합니다.
4. 프로젝트의 API URL과 키를 `.env.local`에 입력합니다.

### 4. 로컬 개발 서버 실행

```bash
npx next dev --webpack
```

### 5. 접속

http://localhost:3000 에서 앱을 사용합니다.

## Vercel 배포

### 1. Vercel에 연결

```bash
npx vercel
```

### 2. 환경변수 설정

Vercel 대시보드 → Settings → Environment Variables에서 아래 변수를 추가합니다:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `IS_VERCEL` = `true`

### 3. 배포

```bash
npx vercel --prod
```

> ⚠️ **주의**: Vercel의 서버리스 함수는 기본 10초 타임아웃을 가집니다.
> 분석이 완료되려면 Vercel Pro 플랜(60초 타임아웃)이 필요할 수 있습니다.

## 분석 항목

| 카테고리 | 분석 내용 |
|---------|---------|
| SEO | 상품명 길이, 키워드 구성, 이미지 alt 텍스트 |
| 가격 | 할인 표시, 가격 가시성 |
| 신뢰도 | 리뷰 수, Q&A 수 |
| 비주얼 | 이미지 수, 동영상 유무 |
| UX | 페이지 길이, 스크롤 피로도 |
| 안전/인증 | KC인증, 안전확인 정보 |
| 정보 | 사이즈, 소재, 배송, 교환/반품 |
| 마케팅 | 선물/단체주문 안내 |
| 소통 | Q&A, FAQ |
