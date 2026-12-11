# WiZrd Labs — Approved Service Catalogue v1

**Status:** Business-approved catalogue reference  
**Currency:** USD (unless a future signed quotation explicitly states otherwise)  
**Scope:** 20 services, 80 core packages, 10 standalone offers.  
**Authority:** This document records the approved v1 commercial definitions. Do not silently change prices, names, limits, inclusions, exclusions, timelines, revisions or payment terms.

## Implementation rules

1. Each service below is a separate catalogue service with its own stable ID. In particular, **CRM Systems and Client Portal Solutions are separate services**.
2. Each service has four core packages. The catalogue must contain exactly 20 services and 80 core packages, plus the 10 standalone offers listed below.
3. All quoted prices are USD. A `+` price is a starting price, not a fixed final quote. Monthly prices must be represented as recurring monthly fees; one-time prices must not be treated as subscriptions.
4. Keep service/package identifiers stable and independent of display names. Store numeric price and billing/pricing mode as structured fields; do not store formatted price strings as the only price representation.
5. Preserve all included limits and exclusions. Do not infer extra inclusions. Where a phrase says “where supported”, “where relevant”, “subject to eligibility” or “as scoped”, preserve that qualification in customer-facing data.
6. These approved offers do **not** prove present delivery capability, supplier availability, profitability or margin. Do not mark any service operationally verified based on this document.
7. Custom packages and `starting at` prices require discovery and a tailored quotation. Do not allow the system or AI to promise a final custom price from the starting figure alone.
8. The data should be kept in a typed, version-controlled source of truth for this phase. Do not connect a database or introduce backend dependencies.

---

# A. Software & Digital Systems

## 1. Website Development (`website-development`)

### Launch Website — $499 one-time
- One custom single-page website, up to 7 sections.
- Brand styling and responsive layouts.
- Contact form routed to one designated email; WhatsApp click-to-chat; social links.
- Basic on-page SEO and basic analytics.
- SSL/deployment configuration where supported.
- One revision round; handover instructions; 14-day bug support.
- Timeline: 7–10 business days.

### Business Website — $999 one-time
- Up to 5 unique pages (Home, About, Services, Contact and one other).
- Custom UI; responsive layouts; contact/lead forms; WhatsApp/social links; Google Maps where relevant.
- Basic technical/on-page SEO, sitemap/robots, Analytics/Search Console.
- Performance optimization and basic accessibility checks; deployment.
- 2 revision rounds; 30-day bug support.
- Timeline: 10–15 business days.

### Professional Website — $1,999 one-time
- Up to 10 pages; bespoke UI/UX.
- One CMS content collection and up to 20 initial CMS entries; blog/news.
- Advanced lead forms; one standard integration.
- Technical SEO, structured data, analytics plus up to 3 conversion events.
- Performance/accessibility testing; CMS training; deployment.
- 3 revision rounds; 30-day bug support.
- Timeline: 15–25 business days.

### Custom Digital Experience — starting at $3,500
- Bespoke complex platforms and digital experiences; detailed discovery, scope and technical specification required.
- Final features, integrations, timeline and price are quoted after discovery.

**Commercial terms:** 50% deposit / 50% before production launch and handover. Customer supplies copy and assets. Domain, hosting, premium plugins/subscriptions, professional photography, full copywriting, complex integrations and extra pages are separately scoped. Revision rounds are consolidated and remain within approved scope. Bug support fixes defects against the approved specification, not new features or changes.

## 2. E-Commerce Solutions (`ecommerce-solutions`)

### Store Launch — $1,999 one-time
- Configure an existing commerce platform and custom storefront.
- Up to 25 products and 5 categories; standard product variants.
- Cart/checkout; one compatible payment gateway, subject to country/account eligibility.
- One shipping zone/basic shipping method or pickup.
- Basic inventory/order management; order emails; customer/store policy pages.
- Responsive design, SEO and analytics.
- 2 revisions; training; 30-day bug support.
- Timeline: 3–5 weeks.

### Business Commerce — $3,999 one-time
- Up to 100 products and 15 categories; advanced variants.
- Search/filtering; customer accounts; coupons/promotions.
- Up to 2 payment gateways and 3 shipping zones.
- Enhanced inventory/order history; newsletter; one standard integration.
- Abandoned cart where supported; enhanced analytics/conversion events.
- 3 revisions; training; 45-day support.
- Timeline: 5–8 weeks.

### Commerce Pro — $6,999 one-time
- Up to 500 products and 25 categories; advanced catalogue and search.
- Up to 3 payment gateways and 5 shipping zones.
- Inventory; multi-customer pricing where supported.
- Up to one standard shipping/fulfilment integration and one standard CRM/accounting/ERP integration.
- Abandoned-cart functionality and notifications where supported; analytics.
- 3 revisions; training; 60-day support.
- Timeline: 8–12 weeks.

### Custom Commerce Platform — starting at $10,000
- Marketplace, subscriptions, wholesale/B2B, multi-store, international or bespoke commerce platforms.
- Scope, technical architecture, integrations, timeline and price determined after discovery.

