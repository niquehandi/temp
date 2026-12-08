# Instructions for coding agents

**Task:** turn this dashboard into a ChatGPT app (MCP server + widget) hosted on Vercel. Follow [`docs/CHATGPT_APP_PLAN.md`](docs/CHATGPT_APP_PLAN.md) phase by phase. Pass each phase's **Check** before starting the next. Re-verify the items in §9 of the plan against the current docs before building.

## Project basics
- Stack: Vite + React 19 + TypeScript (strict) + Tailwind 3.
- Run locally with `npm run dev` (port 5180). `npm run build` must pass with no type errors.
- Data types in `src/data/types.ts` are the contract between server and widget. Extend them, don't fork them.
- `src/data/{types,sample,selectors}.ts` and the new `actions.ts` must stay free of React and DOM imports, because the server imports them.

## Rules
- **v1 is read and track only.** No tools that message guests, change bookings or prices, take payments, or write to Turno.
- **Manual requests are first-class.** Phone, WhatsApp, photo, email and in-person requests share the same list, lifecycle and counts as AI-found ones.
- **Secrets only in Vercel environment variables.** Never put them in the widget bundle, in tool results, or in the repo. Commit `.env.example` only.
- **Times are Asia/Bangkok (UTC+7).** Vercel runs in UTC, so don't rely on server local time for "today/tomorrow".
- **Keep the local sample-data web app working** for development.
