# SEO fixes for instacertify.com

Branch: `seo-fixes-2026-12`. Changes are local and uncommitted. Nothing was deployed, and no CMS or production database content was changed. The branch also contains earlier uncommitted work from `seo-homepage-premium`.

## Files changed for each task

### Task 1: Redirects and 404 pages
- `frontend/src/lib/publicPaths.ts`, `frontend/src/lib/content.ts`, `frontend/src/lib/siteNav.ts`, `frontend/src/lib/breadcrumbs.ts`, `frontend/src/pages/index.astro`: public quality addresses use `/services/quality`. The CMS records keep their stored addresses.
- `backend/app/Http/Requests/StoreLeadRequest.php`: enquiries from the new quality addresses still match the stored service.
- `frontend/src/lib/redirects.ts`, `frontend/src/pages/redirects.caddy.ts`: permanent server-side redirects, resolved to the final destination, preserving query parameters.
- `frontend/src/pages/404.astro`, `content/page-copy.json`: "Page not found", with search and links to Home, Services, BIS certification and Contact.

### Task 2: Canonicals, sitemap and internal links
- `frontend/src/layouts/Layout.astro`, `frontend/astro.config.mjs`, `frontend/scripts/normalize-seo.mjs`, `frontend/package.json`, `scripts/seo-check.mjs`.
- `robots.txt` was left unchanged because it does not block pages that should be indexed.

### Task 3: One LMPC page
- No merge was applied. Waiting for Search Console data and the owner's choice.

### Task 4: Facts and titles
- Proposed CMS edits are in `seo-output/cms-changes.csv`. Conflicting site-wide statements are listed in `seo-output/conflicting-facts.csv`.

### Task 5: Service page template
- `backend/app/Filament/Components/ServiceSummaryFields.php`, `backend/app/Filament/Resources/Services/Schemas/ServiceForm.php`, `backend/app/Filament/Resources/Pages/PageResource.php`, `backend/app/Filament/Resources/Pages/Pages/EditPage.php`.
- `frontend/src/lib/serviceContent.ts`, `frontend/src/lib/types.ts`, `frontend/src/components/ServiceFacts.astro`, `frontend/src/components/ServiceProject.astro`, `frontend/src/components/ServicePage.astro`, `frontend/src/components/ServiceSection.astro`, `frontend/src/components/LandingPage.astro`, `frontend/src/components/CtaBand.astro`, `frontend/src/components/LeadScroll.astro`, `frontend/src/layouts/Layout.astro`.
- The duplicate logo strip was already hidden from screen readers in `frontend/src/components/LogoMarquee.astro`.

### Task 6: Sitewide HTML fixes
- `frontend/src/pages/index.astro`, `frontend/src/components/HeroWatermark.astro`, `frontend/src/components/ServiceCard.astro`, `frontend/src/components/ContentPage.astro`, `frontend/src/components/LandingPage.astro`, `frontend/src/lib/siteNav.ts`, `backend/app/Support/HeaderMenu.php`, `backend/app/Http/Resources/ServiceResource.php`.
- "All Wireless & Telecom" now opens `/services`, and "All Fieldwork and events" opens `/resources`.

### Task 7: Structured data
- `frontend/src/components/StructuredData.astro`, `frontend/src/lib/visibleBreadcrumbs.ts`, `frontend/src/layouts/Layout.astro`, `frontend/src/lib/breadcrumbs.ts`.
- The site already had organization, website, webpage, breadcrumb, service, FAQ, how-to, article, event and listing markup. The homepage now includes `Organization`, and breadcrumbs follow the visible breadcrumb navigation.
- No `AggregateRating` or `Review` markup was found for the "4.9/5 rated by 28 clients" badge. No new FAQ markup was added.