**Commercial terms:** 50% / 30% / 20% at commencement, staging approval and before launch. Third-party licences, hosting, domain, gateway fees, carrier costs, photography, data migration and custom functions are excluded unless explicitly quoted. Payment gateway eligibility must be verified against merchant country, currency and provider.

## 3. Mobile App Development (`mobile-app-development`)

### App Launch — $2,999 one-time
- One platform: Android OR iOS.
- Up to 8 unique screens; one primary journey; one user role.
- Basic authentication/profile if needed; basic backend integration; one core data workflow.
- Analytics/crash monitoring; agreed-device testing; assistance with one store submission.
- 2 UI revision rounds; source-code handover; 30-day bug support.
- Timeline: 6–10 weeks.

### Business App — $5,999 one-time
- Cross-platform Android and iOS using a shared codebase.
- Up to 15 screens and 2 roles.
- Backend/database configuration; up to 2 core workflows; push notifications; up to 2 standard integrations.
- Basic admin interface; analytics/crash monitoring; compatibility testing.
- App-store submission assistance for both platforms; 3 UI revision rounds; source/documentation handover; 45-day support.
- Timeline: 10–16 weeks.

### Mobile Pro — $9,999 one-time
- Android and iOS; up to 25 screens and 3 roles.
- Advanced backend; 3 workflows and 3 integrations.
- Realtime features where appropriate; advanced push notifications.
- Admin dashboard up to 8 views; one standard payment integration subject to eligibility.
- Advanced testing; release/beta preparation; 3 revision rounds; technical documentation; 60-day support.
- Timeline: 16–24 weeks.

### Custom Mobile Platform — starting at $15,000
- Marketplace, fintech, delivery, offline-first, geolocation and other bespoke mobile platforms.
- Discovery, risk review, architecture, scope and quotation required.

**Commercial terms:** 40% / 30% / 20% / 10% at commencement, approved UI/UX prototype, feature-complete test build and QA/handover. Customer owns developer/backend accounts and data. Accounts, hosting, APIs, SMS, subscriptions and app-store fees are separate. Store approval is not guaranteed. Source handover follows final payment.

## 4. Booking & Scheduling (`booking-scheduling`)

### Booking Starter — $1,999 one-time
- Configure an existing platform for one location, up to 10 staff and 20 services.
- Availability, appointment form, staff calendar and email confirmation.
- Admin dashboard; manual reschedule/cancel; responsive interface.
- 2 revisions; 30-day support.
- Timeline: 2–3 weeks.

### Business Booking — $3,999 one-time
- Up to 3 locations, 25 staff and 50 services.
- Staff availability, customer accounts, email reminders and booking rules.
- One compatible payment integration for deposits; Google Calendar where supported.
- Booking/revenue reports; 3 revisions; 45-day support.
- Timeline: 4–6 weeks.

### Booking Pro — $6,999 one-time
- Up to 10 locations, 100 staff and 100 services.
- Resource allocation, recurring appointments, waitlists/workflows and roles.
- Advanced reports; 3 integrations; 3 revisions; 60-day support.
- Timeline: 8–12 weeks.

### Custom Booking Platform — starting at $12,000
- Booking marketplaces, franchise/multi-organization and complex scheduling systems.
- Discovery and custom quotation required.

**Commercial terms:** 50% / 30% / 20%. Third-party SMS/WhatsApp charges, hosting and payment fees are separate.

## 5. CRM Systems (`crm-systems`)

### CRM Launch — $1,499 one-time
- Configure one existing CRM platform; up to 5 users.
- One pipeline with up to 10 stages; up to 1,000 contacts imported from one clean CSV.
- Up to 15 custom fields; lead/customer records; tasks/follow-up.
- One email integration; one lead form; 2 simple automations; one dashboard.
- Training/documentation; 2 revisions; 30-day support.
- Timeline: 2–3 weeks.

### Business CRM — $3,499 one-time
- Up to 15 users, 3 pipelines and 5,000 contacts.
- Up to 30 fields and 3 roles; 5 automations; 3 integrations; 3 forms.
- Activity tracking, segmentation, automated assignments and dashboard with up to 5 views.
- 2 clean imports; 3 revisions; 45-day support.
- Timeline: 3–5 weeks.

### CRM Pro — $6,999 one-time
- Up to 30 users, 5 pipelines and 10,000 contacts.
- Up to 50 fields and 5 roles; 10 automations; 5 integrations.
- Lead qualification/routing; lifecycle tracking; forecasting/reporting up to 8 views.
- 3 data imports; audit; 3 revisions; 60-day support.
- Timeline: 6–10 weeks.

### Custom CRM Platform — starting at $15,000
- Bespoke CRM platform requiring custom architecture and scope.

**Commercial terms:** 50% / 30% / 20%. Platform/user licences, SMS/WhatsApp, premium integrations, API development, data cleanup, hosting and administration are separate. Customer owns records and preferably the CRM account. The first three packages configure/customize an existing CRM; they are not scratch-built CRM systems.

## 6. Client Portal Solutions (`client-portal-solutions`)

### Client Portal Launch — $4,999 one-time
- One existing portal platform; branded setup; admin/client roles and authentication.
- Dashboard/profile; document upload/download; project/service status; 4 modules.
- Up to 100 client invitations; email notifications; one admin dashboard.
- One clean CSV import; training/documentation; 2 revisions; 30-day support.
- Timeline: 3–5 weeks.

