# ScrumMan frontend

React 19 + Vite + Tailwind v4 app for ScrumMan.

Setup, environment variables, building and deployment for both the frontend
and the backend are documented in the [main README](../README.md).

Quick start (Node 20.19+ or 22.12+):

```bash
npm install
echo "VITE_API_URL=http://localhost:3001" > .env.local   # local backend
npm run dev        # http://localhost:5173
npm run build      # production build in dist/, uses .env.production
npm run lint
```