### Task 8: BIS standards library
- `backend/database/migrations/2026_12_26_000000_add_technical_details_to_standards_table.php`, `backend/app/Models/Standard.php`, `backend/app/Http/Resources/StandardResource.php`, `backend/app/Filament/Resources/Standards/StandardResource.php`, `frontend/src/components/StandardPage.astro`, `frontend/src/components/StandardsPage.astro`.
- `seo-output/standards-audit.csv`: 337 rows (the listing and 336 detail pages). 166 are marked `improve` and 171 `keep`. No titles, slugs or index settings were changed.

### Task 9: Enquiry tracking
- `frontend/src/scripts/consent.ts`, `frontend/src/scripts/leads.ts`, `frontend/src/scripts/attribution.ts`, `frontend/src/scripts/trackingPosition.ts`, `frontend/src/scripts/equipment-enquiry.ts`, `frontend/src/components/CookieConsent.astro`, `frontend/src/lib/cookies.ts`.
- `backend/database/migrations/2026_12_26_000001_add_landing_page_to_leads_table.php`, `backend/app/Models/Lead.php`, `backend/app/Http/Requests/StoreLeadRequest.php`, `backend/app/Http/Requests/StoreEquipmentEnquiryRequest.php`, `backend/app/Http/Controllers/Api/V1/EquipmentController.php`, `backend/app/Filament/Resources/Leads/Schemas/LeadForm.php`, `backend/app/Console/Commands/PrunePersonalData.php`, `backend/app/Support/ConversionApis.php`.
- The existing `generate_lead` event is reused, including the choice between browser and server delivery. Existing Google Ads conversion tags were kept. Equipment enquiries now send an analytics-only `generate_lead` event after a successful save.

## Check results

- Full frontend build from the live CMS: 2,555 pages built successfully.
- Backend tests: 362 passed, 5,740 assertions.
- `node scripts/seo-check.mjs`: 2,490 sitemap URLs, 0 errors.
- `node scripts/seo-check.mjs --base http://127.0.0.1:4330`: 2,490 sitemap URLs, 0 errors. This local server applies the generated redirect rules; Caddy itself was not available locally.
- `frontend/scripts/link-check.mjs`: no issues reported.
- Scan of all 2,555 built pages: one H1 per page, no skipped heading levels, no images missing alt text or dimensions, no internal links through redirects, and no remaining `services/qualitiy` addresses. Two empty headings remain only as placeholders that JavaScript fills in: the fee finder dialog and the search results heading.
- All 357 article structured-data entries contain headline, image, published date, modified date and author.
- Local HTTP checks: `/blog`, `/blog/`, `/services/qualitiy`, `/services/qualitiy/i-assurance` and `/services/qualitiy/m-assurance` returned 301 to the correct page. The three new quality pages returned 200. `/products/does-not-exist`, `/does-not-exist` and `/blog/does-not-exist` returned 404. `/lmpc?gclid=test123` redirected to `/lmpc-packaging-india?gclid=test123`.
- Browser checks: BIS CRS desktop page and its scroll-to-form button, mobile 404 page, mobile LMPC landing page, and the standards filter. All 336 standards remained linked while the filter was active.
- Browser tracking test with mocked requests: no events or attribution were recorded without consent; a failed form submission sent no lead event; a successful submission sent one `generate_lead`; phone and WhatsApp clicks sent the new events with page path and position; withdrawing consent cleared attribution.

### Mobile Lighthouse

| Page | Performance | Accessibility | Best practices | SEO | LCP | CLS |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 100 | 97 | 96 | 100 | 1.73 s | 0 |
| `/certification/india/bis-crs-mark-certification` | 100 | 97 | 96 | 100 | 0.91 s | 0 |
| `/certification/india/wpc-eta-approval` | 100 | 97 | 96 | 100 | 0.91 s | 0 |
| `/lmpc-packaging-india` | 100 | 97 | 96 | 100 | 1.15 s | 0 |
| `/msds-authoring-landing` | 100 | 97 | 96 | 100 | 1.15 s | 0 |
| `/services/quality` | 100 | 97 | 100 | 100 | 1.66 s | 0 |
| `/resources/standards/mandatory-bis-standard` | 100 | 97 | 100 | 100 | 1.06 s | 0 |
| `/resources/standards/mandatory-bis-standard/bis-isi-mark-air-purifier-is-302-part-1` | 100 | 97 | 100 | 100 | 1.28 s | 0 |
| `/resources/blogs/surge-testing-complete-guide-to-iec-61000-4-5-procedure-compliance-2027-updated` | 100 | 97 | 100 | 100 | 1.21 s | 0 |
| `/contact` | 100 | 97 | 100 | 100 | 1.20 s | 0 |