### Business Client Portal — $9,999 one-time
- Custom-developed branded portal; 3 roles and 6 modules.
- 3 workflows; support tickets; project/order tracking; documents and notification preferences.
- Email workflows; one integration; admin dashboard up to 5 views.
- 2 migrations; 3 revisions; 45-day support.
- Timeline: 6–10 weeks.

### Client Portal Pro — $19,999 one-time
- Bespoke architecture; 5 roles and 10 modules; 5 workflows.
- Approval processes, document versioning, audit trail, search and reporting.
- Department management; 3 integrations; admin dashboard up to 8 views.
- Advanced access control; security/performance testing; 3 revisions; 60-day support.
- Timeline: 10–16 weeks.

### Custom Client Platform — starting at $35,000
- Multi-tenant platforms, SSO, complex permissions, document/billing/ERP/CRM API integrations.
- Discovery and custom quotation required.

**Commercial terms:** 50% / 30% / 20%. Hosting, storage, subscriptions, SMS, signatures and integrations are separate. Server-side authentication and data isolation are mandatory requirements.

## 7. Invoicing Solutions (`invoicing-solutions`)

### Invoice Launch — $1,499 one-time
- Configure one existing invoicing platform; one entity and up to 3 users.
- Up to 500 customer records and products/services.
- Templates, quotes/invoices/receipts, numbering, manual payment recording and tracking.
- Customer balances, receivables dashboard, PDF/email.
- One customer-approved tax configuration; training/documentation; 2 revisions; 30-day support.
- Timeline: 2–3 weeks.

### Business Invoicing — $3,499 one-time
- Up to 10 users, 3 branches under one entity and 5,000 customers/products.
- Credit notes, partial payments, recurring invoices, overdue emails and statements.
- Expense tracking, basic reconciliation, 3 roles and 3 approval workflows.
- One payment collection integration and one accounting/CRM integration; reports.
- 3 revisions; 45-day support.
- Timeline: 3–6 weeks.

### Invoice Pro — $6,999 one-time
- Up to 30 users, 5 branches and 15,000 customers/products.
- 5 roles, advanced approval, recurring billing, reminders and receivables reports.
- Dashboard up to 8 views; 5 integrations; one payment provider.
- Accounting integration/export, audit logs and data migration.
- 3 revisions; 60-day support.
- Timeline: 6–10 weeks.

### Custom Billing & Finance Platform — starting at $15,000
- Bespoke multi-company or subscription billing/finance platform.
- Discovery and custom quotation required.

**Commercial terms:** 50% / 30% / 20%. Country-specific tax certification/compliance is not guaranteed without verification. Accounting services, payroll, tax filing and statutory reports are excluded. Third-party fees are separate.

## 8. Stock & Inventory Management (`stock-inventory-management`)

### Stock Launch — $2,499 one-time
- One entity/location and up to 5 users; up to 1,000 SKUs.
- Product categories/variants, suppliers, receive/issue, adjustments and low-stock alerts.
- Stock counts, basic purchase orders and one clean import.
- Basic valuation/movement reports; one dashboard; training/documentation.
- 2 revisions; 30-day support.
- Timeline: 2–4 weeks.

### Business Inventory — $5,999 one-time
- Up to 3 locations, 15 users, 5,000 SKUs and 3 roles.
- Purchase/goods receipt, transfers, returns and barcode scanning with compatible hardware.
- Reorder rules and stock movement; 2 clean imports.
- One standard POS/e-commerce integration; reports up to 5 views.
- 3 revisions; 45-day support.
- Timeline: 4–8 weeks.

### Inventory Pro — $12,999 one-time
- Up to 10 locations, 30 users, 15,000 SKUs and 5 roles.
- Batch/serial/expiry tracking where platform supports it; advanced transfers.
- Up to 100 bin locations; barcode workflows, replenishment and cycle counts.
- Valuation/movement, supplier performance and 3 integrations.
- Dashboard up to 8 views; 3 migrations; audit; 3 revisions; 60-day support.
- Timeline: 8–14 weeks.

### Custom Inventory & Operations Platform — starting at $25,000
- WMS, offline-first, RFID, manufacturing, ERP or multi-company operations.
- Discovery and custom quotation required.

**Commercial terms:** 50% / 30% / 20%. Hardware, licences, network, migration cleanup, integrations and cloud costs are separate. Customer is responsible for accurate opening stock. Offline operation must be specifically designed and tested; never imply it is included by default.

## 9. POS Systems (`pos-systems`)

### POS Launch — $2,499 one-time
- Configure one existing POS; one entity/location and one checkout station.
- Up to 3 users and 1,000 SKUs; categories/pricing.
- Compatible barcode scanner configuration; sales/receipts; cash/card/manual payment recording.
- Discounts/returns; cash opening/closing; basic reports and stock visibility.
- One printer configuration; one clean import; 2 revisions; 30-day support.
- Timeline: 2–4 weeks.

