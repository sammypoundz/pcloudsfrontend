# PClouds Frontend

React, TypeScript, and Vite frontend for the PClouds customer and developer experiences.
The Node.js API is maintained separately in `sammypoundz/pclouds`.

## Local development

1. Install dependencies with `npm install`.
2. Optionally copy `.env.example` to `.env` to override the default backend API URL. Include `/api` in `VITE_API_URL`.
3. Run `npm run dev`.

When `VITE_API_URL` is unset, development uses the Vite `/api` proxy and production uses `https://pclouds.onrender.com/api`.

## Vercel deployment

- Import `sammypoundz/pcloudsfrontend`.
- Use the repository root as the project root.
- Build command: `npm run build`
- Output directory: `dist`
- The frontend defaults to `https://pclouds.onrender.com/api`. Set `VITE_API_URL` only when using a different backend, and include `/api`.
- Redeploy after changing environment variables.

The backend's `FRONTEND_URL` must include the deployed frontend origin so browser API requests pass CORS checks.
# pcloudsfrontend