These are local lab measurements on ten representative pages. All are within Google's 2.5 s LCP threshold. The homepage LCP was 1.73 s again on a second run, which is higher than the 1.4 s baseline stated in the SEO sheet. Real-user INP was not measured.

### Similar pages

| Pages | Result |
| --- | --- |
| `battery-testing-standards-is-16805-2018-iec-62619-2017` and its `-2` version | Different text on the same topic. Both are self-canonical. |
| `environmental-testing-iec-61373-2010` and its `-2` version | Different text on the same topic. Both are self-canonical. |

Neither pair was merged.

Nine indexable pages have a canonical pointing to another page and are excluded from the sitemap: `/certification/india/imei-icdr-registration`, `/cosmetics-industry`, `/electronic-industry`, `/emi-emc-testingi`, `/food-industry`, `/polymers-plastics-industry`, `/resources/blogs/how-to-get-bee-certificate-in-india`, `/software-industry` and `/toys-industry`. These existing aliases were kept pending approval.

## Redirects added

- `/blog` → `/resources/blogs`
- `/blog/{slug}` → `/resources/blogs/{slug}` for each existing blog post
- `/services/qualitiy` → `/services/quality`
- `/services/qualitiy/i-assurance` → `/services/quality/i-assurance`
- `/services/qualitiy/m-assurance` → `/services/quality/m-assurance`

The full list, including trailing-slash and `.html` variants, is in `seo-output/redirects.csv`: 244 primary redirects and 731 rules in total.

## NEEDS OWNER INPUT

- `seo-input/redirect-map.csv` was not provided.
- `seo-input/gsc-pages.csv` was not provided. Which LMPC page should be kept: `/lmpc-packaging-india` or `/services/indian-registration-compliances/business-licenses/lmpc-for-packaging`?
- Confirm the four LMPC facts against the current rules before publishing.
- Confirm whether to publish the prices in the SEO sheet. An earlier instruction was not to show consulting prices. No new price was written into the website code.
- Reply time: "24 hours" or "1 business day". See `seo-output/conflicting-facts.csv`.
- Approvals count: "100+" or "120+". See the same file. The homepage also shows a separate counter, "120+ Certifications & licences".
- Company description: "testing marketplace" or "compliance-consultancy firm". See the same file.
- WPC ETA timeline: the hero steps show 1–10 days, while the lower timeline shows 18–37 working days.
- Organization address: the structured data keeps the corporate office shown by the CMS, 2nd Floor, Office 205, C-127, AGS Park, C Block, Sector 63, Noida. The SEO sheet gives A-34, Sector 63A, which the site lists as the registered office. Choose which address to use.
- Real project examples and reviewers for the priority service pages.

## CMS changes waiting to be applied

`seo-output/cms-changes.csv` contains 68 proposed changes for both LMPC pages, BIS CRS, WPC ETA and the MSDS landing page. Array indexes start at 0. Apply only one set of LMPC metadata after choosing the page to keep. Empty new values for WPC sections mean that the section was merged into another field; clear those sections in the CMS.

## Not completed

- LMPC merge: waiting for Search Console data and a decision.
- Redirects from `seo-input/redirect-map.csv`: file not provided.
- Standards content, title, slug and index changes: waiting for approval of `seo-output/standards-audit.csv`.
- `consult.instacertify.com`: no reference to this subdomain was found in the repository, so its pages could not be compared.
- Google Rich Results Test: to be run by the owner after staging or launch.
- The two new database migrations must run when this code is deployed.
- No commits were created, because commits are made only on request.