### Business POS — $5,999 one-time
- Up to 2 locations, 5 checkout stations, 15 users, 5,000 SKUs and 3 roles.
- Synchronized sales/stock; customers/suppliers; purchase orders; returns/exchanges; discounts.
- Shifts, cash reconciliation, expenses and sales reports.
- One inventory/e-commerce/accounting integration; 2 hardware setups; 2 clean imports.
- 3 revisions; 45-day support.
- Timeline: 4–7 weeks.

### POS Pro — $12,999 one-time
- Up to 5 locations, 15 stations, 50 users, 20,000 SKUs and 5 roles.
- Centralized products/pricing, transfers, approvals and cash management.
- Loyalty and analytics; 3 integrations; audit logs.
- Offline only if supported and tested; 3 migrations; 3 revisions; 60-day support.
- Timeline: 8–12 weeks.

### Custom POS & Retail Operations Platform — starting at $25,000
- Retail/franchise, restaurant/kitchen, pharmacy, offline, hardware/payment/ERP or other bespoke operations.
- Discovery and custom quotation required.

**Commercial terms:** 50% / 30% / 20%. Hardware, licences, terminals, provider fees, hosting/network and advanced fiscal integrations are separate. Do not claim fiscal compliance without verification.

## 10. Automation & AI (`automation-ai`)

### Automation Starter — $1,499 one-time
- Process assessment; up to 3 workflows and 3 apps.
- Each workflow: one trigger, up to 8 actions and 2 branches.
- One lead form, emails, basic synchronization/deduplication, logs/errors and dashboard.
- Training/documentation; 2 revisions; 30-day support.
- Timeline: 2–3 weeks.
- No generative AI chatbot in this package.

### Business Automation — $3,999 one-time
- Up to 7 workflows and 5 apps.
- Each workflow: up to 12 actions and 4 branches.
- One AI website chatbot; knowledge base up to 20 customer-supplied documents/pages.
- 3 lead forms; AI lead qualification/routing; 2 email sequences of up to 5 steps.
- Human handoff; one CRM integration; one approval workflow; dashboard up to 3 views.
- 3 revisions; 45-day support.
- Timeline: 4–6 weeks.

### AI Automation Pro — $7,999 one-time
- Up to 15 workflows and 8 apps.
- Each workflow: up to 20 actions and 6 branches.
- One AI assistant on 2 channels; knowledge base up to 50 documents/pages.
- AI lead qualification/intent, summaries, routing and support workflows.
- 3 sequences of up to 10 steps; up to 3 integrations.
- Human approvals/escalation; dashboard up to 5 views; logs, retries and alerts.
- 3 revisions; 60-day support.
- Timeline: 6–10 weeks.

### Custom AI & Automation Platform — starting at $15,000
- Custom agents, multi-agent systems, RAG, complex integrations, document processing, orchestration and enterprise access.
- Discovery and custom quotation required.

**Commercial terms:** 50% / 30% / 20%. Platform/API/LLM costs, WhatsApp/SMS/email usage, CRM, hosting and ongoing maintenance are separate. Never promise unlimited workflows or messages. Define failure handling and human handoff.

---

# B. Branding & Design

## 11. Logo Design (`logo-design`)

### Logo Starter — $199 one-time
- One primary logo concept selected from up to 2 initial directions.
- 2 revisions; colour and monochrome versions.
- PNG/JPEG exports, transparent background and usage guidance.

### Professional Logo — $399 one-time
- Up to 3 initial directions; one primary logo and 2 variations.
- Brand mark/icon; colour/monochrome versions; 3 revisions.
- PNG/JPEG/SVG/PDF; transparent assets and usage guide.

### Signature Logo Suite — $799 one-time
- Up to 4 directions; primary/secondary logo and brand mark/icon.
- Horizontal/stacked versions; colour/monochrome/reverse treatments.
- 3 revisions; editable vector source; exports for light/dark backgrounds; usage guide.

### Custom Logo & Visual Mark — starting at $1,500
- Bespoke research and direction; advanced concepts; custom geometric/illustrated marks and expanded documentation.
- Discovery and custom quotation required.

**Commercial terms:** 50% at start / 50% before source handover. Trademark availability/registration is not guaranteed. Third-party font/stock licensing must be disclosed.

## 12. Brand Identity (`brand-identity`)

### Brand Essentials — $999 one-time
- Discovery and one creative session; up to 2 directions.
- One selected logo suite: primary/secondary logo and brand mark/icon.
- Primary/secondary colour palette, typography and basic graphics.
- Mini brand guidelines up to 10 pages.
- Business card, email signature and 2 social templates.
- PNG/SVG/PDF exports; 2 revisions; 30-day clarification support.

### Complete Brand Identity — $2,499 one-time
- Positioning workshop; audience definition; review of up to 5 competitors.
- 3 creative directions; refined logo family; complete colour/typography/graphics system.
- Photo direction; voice and communication principles.
- Brand guidelines up to 25 pages; stationery; 6 social templates; 5-slide deck.
- Print/digital exports; 3 revisions; handover; 45-day clarification support.

### Brand System & Rollout — $4,999 one-time
- Extended discovery and review; architecture for one master brand.
- Logo, visual, illustration and iconography system.
- Comprehensive guidelines up to 50 pages.
- 12 social templates; 8 stationery/marketing assets; 10-slide deck.
- Simple logo animation; brand rollout training; 3 revisions; 60-day clarification support.

