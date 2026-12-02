# PClouds Frontend

React, TypeScript, and Vite frontend for the PClouds customer and developer experiences.
The Node.js API is maintained separately in `sammypoundz/pclouds`.

## Local development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `VITE_API_URL` to the backend API URL, including `/api`.
3. Run `npm run dev`.

For a local backend at `http://localhost:3001`, leave `VITE_API_URL` unset to use the Vite `/api` development proxy.

## Vercel deployment

- Import `sammypoundz/pcloudsfrontend`.
- Use the repository root as the project root.
- Build command: `npm run build`
- Output directory: `dist`
- Set `VITE_API_URL` to the deployed backend URL ending in `/api`, for example `https://your-backend.onrender.com/api`.
- Redeploy after changing environment variables.

The backend's `FRONTEND_URL` must include the deployed frontend origin so browser API requests pass CORS checks.
# pcloudsfrontend
