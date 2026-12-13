export type ServiceCategoryId = "software" | "brand" | "growth";

export type BillingPeriod = "one-time" | "monthly" | "unspecified";
export type PricingMode = "fixed" | "starting" | "custom";

export type Price = { amount: number | null; currency: "USD"; pricingMode: PricingMode; billingPeriod: BillingPeriod };
export type ScopeTag = "included" | "fixed-limit" | "qualified" | "excluded";
export type ScopeStatement = { text: string; tags: readonly ScopeTag[] };

export type CommercialTermTag = "payment" | "customer-responsibility" | "exclusion" | "third-party-cost" | "qualification" | "general";
export type CommercialTerms = { sourceText: string; statements: readonly { text: string; tags: readonly CommercialTermTag[] }[] };

export type PackageOption = { kind: "package"; id: string; serviceId: string; name: string; price: Price; scope: readonly ScopeStatement[]; timeline: string | null; revisionAllowance: string | null; supportPeriod: string | null; legacyIds?: readonly string[] };
export type StandaloneOffer = { kind: "standalone"; id: string; serviceId: string; name: string; price: Price; scope: readonly ScopeStatement[]; timeline: string | null; revisionAllowance: string | null; supportPeriod: string | null };
export type SelectableOffer = PackageOption | StandaloneOffer;
export type ServiceOption = { id: string; name: string; categoryId: ServiceCategoryId; packages: readonly PackageOption[]; standaloneOffers: readonly StandaloneOffer[]; commercialTerms: CommercialTerms; legacyIds?: readonly string[] };
export type ServiceCategory = { id: ServiceCategoryId; shortName: string; name: string; description: string; services: readonly ServiceOption[] };

export const catalogueVersion = "1";