### Custom Brand Transformation — starting at $10,000
- Multi-brand strategy, research/positioning/naming, governance and rollout.
- Discovery and custom quotation required.

**Commercial terms:** 50% / 30% / 20% at start, creative direction and final delivery. Trademark/legal work, licensed fonts/stock, photography, print production, website, campaigns, translation and copywriting are separate. Existing logos may be used after suitability assessment.

## 13. Marketing Materials (`marketing-materials`)

### Marketing Essentials — $299 one-time
- Two-sided business card.
- One flyer OR one poster.
- Brand application; print-ready PDF and digital PNG/JPEG.
- One print size for each item; 2 revisions.
- Timeline: 5–7 business days.

### Business Collateral Kit — $799 one-time
- Business card; 2 flyer/poster designs; four-panel brochure; letterhead.
- Cohesive design; print and digital files; 3 revisions.
- Editable files where licensed.
- Timeline: 10–15 business days.

### Campaign & Presentation Suite — $1,499 one-time
- One creative direction; poster; 2 flyers; six-panel brochure.
- Presentation deck up to 12 slides; 3 digital adaptations.
- Exports and editable files where licensed; 3 revisions.
- Timeline: 15–20 business days.

### Custom Marketing Collateral System — starting at $3,500
- Catalogues, brochures, annual reports, corporate decks, event/exhibition material, campaigns and multilingual design.
- Custom scope and quotation required.

**Commercial terms:** 50% / 30% / 20%. Printing/production/logistics, copywriting, photography, stock licences, translation and additional sizes/pages are separately scoped. Customer/printer supplies specifications for bleed, colour and trim.

## 14. Packaging & Product Design (`packaging-product-design`)

### Label Essentials — $499 one-time
- One SKU and one label; up to 2 creative directions with one selected.
- Front/back label if applicable; one product mockup.
- Print-ready PDF based on printer specifications; digital PNG/JPEG.
- 2 revisions.
- Timeline: 5–7 business days.

### Product Packaging — $1,499 one-time
- One SKU and one primary packaging format; up to 3 creative directions.
- Custom artwork; one manufacturer-supplied dieline adaptation.
- 3D mockups; material/finish recommendations.
- Print-ready PDF and digital presentation exports.
- 3 revisions; editable source files where licensed.
- Timeline: 10–15 business days.

### Packaging Range System — $3,999 one-time
- Up to 5 SKUs and 2 packaging formats.
- One coordinated design direction and master artwork; product variants.
- 3D mockups for all SKUs; one shipping insert design.
- Material/finish guidance; manufacturer-supplied dieline adaptation.
- Print-ready files for all products and digital assets.
- 3 consolidated revision rounds.
- Timeline: 3–5 weeks.

### Custom Packaging & Product Experience — starting at $7,500
- Up to 10 initial SKUs and 3 formats.
- Product-range packaging architecture, custom packaging, inserts/unboxing and mockups.
- Retail display concepts and launch assets; material/finish direction.
- Manufacturer/printer coordination and production artwork.
- Structural engineering, physical prototypes and specialized manufacturing design are separately scoped.

**Commercial terms:** 50% / 30% / 20% at commencement, approved concept and final production artwork/handover. Excludes physical printing/manufacturing, packaging materials, samples, moulds/tooling, structural engineering, product photography, formulation, barcode purchase, regulatory label approval/certification, translation and copywriting. Customer supplies accurate approved mandatory product information; printer/manufacturer supplies correct dielines/specifications. Do not promise manufacturing or regulatory compliance.

## 15. Social Media Branding (`social-media-branding`)

### Social Profile Essentials — $399 one-time
- Up to 2 platforms.
- Profile image/avatar; cover/header where supported.
- 6 reusable templates: 4 feed posts and 2 stories.
- Platform-specific sizing; one-page social visual style sheet.
- PNG/JPG exports; 2 revision rounds.
- Timeline: 5–7 business days.

### Social Media Brand Kit — $799 one-time
- Up to 3 platforms; profile images and cover graphics.
- 12 templates: 5 feed posts, 3 stories, 2 carousels and 2 promotional designs.
- 6 highlight cover icons; platform-specific adaptations.
- Social visual guidelines; editable Canva templates and PNG/JPG exports.
- 3 revision rounds.
- Timeline: 7–10 business days.

### Social Identity System — $1,499 one-time
- Up to 5 platforms; profile images and cover graphics.
- 20 templates: 8 feed posts, 5 stories, 4 carousels and 3 promotional/announcement designs.
- 12 highlight cover icons; up to 3 pinned-post cover designs.
- Platform adaptations/export sizes; detailed visual guidelines.
- Editable Canva templates and final exports; 3 revision rounds.
- Timeline: 10–15 business days.

### Custom Social Brand System — starting at $3,500
- Bespoke social brand architecture and visual direction.
- Multi-platform/channel design system; custom template library scoped to project.
- Brand-specific campaign/announcement layouts; multi-location/multi-brand adaptations.
- Comprehensive social design guidelines; team handover and usage documentation.
- Custom revision schedule and delivery plan.

