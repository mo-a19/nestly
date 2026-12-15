# Nestly — Property Marketplace

Sellers list properties for **sale and rent (USD)**, buyers find them. A full property
platform demo: search, compare, messaging, viewings, offers, seller analytics, plans
and admin moderation — in one static site with **no build step**.

![Nestly logo](assets/nestly-logo.png)

## Features

**Buyer**
- Hero search + full filters (purpose, type, price, beds, keyword), sort, grid/map view
- Property detail: photo gallery, amenities, price history, area info, similar homes
- Favourites, compare up to 3, recently viewed, saved searches
- Message sellers (enquiry threads), book viewings, submit offers
- Mortgage calculator (sale) and rent-affordability check (rent)
- Seller profiles with reviews, report listing, request documents, share link

**Seller**
- Dashboard with KPIs, performance bars and funnel
- 5-step add-property wizard with AI-assisted description draft (client-side template, labelled)
- My listings: pause/resume, mark sold/rented, feature with credits, price drop, delete
- Viewing requests approve/decline, offers accept/decline/counter
- Team list + invite (demo)

**Admin**
- Approve/reject pending listings (approved listings go live in search)
- Verify sellers, resolve reports, platform stats

**Platform**
- Role switcher (Buyer / Seller / Admin) — same saved data across roles
- Notifications centre, plans (Free / Seller Pro / Agency) with featured credits
- 20 fictional Austin listings seeded (sale + rent, 2 featured, 1 sold, 1 pending)
- State persists in `localStorage`; **Reset demo data** button in the top strip

## Run locally

No install, no build:

```bash
cd nestly-code
python3 -m http.server 8000
# open http://localhost:8000
```

Any static server works (`npx serve .` too). Opening `index.html` directly also works
in most browsers, but a local server is recommended.

## Push to GitHub

```bash
cd nestly-code
git init
git add .
git commit -m "Nestly property marketplace"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/nestly.git
git push -u origin main
```

Create the empty `nestly` repository on GitHub first (no README/.gitignore, to avoid
merge conflicts), and replace `YOUR-USERNAME` with your GitHub username.

## Deploy on Netlify

**Option A — connect GitHub (recommended, auto-deploys on push):**
1. Netlify dashboard → **Add new site → Import an existing project → GitHub**
2. Pick the `nestly` repo
3. Build command: *(leave empty)* · Publish directory: `.`
4. Deploy. `netlify.toml` in this repo already sets publish + SPA redirect.

**Option B — drag & drop:** Netlify dashboard → **Add new site → Deploy manually**,
drag this folder in. Done.

## Honest limitations (read before selling this as "real")

This is a **front-end demo**. Persistence is `localStorage` in one browser:
listings/messages/offers are **not shared between different people or devices**,
there are no real accounts, and plan payments are **simulated and labelled**.
Seed listings, sellers and prices are fictional; photos are Unsplash stock.

### Making it a real multi-user product

Add a backend — recommended: **Supabase** (Postgres + Auth + Storage + Row Level
Security) from this same front end, or Netlify Functions + a database. Suggested
tables:

| Table | Key fields |
|---|---|
| `users` | id, role flags, name, phone, agency, verified |
| `properties` | seller_id, title, purpose, type, price_cents, beds, baths, sqft, area, city, lat/lng, status, featured_until, views |
| `property_images` | property_id, storage_path, sort |
| `favourites`, `saved_searches`, `recently_viewed` | user_id, property_id / filters |
| `conversations`, `messages` | property_id, buyer_id, seller_id, body, read_at |
| `viewings` | property_id, buyer_id, date, time, status |
| `offers` | property_id, buyer_id, amount_cents, conditions, expiry, status, counter_cents |
| `notifications`, `reports`, `reviews` | user_id / seller_id, text, status |
| `plans`, `payments` | user_id, plan, featured_credits, stripe ids |

Then: Supabase Auth for real logins, Storage for photo uploads, Stripe for plan
payments, Resend for email alerts, Mapbox/Google Maps for the real map
(replace the stylised demo map), and env vars in Netlify
(`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `STRIPE_SECRET_KEY`, …) — never commit secrets.

## Project structure

```
index.html        App shell (header, role switch, footer, mobile tabs)
css/styles.css    Forest green / warm sand / terracotta theme
js/data.js        Seed sellers + 20 fictional listings + initial state
js/app.js         Router, all views, actions, localStorage persistence
assets/           Nestly logo (png + webp)
netlify.toml      Publish "." + SPA redirect
```

## Licence

Demo/portfolio code. Replace seed data, photos and branding before commercial use.

Landing page: premium marketing home (hero search, featured homes, seller showcase, pricing, FAQ) in index.html + js/app.js vHome(); app views unchanged.
