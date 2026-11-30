# Vulture Security Services website

Marketing site for Vulture Security Services Ltd., Calgary. Replaces the Wix site at vulturesecurity.ca.
Set up the same way as the Aspire site:

- **Framework:** Next.js, exported as a static site (`out/`)
- **Hosting:** GitHub Pages at vulturesecurity.ca, deployed automatically on every push to `main`
- **Forms:** the contact form and the risk assessment form save to a Supabase `leads` table and email info@vulturesecurity.ca

## Pages

| Route | What it is |
| --- | --- |
| `/` | Home: hero, services, who we protect, how we show up, our standard, partners, contact |
| `/risk-assessment/` | Free risk assessment request, a 3-step form |
| `/blog/` | News & Updates. Appears in the menu once a post is published |

## Editing content

- Copy, services, contact details, form options and partner logos: [`src/lib/site.ts`](src/lib/site.ts)
- Images: `src/assets/` (imported in code so they work under the GitHub Pages base path)
- Anything in `[brackets]` is a placeholder, e.g. the licence number in the footer

## News & Updates posts

Posts are Markdown files in [`src/content/posts/`](src/content/posts). Add a file, push to `main`, and the site rebuilds.
Each file starts with:

```
---
title: Post title
excerpt: One or two sentences for listings and search results.
date: 2026-05-13
author: Vulture Security Services
draft: false
---
```

`draft: true` keeps a post out of the site. The post migrated from Wix is a draft until the ranked table of
ten communities is pasted in where the `TODO` is.

## Leads (Supabase)

Both forms insert into `public.leads` in the shared **virus-demos** Supabase project, the same one Aspire uses.
Every row is tagged `site = 'vulture-security'`. Visitors can insert rows but never read them.

- Contact form rows have `interest = 'General enquiry'`
- Risk assessment rows have `interest = 'Free risk assessment'`, with property type, services, coverage, start date,
  address, company and preferred contact in `message`

To see leads: Supabase dashboard → virus-demos → Table Editor → `leads` → filter `site` = `vulture-security`.

The URL and publishable key in `.env.production` are browser-safe values meant to be public.
Never put a secret or service-role key in this repo. To move Vulture to its own Supabase project later, run
[`supabase/leads.sql`](supabase/leads.sql) in that project and swap the two values in `.env.production`.

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: .env.production already points at the shared project
npm run dev                  # http://localhost:3000
```

`npm run build` writes the static site to `out/`, and `npm run preview` serves it.

## Deploying

`.github/workflows/deploy.yml` builds and publishes to GitHub Pages on every push to `main`.
The site is served at the root of **https://vulturesecurity.ca**.

- Repo Settings → Pages → Source: **GitHub Actions**, Custom domain: `vulturesecurity.ca`, **Enforce HTTPS** on.
- No `CNAME` file: GitHub ignores it when publishing with Actions.

### DNS (GoDaddy)

The domain's DNS is at GoDaddy. Email is Microsoft 365, also through GoDaddy.

| Type | Name | Value | Purpose |
| --- | --- | --- | --- |
| A | `@` | `185.199.108.153` | Website (GitHub Pages) |
| A | `@` | `185.199.109.153` | Website |
| A | `@` | `185.199.110.153` | Website |
| A | `@` | `185.199.111.153` | Website |
| CNAME | `www` | `miker888.github.io` | Website, www redirects to the bare domain |

Leave the Microsoft 365 records alone: the root `MX` (`...mail.protection.outlook.com`), the root `TXT`
records (`NETORG...onmicrosoft.com` and `v=spf1 include:secureserver.net -all`), `_dmarc`, `autodiscover`
and any other email entries.

## Email alerts for new inquiries

Both forms do two things at once: save the inquiry to Supabase and post it to a Google Apps Script web app,
which emails it to info@vulturesecurity.ca. A submission counts as sent if either one works, so one outage
never loses a lead.

- Script: [`apps-script/Code.gs`](apps-script/Code.gs), with setup steps at the top. It runs in the Google
  account that deployed it, so alerts come from that Gmail address as "Vulture Security Website".
  Hitting Reply goes straight to the visitor.
- The web app URL (ends in `/exec`) goes in `.env.production` as `NEXT_PUBLIC_INQUIRY_EMAIL_URL`. Push to `main`
  to redeploy.
- Limits: 30 alert emails an hour (flood guard), plus Google's daily Apps Script email quota. Every inquiry is
  still saved in Supabase.
- To change the script: Apps Script > Deploy > Manage deployments > edit > Version: New version > Deploy.
  The URL stays the same.