**Commercial terms:** 50% commencement / 50% before final editable-file handover. Customer supplies approved logo, brand assets, business information, product imagery and required copy. Brand Identity is separately scoped if no usable identity exists. Excludes monthly content creation, captions/copywriting, publishing, account/community management, paid ads/ad spend, analytics reporting, influencer campaigns and video production. Templates do not guarantee growth/engagement. Account creation/management is not included. Canva editability depends on customer account and third-party asset licences. Brand Identity's limited social templates are not to be double-charged; this service is the expanded social-specific reusable design system.

---

# C. Marketing, Content & Growth

## 16. SEO (`seo`)

### SEO Foundation — $999 one-time
- One website; up to 10 priority pages.
- Initial technical SEO audit; keyword research/mapping for up to 20 keyword groups.
- Page titles, meta descriptions, headings and on-page optimization.
- Internal linking recommendations and implementation.
- Sitemap, robots.txt, canonical and indexing checks.
- Basic structured data where supported.
- Google Search Console and Google Analytics 4 setup where access permits.
- Baseline performance report and prioritized recommendations.
- 2 revision rounds.
- Timeline: 2–3 weeks.

### SEO Growth — $999/month
- One website and one target market; up to 25 priority pages.
- Track up to 20 target keywords; optimize up to 3 existing pages monthly.
- Monthly technical SEO review; up to 4 hours of standard technical fixes/month.
- One SEO content brief/month; internal-linking improvements.
- One Google Business Profile optimization/maintenance scope for eligible local businesses.
- Monthly performance report and one strategy review.
- Minimum initial engagement: 3 months.

### SEO Pro — $1,999/month
- One website, one target market and one primary language; up to 100 priority pages.
- Track up to 50 target keywords; optimize up to 6 existing pages monthly.
- Monthly technical SEO review; up to 8 hours of standard technical fixes/month.
- Two SEO content briefs/month; advanced internal-linking and content-gap analysis.
- Quarterly competitor SEO analysis; ethical link opportunity research and outreach planning.
- One Google Business Profile optimization/maintenance scope where relevant.
- Monthly report and strategy review.
- Minimum initial engagement: 3 months.

### Custom SEO & Search Visibility — starting at $4,000
- Multi-market/multi-language SEO, large e-commerce/product catalogues, multi-location SEO, complex technical SEO and migration planning.
- Advanced content/search strategy and custom reporting.
- Scope and milestones determined after discovery.

### Standalone offer: SEO Audit & Roadmap — $499 one-time
- Technical audit of up to 25 indexable URLs.
- Keyword research for up to 20 keyword groups.
- Review of up to 10 priority pages; comparison against up to 3 competitors.
- Prioritized 90-day action plan.
- Timeline: 7–10 business days.
- Standalone; not mandatory when purchasing SEO Foundation.

**Commercial terms:** Foundation: 50% upfront / 50% before handover. Monthly plans billed in advance, 3-month initial commitment, then monthly billing. Customer supplies website/domain access, approved business information, Google account access where needed, analytics data and approvals. Excludes website development/redesign, extensive copywriting/article production, paid ads/ad spend, paid backlinks, purchased reviews, hosting, premium subscriptions, translation and major development. No private blog networks, spam backlinks, fake reviews or manipulative tactics. No guaranteed rankings or traffic; SEO results can take months.

## 17. Paid Advertising (`paid-advertising`)

### Ads Launch — $399/month
- One platform: Meta Ads, Google Ads or TikTok Ads; one account.
- Up to 2 active campaigns and one target market.
- Campaign strategy, audience and targeting configuration.
- Up to 3 new static ad creative designs and 3 copy variations monthly.
- Conversion tracking where supported; weekly monitoring/optimization.
- Monthly report and one review session.
- Managed monthly ad-spend ceiling: $2,000.
- Minimum initial engagement: 3 months.

### Ads Growth — $799/month
- Up to 2 platforms, one account per platform; up to 5 active campaigns total.
- Up to 2 target markets; campaign funnel planning and audience segmentation.
- Up to 6 static ad creative designs and 6 copy variations monthly.
- Retargeting where supported; conversion tracking and event monitoring.
- Weekly optimization and A/B testing; landing-page performance review/recommendations.
- Biweekly reports and one monthly strategy session.
- Managed monthly ad-spend ceiling: $7,500.
- Minimum initial engagement: 3 months.

### Performance Ads — $1,499/month
- Up to 3 platforms, one account per platform; up to 10 active campaigns total.
- Up to 3 target markets; advanced campaign/funnel strategy.
- Up to 10 static ad creative designs and 10 copy variations monthly.
- Retargeting/custom audiences where supported; advanced conversion tracking/attribution where available.
- Structured creative/audience testing; weekly optimization/performance reviews.
- Landing-page/funnel recommendations; weekly reports; 2 monthly strategy sessions.
- Managed monthly ad-spend ceiling: $20,000.
- Minimum initial engagement: 3 months.

### Custom Advertising & Acquisition — starting at $3,500
- Multi-platform, multi-country and multi-language campaigns.
- Complex acquisition funnels, audience/retargeting architecture and large campaign portfolios.
- Custom creative testing, tracking, reporting and dedicated management structure.
- Management fee, spend capacity and timeline determined by scope.

