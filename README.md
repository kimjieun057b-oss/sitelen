This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Supabase 설정

진단 결과는 Supabase Postgres에 저장된다. 처음 설정할 때:

1. [supabase.com](https://supabase.com)에서 새 프로젝트를 만든다.
2. Supabase 대시보드의 SQL Editor에서 `supabase/migrations/` 안의 `.sql` 파일을 파일명(타임스탬프) 순서대로 모두 실행해 테이블/컬럼을 만든다.
3. `.env.example`을 `.env.local`로 복사하고, 대시보드의 Project Settings > API에서 프로젝트 URL과 `service_role` 키를 채운다.

`SUPABASE_SERVICE_ROLE_KEY`는 서버 전용 비밀 키다. 브라우저 코드나 `NEXT_PUBLIC_` 환경변수에 노출하지 않는다 — 모든 Supabase 접근은 Next.js 서버 라우트(`src/app/api/**`)를 통해서만 이루어진다.

## Cloudflare Workers AI 설정 (Phase 4)

진단 결과에 대한 AI 참고 설명은 Cloudflare Workers AI를 호출해 생성한다(Worker가 아니라 일반 REST API로 호출하므로 배포 플랫폼은 그대로 Vercel이다).

1. Cloudflare 대시보드 우측 사이드바에서 **Account ID**를 확인한다.
2. **My Profile > API Tokens > Create Token**에서 "Workers AI"에 Edit 권한을 준 토큰을 만든다.
3. `.env.local`에 `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`을 채운다.

이 값들도 서버 전용이며, 스캔 결과 화면에서 사용자가 "AI 설명 보기"를 눌러야 호출된다(스캔 완료 시 자동 호출 아님). 한 번 생성된 설명은 `scan_jobs.ai_explanation_json`에 저장되어 재방문 시 다시 호출하지 않는다.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