export const serviceCategories = [
  {
    "id": "software",
    "shortName": "Software",
    "name": "Software & Digital Systems",
    "description": "Web, apps, online stores, business systems and automation.",
    "services": [
      {
        "id": "website-development",
        "name": "Website Development",
        "categoryId": "software",
        "packages": [
          {
            "kind": "package",
            "id": "website-development-package-01",
            "serviceId": "website-development",
            "name": "Launch Website",
            "price": {
              "amount": 499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "One custom single-page website, up to 7 sections.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Brand styling and responsive layouts.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Contact form routed to one designated email; WhatsApp click-to-chat; social links.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Basic on-page SEO and basic analytics.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "SSL/deployment configuration where supported.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "handover instructions",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "7–10 business days",
            "revisionAllowance": "One revision round",
            "supportPeriod": "14-day bug support",
            "legacyIds": [
              "starter"
            ]
          },
          {
            "kind": "package",
            "id": "website-development-package-02",
            "serviceId": "website-development",
            "name": "Business Website",
            "price": {
              "amount": 999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 5 unique pages (Home, About, Services, Contact and one other).",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Custom UI; responsive layouts; contact/lead forms; WhatsApp/social links; Google Maps where relevant.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "Basic technical/on-page SEO, sitemap/robots, Analytics/Search Console.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Performance optimization and basic accessibility checks; deployment.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "10–15 business days",
            "revisionAllowance": "2 revision rounds",
            "supportPeriod": "30-day bug support",
            "legacyIds": [
              "standard"
            ]
          },
          {
            "kind": "package",
            "id": "website-development-package-03",
            "serviceId": "website-development",
            "name": "Professional Website",
            "price": {
              "amount": 1999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 10 pages; bespoke UI/UX.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One CMS content collection and up to 20 initial CMS entries; blog/news.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Advanced lead forms; one standard integration.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Technical SEO, structured data, analytics plus up to 3 conversion events.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Performance/accessibility testing; CMS training; deployment.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "15–25 business days",
            "revisionAllowance": "3 revision rounds",
            "supportPeriod": "30-day bug support",
            "legacyIds": [
              "professional"
            ]
          },
          {
            "kind": "package",
            "id": "website-development-package-04",
            "serviceId": "website-development",
            "name": "Custom Digital Experience",
            "price": {
              "amount": 3500,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Bespoke complex platforms and digital experiences; detailed discovery, scope and technical specification required.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Final features, integrations, timeline and price are quoted after discovery.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% deposit / 50% before production launch and handover. Customer supplies copy and assets. Domain, hosting, premium plugins/subscriptions, professional photography, full copywriting, complex integrations and extra pages are separately scoped. Revision rounds are consolidated and remain within approved scope. Bug support fixes defects against the approved specification, not new features or changes.",
          "statements": [
            {
              "text": "50% deposit / 50% before production launch and handover.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Customer supplies copy and assets.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "Domain, hosting, premium plugins/subscriptions, professional photography, full copywriting, complex integrations and extra pages are separately scoped.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Revision rounds are consolidated and remain within approved scope.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Bug support fixes defects against the approved specification, not new features or changes.",
              "tags": [
                "qualification"
              ]
            }
          ]
        }
      },
      {
        "id": "ecommerce-solutions",
        "name": "E-Commerce Solutions",
        "categoryId": "software",
        "packages": [
          {
            "kind": "package",
            "id": "ecommerce-solutions-package-01",
            "serviceId": "ecommerce-solutions",
            "name": "Store Launch",
            "price": {
              "amount": 1999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Configure an existing commerce platform and custom storefront.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Up to 25 products and 5 categories; standard product variants.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Cart/checkout; one compatible payment gateway, subject to country/account eligibility.",
                "tags": [
                  "included",
                  "fixed-limit",
                  "qualified"
                ]
              },
              {
                "text": "One shipping zone/basic shipping method or pickup.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Basic inventory/order management; order emails; customer/store policy pages.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Responsive design, SEO and analytics.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "training",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "3–5 weeks",
            "revisionAllowance": "2 revisions",
            "supportPeriod": "30-day bug support"
          },
          {
            "kind": "package",
            "id": "ecommerce-solutions-package-02",
            "serviceId": "ecommerce-solutions",
            "name": "Business Commerce",
            "price": {
              "amount": 3999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 100 products and 15 categories; advanced variants.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Search/filtering; customer accounts; coupons/promotions.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Up to 2 payment gateways and 3 shipping zones.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Enhanced inventory/order history; newsletter; one standard integration.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Abandoned cart where supported; enhanced analytics/conversion events.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "training",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "5–8 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "45-day support"
          },
          {
            "kind": "package",
            "id": "ecommerce-solutions-package-03",
            "serviceId": "ecommerce-solutions",
            "name": "Commerce Pro",
            "price": {
              "amount": 6999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 500 products and 25 categories; advanced catalogue and search.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 3 payment gateways and 5 shipping zones.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Inventory; multi-customer pricing where supported.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "Up to one standard shipping/fulfilment integration and one standard CRM/accounting/ERP integration.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Abandoned-cart functionality and notifications where supported; analytics.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "training",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "8–12 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "60-day support"
          },
          {
            "kind": "package",
            "id": "ecommerce-solutions-package-04",
            "serviceId": "ecommerce-solutions",
            "name": "Custom Commerce Platform",
            "price": {
              "amount": 10000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Marketplace, subscriptions, wholesale/B2B, multi-store, international or bespoke commerce platforms.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Scope, technical architecture, integrations, timeline and price determined after discovery.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20% at commencement, staging approval and before launch. Third-party licences, hosting, domain, gateway fees, carrier costs, photography, data migration and custom functions are excluded unless explicitly quoted. Payment gateway eligibility must be verified against merchant country, currency and provider.",
          "statements": [
            {
              "text": "50% / 30% / 20% at commencement, staging approval and before launch.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Third-party licences, hosting, domain, gateway fees, carrier costs, photography, data migration and custom functions are excluded unless explicitly quoted.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost",
                "qualification"
              ]
            },
            {
              "text": "Payment gateway eligibility must be verified against merchant country, currency and provider.",
              "tags": [
                "payment",
                "third-party-cost",
                "qualification"
              ]
            }
          ]
        },
        "legacyIds": [
          "e-commerce"
        ]
      },
      {
        "id": "mobile-app-development",
        "name": "Mobile App Development",
        "categoryId": "software",
        "packages": [
          {
            "kind": "package",
            "id": "mobile-app-development-package-01",
            "serviceId": "mobile-app-development",
            "name": "App Launch",
            "price": {
              "amount": 2999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "One platform: Android OR iOS.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 8 unique screens; one primary journey; one user role.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Basic authentication/profile if needed; basic backend integration; one core data workflow.",
                "tags": [
                  "included",
                  "fixed-limit",
                  "qualified"
                ]
              },
              {
                "text": "Analytics/crash monitoring; agreed-device testing; assistance with one store submission.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "source-code handover",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "6–10 weeks",
            "revisionAllowance": "2 UI revision rounds",
            "supportPeriod": "30-day bug support"
          },
          {
            "kind": "package",
            "id": "mobile-app-development-package-02",
            "serviceId": "mobile-app-development",
            "name": "Business App",
            "price": {
              "amount": 5999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Cross-platform Android and iOS using a shared codebase.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Up to 15 screens and 2 roles.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Backend/database configuration; up to 2 core workflows; push notifications; up to 2 standard integrations.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Basic admin interface; analytics/crash monitoring; compatibility testing.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "App-store submission assistance for both platforms; source/documentation handover",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "10–16 weeks",
            "revisionAllowance": "3 UI revision rounds",
            "supportPeriod": "45-day support"
          },
          {
            "kind": "package",
            "id": "mobile-app-development-package-03",
            "serviceId": "mobile-app-development",
            "name": "Mobile Pro",
            "price": {
              "amount": 9999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Android and iOS; up to 25 screens and 3 roles.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Advanced backend; 3 workflows and 3 integrations.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Realtime features where appropriate; advanced push notifications.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "Admin dashboard up to 8 views; one standard payment integration subject to eligibility.",
                "tags": [
                  "included",
                  "fixed-limit",
                  "qualified"
                ]
              },
              {
                "text": "Advanced testing; release/beta preparation; technical documentation",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "16–24 weeks",
            "revisionAllowance": "3 revision rounds",
            "supportPeriod": "60-day support"
          },
          {
            "kind": "package",
            "id": "mobile-app-development-package-04",
            "serviceId": "mobile-app-development",
            "name": "Custom Mobile Platform",
            "price": {
              "amount": 15000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Marketplace, fintech, delivery, offline-first, geolocation and other bespoke mobile platforms.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Discovery, risk review, architecture, scope and quotation required.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "40% / 30% / 20% / 10% at commencement, approved UI/UX prototype, feature-complete test build and QA/handover. Customer owns developer/backend accounts and data. Accounts, hosting, APIs, SMS, subscriptions and app-store fees are separate. Store approval is not guaranteed. Source handover follows final payment.",
          "statements": [
            {
              "text": "40% / 30% / 20% / 10% at commencement, approved UI/UX prototype, feature-complete test build and QA/handover.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Customer owns developer/backend accounts and data.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "Accounts, hosting, APIs, SMS, subscriptions and app-store fees are separate.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Store approval is not guaranteed.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Source handover follows final payment.",
              "tags": [
                "payment"
              ]
            }
          ]
        },
        "legacyIds": [
          "mobile-applications"
        ]
      },
      {
        "id": "booking-scheduling",
        "name": "Booking & Scheduling",
        "categoryId": "software",
        "packages": [
          {
            "kind": "package",
            "id": "booking-scheduling-package-01",
            "serviceId": "booking-scheduling",
            "name": "Booking Starter",
            "price": {
              "amount": 1999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Configure an existing platform for one location, up to 10 staff and 20 services.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Availability, appointment form, staff calendar and email confirmation.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Admin dashboard; manual reschedule/cancel; responsive interface.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "2–3 weeks",
            "revisionAllowance": "2 revisions",
            "supportPeriod": "30-day support"
          },
          {
            "kind": "package",
            "id": "booking-scheduling-package-02",
            "serviceId": "booking-scheduling",
            "name": "Business Booking",
            "price": {
              "amount": 3999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 3 locations, 25 staff and 50 services.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Staff availability, customer accounts, email reminders and booking rules.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "One compatible payment integration for deposits; Google Calendar where supported.",
                "tags": [
                  "included",
                  "fixed-limit",
                  "qualified"
                ]
              },
              {
                "text": "Booking/revenue reports",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "4–6 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "45-day support"
          },
          {
            "kind": "package",
            "id": "booking-scheduling-package-03",
            "serviceId": "booking-scheduling",
            "name": "Booking Pro",
            "price": {
              "amount": 6999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 10 locations, 100 staff and 100 services.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Resource allocation, recurring appointments, waitlists/workflows and roles.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Advanced reports; 3 integrations",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "8–12 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "60-day support"
          },
          {
            "kind": "package",
            "id": "booking-scheduling-package-04",
            "serviceId": "booking-scheduling",
            "name": "Custom Booking Platform",
            "price": {
              "amount": 12000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Booking marketplaces, franchise/multi-organization and complex scheduling systems.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Discovery and custom quotation required.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20%. Third-party SMS/WhatsApp charges, hosting and payment fees are separate.",
          "statements": [
            {
              "text": "50% / 30% / 20%.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Third-party SMS/WhatsApp charges, hosting and payment fees are separate.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            }
          ]
        }
      },
      {
        "id": "crm-systems",
        "name": "CRM Systems",
        "categoryId": "software",
        "packages": [
          {
            "kind": "package",
            "id": "crm-systems-package-01",
            "serviceId": "crm-systems",
            "name": "CRM Launch",
            "price": {
              "amount": 1499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Configure one existing CRM platform; up to 5 users.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One pipeline with up to 10 stages; up to 1,000 contacts imported from one clean CSV.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 15 custom fields; lead/customer records; tasks/follow-up.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One email integration; one lead form; 2 simple automations; one dashboard.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Training/documentation",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "2–3 weeks",
            "revisionAllowance": "2 revisions",
            "supportPeriod": "30-day support"
          },
          {
            "kind": "package",
            "id": "crm-systems-package-02",
            "serviceId": "crm-systems",
            "name": "Business CRM",
            "price": {
              "amount": 3499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 15 users, 3 pipelines and 5,000 contacts.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 30 fields and 3 roles; 5 automations; 3 integrations; 3 forms.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Activity tracking, segmentation, automated assignments and dashboard with up to 5 views.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "2 clean imports",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "3–5 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "45-day support"
          },
          {
            "kind": "package",
            "id": "crm-systems-package-03",
            "serviceId": "crm-systems",
            "name": "CRM Pro",
            "price": {
              "amount": 6999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 30 users, 5 pipelines and 10,000 contacts.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 50 fields and 5 roles; 10 automations; 5 integrations.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Lead qualification/routing; lifecycle tracking; forecasting/reporting up to 8 views.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "3 data imports; audit",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "6–10 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "60-day support"
          },
          {
            "kind": "package",
            "id": "crm-systems-package-04",
            "serviceId": "crm-systems",
            "name": "Custom CRM Platform",
            "price": {
              "amount": 15000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Bespoke CRM platform requiring custom architecture and scope.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20%. Platform/user licences, SMS/WhatsApp, premium integrations, API development, data cleanup, hosting and administration are separate. Customer owns records and preferably the CRM account. The first three packages configure/customize an existing CRM; they are not scratch-built CRM systems.",
          "statements": [
            {
              "text": "50% / 30% / 20%.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Platform/user licences, SMS/WhatsApp, premium integrations, API development, data cleanup, hosting and administration are separate.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Customer owns records and preferably the CRM account.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "The first three packages configure/customize an existing CRM",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "they are not scratch-built CRM systems.",
              "tags": [
                "qualification"
              ]
            }
          ]
        }
      },
      {
        "id": "client-portal-solutions",
        "name": "Client Portal Solutions",
        "categoryId": "software",
        "packages": [
          {
            "kind": "package",
            "id": "client-portal-solutions-package-01",
            "serviceId": "client-portal-solutions",
            "name": "Client Portal Launch",
            "price": {
              "amount": 4999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "One existing portal platform; branded setup; admin/client roles and authentication.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Dashboard/profile; document upload/download; project/service status; 4 modules.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 100 client invitations; email notifications; one admin dashboard.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One clean CSV import; training/documentation",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "3–5 weeks",
            "revisionAllowance": "2 revisions",
            "supportPeriod": "30-day support"
          },
          {
            "kind": "package",
            "id": "client-portal-solutions-package-02",
            "serviceId": "client-portal-solutions",
            "name": "Business Client Portal",
            "price": {
              "amount": 9999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Custom-developed branded portal; 3 roles and 6 modules.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "3 workflows; support tickets; project/order tracking; documents and notification preferences.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Email workflows; one integration; admin dashboard up to 5 views.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "2 migrations",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "6–10 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "45-day support"
          },
          {
            "kind": "package",
            "id": "client-portal-solutions-package-03",
            "serviceId": "client-portal-solutions",
            "name": "Client Portal Pro",
            "price": {
              "amount": 19999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Bespoke architecture; 5 roles and 10 modules; 5 workflows.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Approval processes, document versioning, audit trail, search and reporting.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Department management; 3 integrations; admin dashboard up to 8 views.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Advanced access control; security/performance testing",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "10–16 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "60-day support"
          },
          {
            "kind": "package",
            "id": "client-portal-solutions-package-04",
            "serviceId": "client-portal-solutions",
            "name": "Custom Client Platform",
            "price": {
              "amount": 35000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Multi-tenant platforms, SSO, complex permissions, document/billing/ERP/CRM API integrations.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Discovery and custom quotation required.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20%. Hosting, storage, subscriptions, SMS, signatures and integrations are separate. Server-side authentication and data isolation are mandatory requirements.",
          "statements": [
            {
              "text": "50% / 30% / 20%.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Hosting, storage, subscriptions, SMS, signatures and integrations are separate.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Server-side authentication and data isolation are mandatory requirements.",
              "tags": [
                "qualification"
              ]
            }
          ]
        }
      },
      {
        "id": "invoicing-solutions",
        "name": "Invoicing Solutions",
        "categoryId": "software",
        "packages": [
          {
            "kind": "package",
            "id": "invoicing-solutions-package-01",
            "serviceId": "invoicing-solutions",
            "name": "Invoice Launch",
            "price": {
              "amount": 1499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Configure one existing invoicing platform; one entity and up to 3 users.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 500 customer records and products/services.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Templates, quotes/invoices/receipts, numbering, manual payment recording and tracking.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Customer balances, receivables dashboard, PDF/email.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "One customer-approved tax configuration; training/documentation",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "2–3 weeks",
            "revisionAllowance": "2 revisions",
            "supportPeriod": "30-day support"
          },
          {
            "kind": "package",
            "id": "invoicing-solutions-package-02",
            "serviceId": "invoicing-solutions",
            "name": "Business Invoicing",
            "price": {
              "amount": 3499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 10 users, 3 branches under one entity and 5,000 customers/products.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Credit notes, partial payments, recurring invoices, overdue emails and statements.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Expense tracking, basic reconciliation, 3 roles and 3 approval workflows.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One payment collection integration and one accounting/CRM integration; reports.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "3–6 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "45-day support"
          },
          {
            "kind": "package",
            "id": "invoicing-solutions-package-03",
            "serviceId": "invoicing-solutions",
            "name": "Invoice Pro",
            "price": {
              "amount": 6999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 30 users, 5 branches and 15,000 customers/products.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "5 roles, advanced approval, recurring billing, reminders and receivables reports.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Dashboard up to 8 views; 5 integrations; one payment provider.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Accounting integration/export, audit logs and data migration.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "6–10 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "60-day support"
          },
          {
            "kind": "package",
            "id": "invoicing-solutions-package-04",
            "serviceId": "invoicing-solutions",
            "name": "Custom Billing & Finance Platform",
            "price": {
              "amount": 15000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Bespoke multi-company or subscription billing/finance platform.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Discovery and custom quotation required.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20%. Country-specific tax certification/compliance is not guaranteed without verification. Accounting services, payroll, tax filing and statutory reports are excluded. Third-party fees are separate.",
          "statements": [
            {
              "text": "50% / 30% / 20%.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Country-specific tax certification/compliance is not guaranteed without verification.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Accounting services, payroll, tax filing and statutory reports are excluded.",
              "tags": [
                "exclusion"
              ]
            },
            {
              "text": "Third-party fees are separate.",
              "tags": [
                "exclusion",
                "third-party-cost",
                "payment"
              ]
            }
          ]
        },
        "legacyIds": [
          "invoicing-tools"
        ]
      },
      {
        "id": "stock-inventory-management",
        "name": "Stock & Inventory Management",
        "categoryId": "software",
        "packages": [
          {
            "kind": "package",
            "id": "stock-inventory-management-package-01",
            "serviceId": "stock-inventory-management",
            "name": "Stock Launch",
            "price": {
              "amount": 2499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "One entity/location and up to 5 users; up to 1,000 SKUs.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Product categories/variants, suppliers, receive/issue, adjustments and low-stock alerts.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Stock counts, basic purchase orders and one clean import.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Basic valuation/movement reports; one dashboard; training/documentation.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "2–4 weeks",
            "revisionAllowance": "2 revisions",
            "supportPeriod": "30-day support"
          },
          {
            "kind": "package",
            "id": "stock-inventory-management-package-02",
            "serviceId": "stock-inventory-management",
            "name": "Business Inventory",
            "price": {
              "amount": 5999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 3 locations, 15 users, 5,000 SKUs and 3 roles.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Purchase/goods receipt, transfers, returns and barcode scanning with compatible hardware.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Reorder rules and stock movement; 2 clean imports.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One standard POS/e-commerce integration; reports up to 5 views.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "4–8 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "45-day support"
          },
          {
            "kind": "package",
            "id": "stock-inventory-management-package-03",
            "serviceId": "stock-inventory-management",
            "name": "Inventory Pro",
            "price": {
              "amount": 12999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 10 locations, 30 users, 15,000 SKUs and 5 roles.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Batch/serial/expiry tracking where platform supports it; advanced transfers.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Up to 100 bin locations; barcode workflows, replenishment and cycle counts.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Valuation/movement, supplier performance and 3 integrations.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Dashboard up to 8 views; 3 migrations; audit",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "8–14 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "60-day support"
          },
          {
            "kind": "package",
            "id": "stock-inventory-management-package-04",
            "serviceId": "stock-inventory-management",
            "name": "Custom Inventory & Operations Platform",
            "price": {
              "amount": 25000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "WMS, offline-first, RFID, manufacturing, ERP or multi-company operations.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Discovery and custom quotation required.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20%. Hardware, licences, network, migration cleanup, integrations and cloud costs are separate. Customer is responsible for accurate opening stock. Offline operation must be specifically designed and tested; never imply it is included by default.",
          "statements": [
            {
              "text": "50% / 30% / 20%.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Hardware, licences, network, migration cleanup, integrations and cloud costs are separate.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Customer is responsible for accurate opening stock.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "Offline operation must be specifically designed and tested",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "never imply it is included by default.",
              "tags": [
                "qualification"
              ]
            }
          ]
        },
        "legacyIds": [
          "stock-inventory-tracker"
        ]
      },
      {
        "id": "pos-systems",
        "name": "POS Systems",
        "categoryId": "software",
        "packages": [
          {
            "kind": "package",
            "id": "pos-systems-package-01",
            "serviceId": "pos-systems",
            "name": "POS Launch",
            "price": {
              "amount": 2499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Configure one existing POS; one entity/location and one checkout station.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 3 users and 1,000 SKUs; categories/pricing.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Compatible barcode scanner configuration; sales/receipts; cash/card/manual payment recording.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Discounts/returns; cash opening/closing; basic reports and stock visibility.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "One printer configuration; one clean import",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "2–4 weeks",
            "revisionAllowance": "2 revisions",
            "supportPeriod": "30-day support"
          },
          {
            "kind": "package",
            "id": "pos-systems-package-02",
            "serviceId": "pos-systems",
            "name": "Business POS",
            "price": {
              "amount": 5999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 2 locations, 5 checkout stations, 15 users, 5,000 SKUs and 3 roles.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Synchronized sales/stock; customers/suppliers; purchase orders; returns/exchanges; discounts.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Shifts, cash reconciliation, expenses and sales reports.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "One inventory/e-commerce/accounting integration; 2 hardware setups; 2 clean imports.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "4–7 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "45-day support"
          },
          {
            "kind": "package",
            "id": "pos-systems-package-03",
            "serviceId": "pos-systems",
            "name": "POS Pro",
            "price": {
              "amount": 12999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 5 locations, 15 stations, 50 users, 20,000 SKUs and 5 roles.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Centralized products/pricing, transfers, approvals and cash management.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Loyalty and analytics; 3 integrations; audit logs.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Offline only if supported and tested; 3 migrations",
                "tags": [
                  "included",
                  "fixed-limit",
                  "qualified"
                ]
              }
            ],
            "timeline": "8–12 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "60-day support"
          },
          {
            "kind": "package",
            "id": "pos-systems-package-04",
            "serviceId": "pos-systems",
            "name": "Custom POS & Retail Operations Platform",
            "price": {
              "amount": 25000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Retail/franchise, restaurant/kitchen, pharmacy, offline, hardware/payment/ERP or other bespoke operations.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Discovery and custom quotation required.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20%. Hardware, licences, terminals, provider fees, hosting/network and advanced fiscal integrations are separate. Do not claim fiscal compliance without verification.",
          "statements": [
            {
              "text": "50% / 30% / 20%.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Hardware, licences, terminals, provider fees, hosting/network and advanced fiscal integrations are separate.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Do not claim fiscal compliance without verification.",
              "tags": [
                "qualification"
              ]
            }
          ]
        }
      },
      {
        "id": "automation-ai",
        "name": "Automation & AI",
        "categoryId": "software",
        "packages": [
          {
            "kind": "package",
            "id": "automation-ai-package-01",
            "serviceId": "automation-ai",
            "name": "Automation Starter",
            "price": {
              "amount": 1499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Process assessment; up to 3 workflows and 3 apps.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Each workflow: one trigger, up to 8 actions and 2 branches.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One lead form, emails, basic synchronization/deduplication, logs/errors and dashboard.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Training/documentation",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "No generative AI chatbot in this package.",
                "tags": [
                  "excluded"
                ]
              }
            ],
            "timeline": "2–3 weeks",
            "revisionAllowance": "2 revisions",
            "supportPeriod": "30-day support"
          },
          {
            "kind": "package",
            "id": "automation-ai-package-02",
            "serviceId": "automation-ai",
            "name": "Business Automation",
            "price": {
              "amount": 3999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 7 workflows and 5 apps.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Each workflow: up to 12 actions and 4 branches.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One AI website chatbot; knowledge base up to 20 customer-supplied documents/pages.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "3 lead forms; AI lead qualification/routing; 2 email sequences of up to 5 steps.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Human handoff; one CRM integration; one approval workflow; dashboard up to 3 views.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "4–6 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "45-day support"
          },
          {
            "kind": "package",
            "id": "automation-ai-package-03",
            "serviceId": "automation-ai",
            "name": "AI Automation Pro",
            "price": {
              "amount": 7999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 15 workflows and 8 apps.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Each workflow: up to 20 actions and 6 branches.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One AI assistant on 2 channels; knowledge base up to 50 documents/pages.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "AI lead qualification/intent, summaries, routing and support workflows.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "3 sequences of up to 10 steps; up to 3 integrations.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Human approvals/escalation; dashboard up to 5 views; logs, retries and alerts.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "6–10 weeks",
            "revisionAllowance": "3 revisions",
            "supportPeriod": "60-day support"
          },
          {
            "kind": "package",
            "id": "automation-ai-package-04",
            "serviceId": "automation-ai",
            "name": "Custom AI & Automation Platform",
            "price": {
              "amount": 15000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Custom agents, multi-agent systems, RAG, complex integrations, document processing, orchestration and enterprise access.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Discovery and custom quotation required.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20%. Platform/API/LLM costs, WhatsApp/SMS/email usage, CRM, hosting and ongoing maintenance are separate. Never promise unlimited workflows or messages. Define failure handling and human handoff.",
          "statements": [
            {
              "text": "50% / 30% / 20%.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Platform/API/LLM costs, WhatsApp/SMS/email usage, CRM, hosting and ongoing maintenance are separate.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Never promise unlimited workflows or messages.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Define failure handling and human handoff.",
              "tags": [
                "qualification"
              ]
            }
          ]
        }
      }
    ]
  },
  {
    "id": "brand",
    "shortName": "Brand & Design",
    "name": "Branding & Design",
    "description": "Visual identities, print, packaging and social media design.",
    "services": [
      {
        "id": "logo-design",
        "name": "Logo Design",
        "categoryId": "brand",
        "packages": [
          {
            "kind": "package",
            "id": "logo-design-package-01",
            "serviceId": "logo-design",
            "name": "Logo Starter",
            "price": {
              "amount": 199,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "One primary logo concept selected from up to 2 initial directions.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "colour and monochrome versions.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "PNG/JPEG exports, transparent background and usage guidance.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "2 revisions",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "logo-design-package-02",
            "serviceId": "logo-design",
            "name": "Professional Logo",
            "price": {
              "amount": 399,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 3 initial directions; one primary logo and 2 variations.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Brand mark/icon; colour/monochrome versions",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "PNG/JPEG/SVG/PDF; transparent assets and usage guide.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "3 revisions",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "logo-design-package-03",
            "serviceId": "logo-design",
            "name": "Signature Logo Suite",
            "price": {
              "amount": 799,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 4 directions; primary/secondary logo and brand mark/icon.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Horizontal/stacked versions; colour/monochrome/reverse treatments.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "editable vector source; exports for light/dark backgrounds; usage guide.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "3 revisions",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "logo-design-package-04",
            "serviceId": "logo-design",
            "name": "Custom Logo & Visual Mark",
            "price": {
              "amount": 1500,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Bespoke research and direction; advanced concepts; custom geometric/illustrated marks and expanded documentation.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Discovery and custom quotation required.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% at start / 50% before source handover. Trademark availability/registration is not guaranteed. Third-party font/stock licensing must be disclosed.",
          "statements": [
            {
              "text": "50% at start / 50% before source handover.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Trademark availability/registration is not guaranteed.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Third-party font/stock licensing must be disclosed.",
              "tags": [
                "third-party-cost"
              ]
            }
          ]
        }
      },
      {
        "id": "brand-identity",
        "name": "Brand Identity",
        "categoryId": "brand",
        "packages": [
          {
            "kind": "package",
            "id": "brand-identity-package-01",
            "serviceId": "brand-identity",
            "name": "Brand Essentials",
            "price": {
              "amount": 999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Discovery and one creative session; up to 2 directions.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One selected logo suite: primary/secondary logo and brand mark/icon.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Primary/secondary colour palette, typography and basic graphics.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Mini brand guidelines up to 10 pages.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Business card, email signature and 2 social templates.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "PNG/SVG/PDF exports",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "2 revisions",
            "supportPeriod": "30-day clarification support"
          },
          {
            "kind": "package",
            "id": "brand-identity-package-02",
            "serviceId": "brand-identity",
            "name": "Complete Brand Identity",
            "price": {
              "amount": 2499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Positioning workshop; audience definition; review of up to 5 competitors.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "3 creative directions; refined logo family; complete colour/typography/graphics system.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Photo direction; voice and communication principles.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Brand guidelines up to 25 pages; stationery; 6 social templates; 5-slide deck.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Print/digital exports; handover",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "3 revisions",
            "supportPeriod": "45-day clarification support"
          },
          {
            "kind": "package",
            "id": "brand-identity-package-03",
            "serviceId": "brand-identity",
            "name": "Brand System & Rollout",
            "price": {
              "amount": 4999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Extended discovery and review; architecture for one master brand.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Logo, visual, illustration and iconography system.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Comprehensive guidelines up to 50 pages.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "12 social templates; 8 stationery/marketing assets; 10-slide deck.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Simple logo animation; brand rollout training",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "3 revisions",
            "supportPeriod": "60-day clarification support"
          },
          {
            "kind": "package",
            "id": "brand-identity-package-04",
            "serviceId": "brand-identity",
            "name": "Custom Brand Transformation",
            "price": {
              "amount": 10000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Multi-brand strategy, research/positioning/naming, governance and rollout.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Discovery and custom quotation required.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20% at start, creative direction and final delivery. Trademark/legal work, licensed fonts/stock, photography, print production, website, campaigns, translation and copywriting are separate. Existing logos may be used after suitability assessment.",
          "statements": [
            {
              "text": "50% / 30% / 20% at start, creative direction and final delivery.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Trademark/legal work, licensed fonts/stock, photography, print production, website, campaigns, translation and copywriting are separate.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Existing logos may be used after suitability assessment.",
              "tags": [
                "qualification"
              ]
            }
          ]
        }
      },
      {
        "id": "marketing-materials",
        "name": "Marketing Materials",
        "categoryId": "brand",
        "packages": [
          {
            "kind": "package",
            "id": "marketing-materials-package-01",
            "serviceId": "marketing-materials",
            "name": "Marketing Essentials",
            "price": {
              "amount": 299,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Two-sided business card.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One flyer OR one poster.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Brand application; print-ready PDF and digital PNG/JPEG.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "One print size for each item",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "5–7 business days",
            "revisionAllowance": "2 revisions",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "marketing-materials-package-02",
            "serviceId": "marketing-materials",
            "name": "Business Collateral Kit",
            "price": {
              "amount": 799,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Business card; 2 flyer/poster designs; four-panel brochure; letterhead.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Cohesive design; print and digital files",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Editable files where licensed.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "10–15 business days",
            "revisionAllowance": "3 revisions",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "marketing-materials-package-03",
            "serviceId": "marketing-materials",
            "name": "Campaign & Presentation Suite",
            "price": {
              "amount": 1499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "One creative direction; poster; 2 flyers; six-panel brochure.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Presentation deck up to 12 slides; 3 digital adaptations.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Exports and editable files where licensed",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "15–20 business days",
            "revisionAllowance": "3 revisions",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "marketing-materials-package-04",
            "serviceId": "marketing-materials",
            "name": "Custom Marketing Collateral System",
            "price": {
              "amount": 3500,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Catalogues, brochures, annual reports, corporate decks, event/exhibition material, campaigns and multilingual design.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Custom scope and quotation required.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20%. Printing/production/logistics, copywriting, photography, stock licences, translation and additional sizes/pages are separately scoped. Customer/printer supplies specifications for bleed, colour and trim.",
          "statements": [
            {
              "text": "50% / 30% / 20%.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Printing/production/logistics, copywriting, photography, stock licences, translation and additional sizes/pages are separately scoped.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Customer/printer supplies specifications for bleed, colour and trim.",
              "tags": [
                "customer-responsibility"
              ]
            }
          ]
        },
        "legacyIds": [
          "business-cards-print"
        ]
      },
      {
        "id": "packaging-product-design",
        "name": "Packaging & Product Design",
        "categoryId": "brand",
        "packages": [
          {
            "kind": "package",
            "id": "packaging-product-design-package-01",
            "serviceId": "packaging-product-design",
            "name": "Label Essentials",
            "price": {
              "amount": 499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "One SKU and one label; up to 2 creative directions with one selected.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Front/back label if applicable; one product mockup.",
                "tags": [
                  "included",
                  "fixed-limit",
                  "qualified"
                ]
              },
              {
                "text": "Print-ready PDF based on printer specifications; digital PNG/JPEG.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "5–7 business days",
            "revisionAllowance": "2 revisions",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "packaging-product-design-package-02",
            "serviceId": "packaging-product-design",
            "name": "Product Packaging",
            "price": {
              "amount": 1499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "One SKU and one primary packaging format; up to 3 creative directions.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Custom artwork; one manufacturer-supplied dieline adaptation.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "3D mockups; material/finish recommendations.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Print-ready PDF and digital presentation exports.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "editable source files where licensed.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "10–15 business days",
            "revisionAllowance": "3 revisions",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "packaging-product-design-package-03",
            "serviceId": "packaging-product-design",
            "name": "Packaging Range System",
            "price": {
              "amount": 3999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 5 SKUs and 2 packaging formats.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One coordinated design direction and master artwork; product variants.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "3D mockups for all SKUs; one shipping insert design.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Material/finish guidance; manufacturer-supplied dieline adaptation.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Print-ready files for all products and digital assets.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "3–5 weeks",
            "revisionAllowance": "3 consolidated revision rounds",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "packaging-product-design-package-04",
            "serviceId": "packaging-product-design",
            "name": "Custom Packaging & Product Experience",
            "price": {
              "amount": 7500,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Up to 10 initial SKUs and 3 formats.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Product-range packaging architecture, custom packaging, inserts/unboxing and mockups.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Retail display concepts and launch assets; material/finish direction.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Manufacturer/printer coordination and production artwork.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Structural engineering, physical prototypes and specialized manufacturing design are separately scoped.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% / 30% / 20% at commencement, approved concept and final production artwork/handover. Excludes physical printing/manufacturing, packaging materials, samples, moulds/tooling, structural engineering, product photography, formulation, barcode purchase, regulatory label approval/certification, translation and copywriting. Customer supplies accurate approved mandatory product information; printer/manufacturer supplies correct dielines/specifications. Do not promise manufacturing or regulatory compliance.",
          "statements": [
            {
              "text": "50% / 30% / 20% at commencement, approved concept and final production artwork/handover.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Excludes physical printing/manufacturing, packaging materials, samples, moulds/tooling, structural engineering, product photography, formulation, barcode purchase, regulatory label approval/certification, translation and copywriting.",
              "tags": [
                "exclusion"
              ]
            },
            {
              "text": "Customer supplies accurate approved mandatory product information",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "printer/manufacturer supplies correct dielines/specifications.",
              "tags": [
                "third-party-cost"
              ]
            },
            {
              "text": "Do not promise manufacturing or regulatory compliance.",
              "tags": [
                "qualification"
              ]
            }
          ]
        },
        "legacyIds": [
          "packaging-design"
        ]
      },
      {
        "id": "social-media-branding",
        "name": "Social Media Branding",
        "categoryId": "brand",
        "packages": [
          {
            "kind": "package",
            "id": "social-media-branding-package-01",
            "serviceId": "social-media-branding",
            "name": "Social Profile Essentials",
            "price": {
              "amount": 399,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 2 platforms.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Profile image/avatar; cover/header where supported.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "6 reusable templates: 4 feed posts and 2 stories.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Platform-specific sizing; one-page social visual style sheet.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "PNG/JPG exports",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "5–7 business days",
            "revisionAllowance": "2 revision rounds",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "social-media-branding-package-02",
            "serviceId": "social-media-branding",
            "name": "Social Media Brand Kit",
            "price": {
              "amount": 799,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 3 platforms; profile images and cover graphics.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "12 templates: 5 feed posts, 3 stories, 2 carousels and 2 promotional designs.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "6 highlight cover icons; platform-specific adaptations.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Social visual guidelines; editable Canva templates and PNG/JPG exports.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "7–10 business days",
            "revisionAllowance": "3 revision rounds",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "social-media-branding-package-03",
            "serviceId": "social-media-branding",
            "name": "Social Identity System",
            "price": {
              "amount": 1499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Up to 5 platforms; profile images and cover graphics.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "20 templates: 8 feed posts, 5 stories, 4 carousels and 3 promotional/announcement designs.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "12 highlight cover icons; up to 3 pinned-post cover designs.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Platform adaptations/export sizes; detailed visual guidelines.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Editable Canva templates and final exports",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "10–15 business days",
            "revisionAllowance": "3 revision rounds",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "social-media-branding-package-04",
            "serviceId": "social-media-branding",
            "name": "Custom Social Brand System",
            "price": {
              "amount": 3500,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Bespoke social brand architecture and visual direction.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Multi-platform/channel design system; custom template library scoped to project.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Brand-specific campaign/announcement layouts; multi-location/multi-brand adaptations.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Comprehensive social design guidelines; team handover and usage documentation.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Custom revision schedule and delivery plan.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "50% commencement / 50% before final editable-file handover. Customer supplies approved logo, brand assets, business information, product imagery and required copy. Brand Identity is separately scoped if no usable identity exists. Excludes monthly content creation, captions/copywriting, publishing, account/community management, paid ads/ad spend, analytics reporting, influencer campaigns and video production. Templates do not guarantee growth/engagement. Account creation/management is not included. Canva editability depends on customer account and third-party asset licences. Brand Identity's limited social templates are not to be double-charged; this service is the expanded social-specific reusable design system.",
          "statements": [
            {
              "text": "50% commencement / 50% before final editable-file handover.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Customer supplies approved logo, brand assets, business information, product imagery and required copy.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "Brand Identity is separately scoped if no usable identity exists.",
              "tags": [
                "exclusion"
              ]
            },
            {
              "text": "Excludes monthly content creation, captions/copywriting, publishing, account/community management, paid ads/ad spend, analytics reporting, influencer campaigns and video production.",
              "tags": [
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Templates do not guarantee growth/engagement.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Account creation/management is not included.",
              "tags": [
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Canva editability depends on customer account and third-party asset licences.",
              "tags": [
                "customer-responsibility",
                "third-party-cost"
              ]
            },
            {
              "text": "Brand Identity's limited social templates are not to be double-charged",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "this service is the expanded social-specific reusable design system.",
              "tags": [
                "qualification"
              ]
            }
          ]
        }
      }
    ]
  },
  {
    "id": "growth",
    "shortName": "Marketing",
    "name": "Marketing, Content & Growth",
    "description": "SEO, advertising, content, video and email marketing.",
    "services": [
      {
        "id": "seo",
        "name": "SEO",
        "categoryId": "growth",
        "packages": [
          {
            "kind": "package",
            "id": "seo-package-01",
            "serviceId": "seo",
            "name": "SEO Foundation",
            "price": {
              "amount": 999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "One website; up to 10 priority pages.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Initial technical SEO audit; keyword research/mapping for up to 20 keyword groups.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Page titles, meta descriptions, headings and on-page optimization.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Internal linking recommendations and implementation.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Sitemap, robots.txt, canonical and indexing checks.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Basic structured data where supported.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "Google Search Console and Google Analytics 4 setup where access permits.",
                "tags": [
                  "included",
                  "fixed-limit",
                  "qualified"
                ]
              },
              {
                "text": "Baseline performance report and prioritized recommendations.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "2–3 weeks",
            "revisionAllowance": "2 revision rounds",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "seo-package-02",
            "serviceId": "seo",
            "name": "SEO Growth",
            "price": {
              "amount": 999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One website and one target market; up to 25 priority pages.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Track up to 20 target keywords; optimize up to 3 existing pages monthly.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Monthly technical SEO review; up to 4 hours of standard technical fixes/month.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One SEO content brief/month; internal-linking improvements.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One Google Business Profile optimization/maintenance scope for eligible local businesses.",
                "tags": [
                  "included",
                  "fixed-limit",
                  "qualified"
                ]
              },
              {
                "text": "Monthly performance report and one strategy review.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Minimum initial engagement: 3 months.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "seo-package-03",
            "serviceId": "seo",
            "name": "SEO Pro",
            "price": {
              "amount": 1999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One website, one target market and one primary language; up to 100 priority pages.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Track up to 50 target keywords; optimize up to 6 existing pages monthly.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Monthly technical SEO review; up to 8 hours of standard technical fixes/month.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Two SEO content briefs/month; advanced internal-linking and content-gap analysis.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Quarterly competitor SEO analysis; ethical link opportunity research and outreach planning.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "One Google Business Profile optimization/maintenance scope where relevant.",
                "tags": [
                  "included",
                  "fixed-limit",
                  "qualified"
                ]
              },
              {
                "text": "Monthly report and strategy review.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Minimum initial engagement: 3 months.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "seo-package-04",
            "serviceId": "seo",
            "name": "Custom SEO & Search Visibility",
            "price": {
              "amount": 4000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Multi-market/multi-language SEO, large e-commerce/product catalogues, multi-location SEO, complex technical SEO and migration planning.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Advanced content/search strategy and custom reporting.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Scope and milestones determined after discovery.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [
          {
            "kind": "standalone",
            "id": "seo-standalone-01",
            "serviceId": "seo",
            "name": "SEO Audit & Roadmap",
            "price": {
              "amount": 499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Technical audit of up to 25 indexable URLs.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Keyword research for up to 20 keyword groups.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Review of up to 10 priority pages; comparison against up to 3 competitors.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Prioritized 90-day action plan.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Standalone; not mandatory when purchasing SEO Foundation.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "7–10 business days",
            "revisionAllowance": null,
            "supportPeriod": null
          }
        ],
        "commercialTerms": {
          "sourceText": "Foundation: 50% upfront / 50% before handover. Monthly plans billed in advance, 3-month initial commitment, then monthly billing. Customer supplies website/domain access, approved business information, Google account access where needed, analytics data and approvals. Excludes website development/redesign, extensive copywriting/article production, paid ads/ad spend, paid backlinks, purchased reviews, hosting, premium subscriptions, translation and major development. No private blog networks, spam backlinks, fake reviews or manipulative tactics. No guaranteed rankings or traffic; SEO results can take months.",
          "statements": [
            {
              "text": "Foundation: 50% upfront / 50% before handover.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Monthly plans billed in advance, 3-month initial commitment, then monthly billing.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Customer supplies website/domain access, approved business information, Google account access where needed, analytics data and approvals.",
              "tags": [
                "customer-responsibility",
                "qualification"
              ]
            },
            {
              "text": "Excludes website development/redesign, extensive copywriting/article production, paid ads/ad spend, paid backlinks, purchased reviews, hosting, premium subscriptions, translation and major development.",
              "tags": [
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "No private blog networks, spam backlinks, fake reviews or manipulative tactics.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "No guaranteed rankings or traffic",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "SEO results can take months.",
              "tags": [
                "qualification"
              ]
            }
          ]
        },
        "legacyIds": [
          "seo-services"
        ]
      },
      {
        "id": "paid-advertising",
        "name": "Paid Advertising",
        "categoryId": "growth",
        "packages": [
          {
            "kind": "package",
            "id": "paid-advertising-package-01",
            "serviceId": "paid-advertising",
            "name": "Ads Launch",
            "price": {
              "amount": 399,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One platform: Meta Ads, Google Ads or TikTok Ads; one account.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 2 active campaigns and one target market.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Campaign strategy, audience and targeting configuration.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Up to 3 new static ad creative designs and 3 copy variations monthly.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Conversion tracking where supported; weekly monitoring/optimization.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "Monthly report and one review session.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Managed monthly ad-spend ceiling: $2,000.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Minimum initial engagement: 3 months.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "paid-advertising-package-02",
            "serviceId": "paid-advertising",
            "name": "Ads Growth",
            "price": {
              "amount": 799,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "Up to 2 platforms, one account per platform; up to 5 active campaigns total.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 2 target markets; campaign funnel planning and audience segmentation.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 6 static ad creative designs and 6 copy variations monthly.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Retargeting where supported; conversion tracking and event monitoring.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "Weekly optimization and A/B testing; landing-page performance review/recommendations.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Biweekly reports and one monthly strategy session.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Managed monthly ad-spend ceiling: $7,500.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Minimum initial engagement: 3 months.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "paid-advertising-package-03",
            "serviceId": "paid-advertising",
            "name": "Performance Ads",
            "price": {
              "amount": 1499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "Up to 3 platforms, one account per platform; up to 10 active campaigns total.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 3 target markets; advanced campaign/funnel strategy.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 10 static ad creative designs and 10 copy variations monthly.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Retargeting/custom audiences where supported; advanced conversion tracking/attribution where available.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "Structured creative/audience testing; weekly optimization/performance reviews.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Landing-page/funnel recommendations; weekly reports; 2 monthly strategy sessions.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Managed monthly ad-spend ceiling: $20,000.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Minimum initial engagement: 3 months.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "paid-advertising-package-04",
            "serviceId": "paid-advertising",
            "name": "Custom Advertising & Acquisition",
            "price": {
              "amount": 3500,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Multi-platform, multi-country and multi-language campaigns.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Complex acquisition funnels, audience/retargeting architecture and large campaign portfolios.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Custom creative testing, tracking, reporting and dedicated management structure.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Management fee, spend capacity and timeline determined by scope.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [
          {
            "kind": "standalone",
            "id": "paid-advertising-standalone-01",
            "serviceId": "paid-advertising",
            "name": "Advertising Account Setup & Campaign Launch",
            "price": {
              "amount": 499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "one-time"
            },
            "scope": [
              {
                "text": "Audit one existing advertising account or set up one new account.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One platform and one campaign; audience and campaign structure.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 2 static creatives and 2 copy variations.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Basic conversion tracking where supported; launch checklist and handover.",
                "tags": [
                  "included",
                  "qualified"
                ]
              },
              {
                "text": "No ongoing management.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "7–10 business days",
            "revisionAllowance": "One revision",
            "supportPeriod": null
          }
        ],
        "commercialTerms": {
          "sourceText": "Monthly management fees paid in advance with a 3-month initial commitment; custom projects by milestones. Client pays advertising platforms directly. Ad spend is separate and is not collected, held or marked up by WiZrd Labs. Client owns accounts, audiences, tracking assets and campaign data; WiZrd Labs receives authorized access. Customer provides brand assets, business information, offers, landing pages, account access and approvals. Excludes media spend, landing page development/redesign, professional photography, video production, UGC, influencer fees, extensive copywriting, community management, SEO, CRM subscriptions and third-party software. Static creative quantities do not include video/unlimited production. No guarantees of sales, leads, ROAS, account approval or platform availability.",
          "statements": [
            {
              "text": "Monthly management fees paid in advance with a 3-month initial commitment",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "custom projects by milestones.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Client pays advertising platforms directly.",
              "tags": [
                "payment",
                "customer-responsibility",
                "third-party-cost"
              ]
            },
            {
              "text": "Ad spend is separate and is not collected, held or marked up by WiZrd Labs.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Client owns accounts, audiences, tracking assets and campaign data",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "WiZrd Labs receives authorized access.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "Customer provides brand assets, business information, offers, landing pages, account access and approvals.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "Excludes media spend, landing page development/redesign, professional photography, video production, UGC, influencer fees, extensive copywriting, community management, SEO, CRM subscriptions and third-party software.",
              "tags": [
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Static creative quantities do not include video/unlimited production.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "No guarantees of sales, leads, ROAS, account approval or platform availability.",
              "tags": [
                "qualification"
              ]
            }
          ]
        }
      },
      {
        "id": "content-creation",
        "name": "Content Creation",
        "categoryId": "growth",
        "packages": [
          {
            "kind": "package",
            "id": "content-creation-package-01",
            "serviceId": "content-creation",
            "name": "Content Essentials",
            "price": {
              "amount": 499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One brand and up to 2 social platforms.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "8 finished content assets monthly: 6 static graphic posts and 2 carousels up to 5 slides each.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 8 matching captions, maximum 100 words each.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Monthly content calendar; basic topic/hashtag research; brand-consistent design.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "PNG/JPG files and copy document",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": "7–10 business days after brief and required assets are received.",
            "revisionAllowance": "one consolidated revision round per monthly batch",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "content-creation-package-02",
            "serviceId": "content-creation",
            "name": "Business Content",
            "price": {
              "amount": 999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One brand and up to 3 platforms.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "12 finished assets monthly: 6 static posts, 4 carousels up to 6 slides, 2 promotional/infographic designs.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 12 captions, maximum 150 words each.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Monthly calendar; one campaign/promotional theme; audience/topic research.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Platform-specific adaptations; PNG/JPG and copy document",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "2 consolidated revision rounds",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "content-creation-package-03",
            "serviceId": "content-creation",
            "name": "Content Pro",
            "price": {
              "amount": 1999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One brand and up to 4 platforms.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "20 finished assets monthly: 8 static posts, 8 carousels up to 7 slides, 4 promotional/educational/infographic designs.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 20 captions, maximum 200 words each.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Detailed calendar; up to 2 campaign/promotional themes monthly.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Audience/topic/competitor research; platform adaptations; content series and visual storytelling.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Organized PNG/JPG and copy-document handover",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "2 consolidated revision rounds",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "content-creation-package-04",
            "serviceId": "content-creation",
            "name": "Custom Content Studio",
            "price": {
              "amount": 4000,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Multi-brand/multi-market production and multi-language coordination.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Custom editorial/campaign concepts and bespoke graphic/written content libraries.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Long-form articles, case studies and guides where scoped.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Product launches and integrated campaign assets.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Custom production calendar and approval workflow; volume, formats, languages and schedule scoped.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [],
        "commercialTerms": {
          "sourceText": "Monthly fees paid in advance for each defined production cycle; custom projects by milestones. Customer supplies identity, product/service information, campaign objectives, approved factual claims, photography and licensed assets. Revisions are limited to agreed brief; feedback must be consolidated. Excludes video production, professional photography, influencer content, publishing/scheduling, social account/community management, paid ads/media spend, email campaigns, website development, extensive SEO, translation and third-party subscriptions. A carousel counts as one asset irrespective of slide count. Platform adaptations are not new unique assets. Template-library creation belongs to Social Media Branding, not this service.",
          "statements": [
            {
              "text": "Monthly fees paid in advance for each defined production cycle",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "custom projects by milestones.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Customer supplies identity, product/service information, campaign objectives, approved factual claims, photography and licensed assets.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "Revisions are limited to agreed brief",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "feedback must be consolidated.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "Excludes video production, professional photography, influencer content, publishing/scheduling, social account/community management, paid ads/media spend, email campaigns, website development, extensive SEO, translation and third-party subscriptions.",
              "tags": [
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "A carousel counts as one asset irrespective of slide count.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Platform adaptations are not new unique assets.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Template-library creation belongs to Social Media Branding, not this service.",
              "tags": [
                "exclusion"
              ]
            }
          ]
        }
      },
      {
        "id": "video-content",
        "name": "Video Content",
        "categoryId": "growth",
        "packages": [
          {
            "kind": "package",
            "id": "video-content-package-01",
            "serviceId": "video-content",
            "name": "Video Essentials",
            "price": {
              "amount": 499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One brand and up to 2 social platforms.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "4 finished short-form videos monthly, maximum 45 seconds each.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Customer supplies recorded footage; basic cuts/transitions/pacing.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Burned-in subtitles in one language; approved-library licensed music.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Basic colour/audio correction; logo/simple branded graphics.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Vertical 9:16, 1080p MP4 exports",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "7–10 business days after usable footage and brief are received.",
            "revisionAllowance": "one revision round per video",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "video-content-package-02",
            "serviceId": "video-content",
            "name": "Video Growth",
            "price": {
              "amount": 999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One brand and up to 3 platforms; 6 finished videos monthly, maximum 60 seconds each.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Customer-supplied footage; monthly video plan; creative hooks and light scripting.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Shot-selection/editing direction; advanced cuts/transitions/pacing.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Animated captions/branded motion graphics; sound design and licensed music.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Basic colour grading/audio enhancement; vertical 9:16 plus one alternative format.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "delivery in agreed monthly batches.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "2 revision rounds per video",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "video-content-package-03",
            "serviceId": "video-content",
            "name": "Video Pro",
            "price": {
              "amount": 1999,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One brand and up to 4 platforms; 10 finished videos monthly, maximum 90 seconds each.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Customer-supplied footage; monthly creative/video strategy.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Custom concepts/scripts; storyboards/editing plans.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Advanced motion graphics/animated branding; advanced subtitles/visual storytelling.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Sound design, licensed music/audio finishing and professional colour grading.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Vertical 9:16 plus up to 2 additional agreed formats.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "organized monthly delivery.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "2 consolidated revision rounds per video",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "video-content-package-04",
            "serviceId": "video-content",
            "name": "Custom Video Production Studio",
            "price": {
              "amount": 3500,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Custom strategy, concept development, professional scripts and storyboards.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Product commercials/promotional films; corporate/brand-story films; testimonials/interviews.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Production planning/shot lists; filming coordination and on-location production.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Editing, sound design, colour grading, motion graphics/VFX where scoped.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Campaign versions/platform adaptations; final masters and agreed exports.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Custom production scope, milestones, revisions and timeline.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [
          {
            "kind": "standalone",
            "id": "video-content-standalone-01",
            "serviceId": "video-content",
            "name": "Single Short-Form Video Edit",
            "price": {
              "amount": 99,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "customer supplies footage.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "standalone",
            "id": "video-content-standalone-02",
            "serviceId": "video-content",
            "name": "Promotional Video Edit",
            "price": {
              "amount": 249,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "up to 90 seconds; customer supplies footage.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "standalone",
            "id": "video-content-standalone-03",
            "serviceId": "video-content",
            "name": "Professional Video Ad Creative",
            "price": {
              "amount": 399,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "customer supplies footage.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "standalone",
            "id": "video-content-standalone-04",
            "serviceId": "video-content",
            "name": "On-Location Filming",
            "price": {
              "amount": null,
              "currency": "USD",
              "pricingMode": "custom",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "depends on confirmed crew, equipment, partners and geographic availability.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          }
        ],
        "commercialTerms": {
          "sourceText": "Monthly packages paid in advance. Custom production normally 50% commencement / 30% approved production draft / 20% final delivery. Monthly packages include up to 15 minutes of supplied raw footage per final video; excess footage, multiple camera feeds or footage recovery are separately quoted. Customer supplies product information, factual claims, brand assets, usable footage, approved scripts where applicable, and permissions for people/locations/copyright. Revisions remain within approved concept/brief; reshoots, replacement footage, new concepts and extra versions cost extra. Excludes professional filming in monthly packages, actors, influencers, studio hire, travel, accommodation, permits, drone operations, professional voice-over, premium music licences, 3D animation, complex VFX, publishing, account management and ad spend. Final deliverables after full payment; raw footage, editable project files and third-party licensed source materials are not automatically included. Do not promise virality, views, engagement, leads or sales. Full-production capacity and partners must be verified before sale.",
          "statements": [
            {
              "text": "Monthly packages paid in advance.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Custom production normally 50% commencement / 30% approved production draft / 20% final delivery.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Monthly packages include up to 15 minutes of supplied raw footage per final video",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "excess footage, multiple camera feeds or footage recovery are separately quoted.",
              "tags": [
                "payment",
                "exclusion"
              ]
            },
            {
              "text": "Customer supplies product information, factual claims, brand assets, usable footage, approved scripts where applicable, and permissions for people/locations/copyright.",
              "tags": [
                "customer-responsibility",
                "qualification"
              ]
            },
            {
              "text": "Revisions remain within approved concept/brief",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "reshoots, replacement footage, new concepts and extra versions cost extra.",
              "tags": [
                "payment",
                "exclusion"
              ]
            },
            {
              "text": "Excludes professional filming in monthly packages, actors, influencers, studio hire, travel, accommodation, permits, drone operations, professional voice-over, premium music licences, 3D animation, complex VFX, publishing, account management and ad spend.",
              "tags": [
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Final deliverables after full payment",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "raw footage, editable project files and third-party licensed source materials are not automatically included.",
              "tags": [
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Do not promise virality, views, engagement, leads or sales.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Full-production capacity and partners must be verified before sale.",
              "tags": [
                "qualification"
              ]
            }
          ]
        }
      },
      {
        "id": "email-marketing",
        "name": "Email Marketing",
        "categoryId": "growth",
        "packages": [
          {
            "kind": "package",
            "id": "email-marketing-package-01",
            "serviceId": "email-marketing",
            "name": "Email Essentials",
            "price": {
              "amount": 399,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One brand and one email marketing platform; up to 2,500 opted-in subscribers.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "2 email campaigns monthly, up to 500 words each.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One responsive branded email template; up to 2 audience segments.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Campaign copywriting/design/scheduling; test emails and pre-send QA.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Monthly performance report",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Minimum initial engagement: 3 months.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "one revision round per campaign",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "email-marketing-package-02",
            "serviceId": "email-marketing",
            "name": "Email Growth",
            "price": {
              "amount": 799,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One brand and one platform; up to 5,000 opted-in subscribers.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "4 campaigns monthly, up to 750 words each; custom responsive template.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 4 segments; copywriting/design/scheduling.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Manage up to 2 existing automated flows, each up to 3 emails.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "One A/B testing experiment monthly; list hygiene/basic deliverability monitoring.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Monthly campaign calendar, performance report and strategy review.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "3-month minimum.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "2 revision rounds per campaign",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "email-marketing-package-03",
            "serviceId": "email-marketing",
            "name": "Email Pro",
            "price": {
              "amount": 1499,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "monthly"
            },
            "scope": [
              {
                "text": "One brand and one platform; up to 15,000 opted-in subscribers.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "8 campaigns monthly, up to 1,000 words each; advanced branded templates.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Up to 8 segments; personalization where supported.",
                "tags": [
                  "included",
                  "fixed-limit",
                  "qualified"
                ]
              },
              {
                "text": "Manage up to 4 existing automated flows, each up to 5 emails.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Two A/B testing experiments monthly; lifecycle strategy.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              },
              {
                "text": "Subscriber engagement/list hygiene monitoring; deliverability review and optimization recommendations.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Monthly dashboard/report and strategy session; 3-month minimum.",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": "2 revision rounds per campaign",
            "supportPeriod": null
          },
          {
            "kind": "package",
            "id": "email-marketing-package-04",
            "serviceId": "email-marketing",
            "name": "Custom Email Lifecycle System",
            "price": {
              "amount": 3500,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "Large subscriber databases/high-volume programs; multi-brand, multi-market and multi-language email.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Advanced segmentation/personalization; custom automation/customer journeys.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "E-commerce retention/lifecycle campaigns; CRM/e-commerce integrations.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Advanced testing/optimization, analytics/reporting, migrations/infrastructure where scoped.",
                "tags": [
                  "included"
                ]
              },
              {
                "text": "Custom strategy and management scope.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null,
            "legacyIds": [
              "custom-quote"
            ]
          }
        ],
        "standaloneOffers": [
          {
            "kind": "standalone",
            "id": "email-marketing-standalone-01",
            "serviceId": "email-marketing",
            "name": "Single Email Campaign",
            "price": {
              "amount": 249,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "copy, design and send.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "standalone",
            "id": "email-marketing-standalone-02",
            "serviceId": "email-marketing",
            "name": "Email Platform & Welcome Setup",
            "price": {
              "amount": 699,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "one customer-owned platform; sender-domain authentication assistance; one branded responsive template; one welcome sequence up to 3 emails; up to 2 segments; testing and handover",
                "tags": [
                  "included",
                  "fixed-limit"
                ]
              }
            ],
            "timeline": "10–15 business days",
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "standalone",
            "id": "email-marketing-standalone-03",
            "serviceId": "email-marketing",
            "name": "Email Marketing Audit & Strategy",
            "price": {
              "amount": 399,
              "currency": "USD",
              "pricingMode": "fixed",
              "billingPeriod": "unspecified"
            },
            "scope": [],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          },
          {
            "kind": "standalone",
            "id": "email-marketing-standalone-04",
            "serviceId": "email-marketing",
            "name": "Custom Email Automation Build",
            "price": {
              "amount": 999,
              "currency": "USD",
              "pricingMode": "starting",
              "billingPeriod": "unspecified"
            },
            "scope": [
              {
                "text": "scoped journeys such as lead nurturing, customer onboarding, abandoned-cart recovery and win-back sequences.",
                "tags": [
                  "included"
                ]
              }
            ],
            "timeline": null,
            "revisionAllowance": null,
            "supportPeriod": null
          }
        ],
        "commercialTerms": {
          "sourceText": "Monthly packages paid in advance with a 3-month initial commitment; standalone/custom milestones. Customer owns platform account. Subscription, contact-list and sending-volume fees are separate. Customer supplies brand assets, business/product details, offers, website links and legitimate permission-based subscriber records. A campaign is one distinct email deployment to one approved audience segment; resends, separate audience deployments and extra variants count separately unless agreed. Excludes SMS/WhatsApp, transactional email infrastructure, CRM subscriptions, website/e-commerce development, list acquisition, purchased contact databases, extensive translation, professional photography and advertising spend. No purchased, scraped or unsolicited lists. Require valid permission, appropriate SPF/DKIM/DMARC configuration, functional unsubscribe, prompt unsubscribe processing, bounce/complaint/engagement monitoring. Stop campaigns if legitimate list use cannot be demonstrated. No guarantee of inbox placement, open rates, click-through rates, revenue or conversions. Subscriber cap is not unlimited sending; actual platform/send-volume charges remain the customer's responsibility.",
          "statements": [
            {
              "text": "Monthly packages paid in advance with a 3-month initial commitment",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "standalone/custom milestones.",
              "tags": [
                "payment"
              ]
            },
            {
              "text": "Customer owns platform account.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "Subscription, contact-list and sending-volume fees are separate.",
              "tags": [
                "payment",
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "Customer supplies brand assets, business/product details, offers, website links and legitimate permission-based subscriber records.",
              "tags": [
                "customer-responsibility"
              ]
            },
            {
              "text": "A campaign is one distinct email deployment to one approved audience segment",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "resends, separate audience deployments and extra variants count separately unless agreed.",
              "tags": [
                "exclusion",
                "qualification"
              ]
            },
            {
              "text": "Excludes SMS/WhatsApp, transactional email infrastructure, CRM subscriptions, website/e-commerce development, list acquisition, purchased contact databases, extensive translation, professional photography and advertising spend.",
              "tags": [
                "exclusion",
                "third-party-cost"
              ]
            },
            {
              "text": "No purchased, scraped or unsolicited lists.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Require valid permission, appropriate SPF/DKIM/DMARC configuration, functional unsubscribe, prompt unsubscribe processing, bounce/complaint/engagement monitoring.",
              "tags": [
                "customer-responsibility",
                "qualification"
              ]
            },
            {
              "text": "Stop campaigns if legitimate list use cannot be demonstrated.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "No guarantee of inbox placement, open rates, click-through rates, revenue or conversions.",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "Subscriber cap is not unlimited sending",
              "tags": [
                "qualification"
              ]
            },
            {
              "text": "actual platform/send-volume charges remain the customer's responsibility.",
              "tags": [
                "customer-responsibility",
                "third-party-cost"
              ]
            }
          ]
        }
      }
    ]
  }
] as const satisfies readonly ServiceCategory[];

export type CatalogueServiceId =
  (typeof serviceCategories)[number]["services"][number]["id"];

export function formatPrice(price: Price): string {
  if (price.pricingMode === "custom") {
    return "Custom quotation";
  }

  if (price.amount === null) {
    throw new Error("Catalogue price is missing its numeric amount.");
  }

  const amount = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: price.currency,
    maximumFractionDigits: 0,
  }).format(price.amount);
  const startingAmount =
    price.pricingMode === "starting" ? `${amount}+` : amount;

  return price.billingPeriod === "monthly"
    ? `${startingAmount} / month`
    : startingAmount;
}