### Standalone offer: Advertising Account Setup & Campaign Launch — $499 one-time
- Audit one existing advertising account or set up one new account.
- One platform and one campaign; audience and campaign structure.
- Up to 2 static creatives and 2 copy variations.
- Basic conversion tracking where supported; launch checklist and handover.
- One revision; timeline: 7–10 business days.
- No ongoing management.

**Commercial terms:** Monthly management fees paid in advance with a 3-month initial commitment; custom projects by milestones. Client pays advertising platforms directly. Ad spend is separate and is not collected, held or marked up by WiZrd Labs. Client owns accounts, audiences, tracking assets and campaign data; WiZrd Labs receives authorized access. Customer provides brand assets, business information, offers, landing pages, account access and approvals. Excludes media spend, landing page development/redesign, professional photography, video production, UGC, influencer fees, extensive copywriting, community management, SEO, CRM subscriptions and third-party software. Static creative quantities do not include video/unlimited production. No guarantees of sales, leads, ROAS, account approval or platform availability.

## 18. Content Creation (`content-creation`)

### Content Essentials — $499/month
- One brand and up to 2 social platforms.
- 8 finished content assets monthly: 6 static graphic posts and 2 carousels up to 5 slides each.
- Up to 8 matching captions, maximum 100 words each.
- Monthly content calendar; basic topic/hashtag research; brand-consistent design.
- PNG/JPG files and copy document; one consolidated revision round per monthly batch.
- Initial delivery: 7–10 business days after brief and required assets are received.

### Business Content — $999/month
- One brand and up to 3 platforms.
- 12 finished assets monthly: 6 static posts, 4 carousels up to 6 slides, 2 promotional/infographic designs.
- Up to 12 captions, maximum 150 words each.
- Monthly calendar; one campaign/promotional theme; audience/topic research.
- Platform-specific adaptations; PNG/JPG and copy document; 2 consolidated revision rounds.

### Content Pro — $1,999/month
- One brand and up to 4 platforms.
- 20 finished assets monthly: 8 static posts, 8 carousels up to 7 slides, 4 promotional/educational/infographic designs.
- Up to 20 captions, maximum 200 words each.
- Detailed calendar; up to 2 campaign/promotional themes monthly.
- Audience/topic/competitor research; platform adaptations; content series and visual storytelling.
- Organized PNG/JPG and copy-document handover; 2 consolidated revision rounds.

### Custom Content Studio — starting at $4,000
- Multi-brand/multi-market production and multi-language coordination.
- Custom editorial/campaign concepts and bespoke graphic/written content libraries.
- Long-form articles, case studies and guides where scoped.
- Product launches and integrated campaign assets.
- Custom production calendar and approval workflow; volume, formats, languages and schedule scoped.

**Commercial terms:** Monthly fees paid in advance for each defined production cycle; custom projects by milestones. Customer supplies identity, product/service information, campaign objectives, approved factual claims, photography and licensed assets. Revisions are limited to agreed brief; feedback must be consolidated. Excludes video production, professional photography, influencer content, publishing/scheduling, social account/community management, paid ads/media spend, email campaigns, website development, extensive SEO, translation and third-party subscriptions. A carousel counts as one asset irrespective of slide count. Platform adaptations are not new unique assets. Template-library creation belongs to Social Media Branding, not this service.

## 19. Video Content (`video-content`)

### Video Essentials — $499/month
- One brand and up to 2 social platforms.
- 4 finished short-form videos monthly, maximum 45 seconds each.
- Customer supplies recorded footage; basic cuts/transitions/pacing.
- Burned-in subtitles in one language; approved-library licensed music.
- Basic colour/audio correction; logo/simple branded graphics.
- Vertical 9:16, 1080p MP4 exports; one revision round per video.
- Initial delivery: 7–10 business days after usable footage and brief are received.

### Video Growth — $999/month
- One brand and up to 3 platforms; 6 finished videos monthly, maximum 60 seconds each.
- Customer-supplied footage; monthly video plan; creative hooks and light scripting.
- Shot-selection/editing direction; advanced cuts/transitions/pacing.
- Animated captions/branded motion graphics; sound design and licensed music.
- Basic colour grading/audio enhancement; vertical 9:16 plus one alternative format.
- 2 revision rounds per video; delivery in agreed monthly batches.

### Video Pro — $1,999/month
- One brand and up to 4 platforms; 10 finished videos monthly, maximum 90 seconds each.
- Customer-supplied footage; monthly creative/video strategy.
- Custom concepts/scripts; storyboards/editing plans.
- Advanced motion graphics/animated branding; advanced subtitles/visual storytelling.
- Sound design, licensed music/audio finishing and professional colour grading.
- Vertical 9:16 plus up to 2 additional agreed formats.
- 2 consolidated revision rounds per video; organized monthly delivery.

### Custom Video Production Studio — starting at $3,500
- Custom strategy, concept development, professional scripts and storyboards.
- Product commercials/promotional films; corporate/brand-story films; testimonials/interviews.
- Production planning/shot lists; filming coordination and on-location production.
- Editing, sound design, colour grading, motion graphics/VFX where scoped.
- Campaign versions/platform adaptations; final masters and agreed exports.
- Custom production scope, milestones, revisions and timeline.

