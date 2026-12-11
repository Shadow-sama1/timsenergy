# Tim’s Energy

Responsive single-page energy solutions website built with standalone Angular, strict TypeScript, SCSS and Angular SSR/prerendering. The contact/quote API is a separate, minimal Express service.

## Requirements

- Node.js 22.12+ and npm
- Copy `.env.example` to `.env` for local API settings, or set those variables in your hosting provider.

## Run locally

1. Install frontend dependencies:

   ```bash
   npm install
   ```

2. In one terminal, start the API:

   ```bash
   npm run start:api
   ```

   The API listens on `http://localhost:4300`. For another frontend origin, set `ALLOWED_ORIGINS` to a comma-separated origin allowlist.

3. In a second terminal, start Angular:

   ```bash
   npm start
   ```

   Open `http://localhost:4200`. The Angular development server proxies `/api` requests to the local Express API.

4. Create an optimized SSR/prerender build:

   ```bash
   npm run build
   ```

   Serve the Angular SSR output with `npm run serve:ssr:tims-energy`.

## Deploy

- **Vercel / Netlify frontend:** set production values in `src/environments/environment.prod.ts`, build with `npm run build`, and publish `dist/tims-energy/browser`. The root page is prerendered; use the platform's Angular SSR adapter if you want to run the Angular Node SSR server rather than serve the prerendered page statically.
- **Node SSR frontend:** deploy the project to a Node 22.12+ host, run `npm ci && npm run build`, and start with `npm run serve:ssr:tims-energy`. Set `PORT` in the host environment.
- **API:** deploy `server/api.mjs` as a Node 22.12+ service with start command `npm run start:api`. Set `PORT`, `ALLOWED_ORIGINS`, and `ENQUIRY_WEBHOOK_URL` in the host environment. Configure the production Angular `API_ORIGIN` to the API's HTTPS origin before building. The endpoint validates submissions, limits each IP to 8 requests per 15 minutes, and allows only configured CORS origins.
- Set `ENQUIRY_WEBHOOK_URL` to your CRM/email automation HTTPS endpoint before enabling form submissions; the API forwards only validated, allowlisted fields and returns an explicit error if delivery is unconfigured or fails. Optionally set `ENQUIRY_WEBHOOK_TOKEN` for a bearer token. Keep provider credentials in host environment variables, never in frontend code.
- When deploying behind a trusted reverse proxy, configure Express `trust proxy` for the actual proxy topology so IP rate limiting uses the client address. Do not trust arbitrary forwarded headers.
- Set the canonical website URL, sitemap URL, contact information, service area, and WhatsApp number to verified business values before launch.
- Replace `public/assets/logo.svg` and `public/assets/preloader.png` with approved brand artwork. Replace the 1200×630 social-card placeholder with your final share art. Replace `public/assets/apple-touch-icon.png` with your approved 180×180 PNG.

## Project map

```text
src/
  app/                       Standalone page component, template and responsive SCSS
  environments/              WhatsApp/contact settings and calculator assumptions
  index.html                 Document metadata, font preconnects and critical image preload
  server.ts                  Angular SSR server entry
server/
  api.mjs                    Express contact/quote endpoint
public/
  assets/                    Logo, preloader and social-card placeholders
  manifest.webmanifest       Web app manifest
  robots.txt / sitemap.xml   Search crawler files
```

## Launch checklist

- [ ] Update `WHATSAPP_NUMBER` in both environment files to your international digits-only number; check every WhatsApp CTA.
- [ ] Replace the logo and preloader artwork; verify logo clicks return to Home and clear the URL hash.
- [ ] Keep preloader behavior per page load; confirm the minimum display and safety timeout.
- [ ] Test mobile navigation at 320px and wider: top-right toggle, outside click, Escape and focus trap.
- [ ] Replace sample stats, testimonials, contact details, service area and working hours with verified information.
- [ ] Replace `SOCIAL_LINKS` placeholder URLs in both environment files with official profiles.
- [ ] Review calculator assumptions and add a real quote/email/CRM delivery provider to the API.
- [ ] Set the canonical site/API URLs, CORS allowlist and crawler sitemap; replace the social-card placeholder with a 1200×630 raster image.
- [ ] Check responsive layouts at 320, 375, 768, 1024, 1280 and 1920px, and run Lighthouse audits before launch.