### Standalone offers
- **Single Short-Form Video Edit — $99:** customer supplies footage.
- **Promotional Video Edit — $249:** up to 90 seconds; customer supplies footage.
- **Professional Video Ad Creative — $399:** customer supplies footage.
- **On-Location Filming — custom quotation:** depends on confirmed crew, equipment, partners and geographic availability.

**Commercial terms:** Monthly packages paid in advance. Custom production normally 50% commencement / 30% approved production draft / 20% final delivery. Monthly packages include up to 15 minutes of supplied raw footage per final video; excess footage, multiple camera feeds or footage recovery are separately quoted. Customer supplies product information, factual claims, brand assets, usable footage, approved scripts where applicable, and permissions for people/locations/copyright. Revisions remain within approved concept/brief; reshoots, replacement footage, new concepts and extra versions cost extra. Excludes professional filming in monthly packages, actors, influencers, studio hire, travel, accommodation, permits, drone operations, professional voice-over, premium music licences, 3D animation, complex VFX, publishing, account management and ad spend. Final deliverables after full payment; raw footage, editable project files and third-party licensed source materials are not automatically included. Do not promise virality, views, engagement, leads or sales. Full-production capacity and partners must be verified before sale.

## 20. Email Marketing (`email-marketing`)

### Email Essentials — $399/month
- One brand and one email marketing platform; up to 2,500 opted-in subscribers.
- 2 email campaigns monthly, up to 500 words each.
- One responsive branded email template; up to 2 audience segments.
- Campaign copywriting/design/scheduling; test emails and pre-send QA.
- Monthly performance report; one revision round per campaign.
- Minimum initial engagement: 3 months.

### Email Growth — $799/month
- One brand and one platform; up to 5,000 opted-in subscribers.
- 4 campaigns monthly, up to 750 words each; custom responsive template.
- Up to 4 segments; copywriting/design/scheduling.
- Manage up to 2 existing automated flows, each up to 3 emails.
- One A/B testing experiment monthly; list hygiene/basic deliverability monitoring.
- Monthly campaign calendar, performance report and strategy review.
- 2 revision rounds per campaign; 3-month minimum.

### Email Pro — $1,499/month
- One brand and one platform; up to 15,000 opted-in subscribers.
- 8 campaigns monthly, up to 1,000 words each; advanced branded templates.
- Up to 8 segments; personalization where supported.
- Manage up to 4 existing automated flows, each up to 5 emails.
- Two A/B testing experiments monthly; lifecycle strategy.
- Subscriber engagement/list hygiene monitoring; deliverability review and optimization recommendations.
- Monthly dashboard/report and strategy session; 2 revision rounds per campaign; 3-month minimum.

### Custom Email Lifecycle System — starting at $3,500
- Large subscriber databases/high-volume programs; multi-brand, multi-market and multi-language email.
- Advanced segmentation/personalization; custom automation/customer journeys.
- E-commerce retention/lifecycle campaigns; CRM/e-commerce integrations.
- Advanced testing/optimization, analytics/reporting, migrations/infrastructure where scoped.
- Custom strategy and management scope.

### Standalone offers
- **Single Email Campaign — $249:** copy, design and send.
- **Email Platform & Welcome Setup — $699:** one customer-owned platform; sender-domain authentication assistance; one branded responsive template; one welcome sequence up to 3 emails; up to 2 segments; testing and handover. Timeline: 10–15 business days.
- **Email Marketing Audit & Strategy — $399.**
- **Custom Email Automation Build — starting at $999:** scoped journeys such as lead nurturing, customer onboarding, abandoned-cart recovery and win-back sequences.

**Commercial terms:** Monthly packages paid in advance with a 3-month initial commitment; standalone/custom milestones. Customer owns platform account. Subscription, contact-list and sending-volume fees are separate. Customer supplies brand assets, business/product details, offers, website links and legitimate permission-based subscriber records. A campaign is one distinct email deployment to one approved audience segment; resends, separate audience deployments and extra variants count separately unless agreed. Excludes SMS/WhatsApp, transactional email infrastructure, CRM subscriptions, website/e-commerce development, list acquisition, purchased contact databases, extensive translation, professional photography and advertising spend. No purchased, scraped or unsolicited lists. Require valid permission, appropriate SPF/DKIM/DMARC configuration, functional unsubscribe, prompt unsubscribe processing, bounce/complaint/engagement monitoring. Stop campaigns if legitimate list use cannot be demonstrated. No guarantee of inbox placement, open rates, click-through rates, revenue or conversions. Subscriber cap is not unlimited sending; actual platform/send-volume charges remain the customer's responsibility.

---

# Standalone offer count check

1. SEO Audit & Roadmap — $499.
2. Advertising Account Setup & Campaign Launch — $499.
3. Single Short-Form Video Edit — $99.
4. Promotional Video Edit — $249.
5. Professional Video Ad Creative — $399.
6. On-Location Filming — custom quotation.
7. Single Email Campaign — $249.
8. Email Platform & Welcome Setup — $699.
9. Email Marketing Audit & Strategy — $399.
10. Custom Email Automation Build — starting at $999.

**Total expected:** 20 services, 80 core packages, 10 standalone offers.
