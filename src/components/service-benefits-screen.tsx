import Link from "next/link";
import type { CatalogueServiceId, ServiceCategoryId } from "@/data/catalogue";
import type { ServiceCategory } from "@/data/services";
import { getServiceProfile } from "@/data/service-profiles";

type CategoryGuide = {
  title: string;
  introduction: string;
  note: string;
  outcomes: readonly { title: string; description: string }[];
  serviceBenefits: Readonly<Record<string, string>>;
  combinations: readonly { title: string; description: string }[];
};

const categoryGuides: Record<ServiceCategoryId, CategoryGuide> = {
  software: {
    title: "Build a more connected way to work",
    introduction:
      "The right digital tools can make it easier for customers to find, contact, and work with you—and easier for your team to manage the work behind the scenes. Start with the problem you want to solve, then choose a service or combination that fits.",
    note:
      "Every business works differently. Features, integrations, and automations depend on the selected service, package, and agreed scope.",
    outcomes: [
      {
        title: "Make the customer journey clearer",
        description:
          "Give people a practical way to understand what you offer, browse products, book a service, or contact your team.",
      },
      {
        title: "Keep important work organized",
        description:
          "Bring customer records, bookings, quotes, invoices, stock, or sales into workflows that are easier to follow.",
      },
      {
        title: "Reduce avoidable manual handoffs",
        description:
          "Map repeated steps between tools and identify where a suitable integration or automation could help.",
      },
    ],
    serviceBenefits: {
      "website-development":
        "A well-structured website helps visitors quickly understand what you do and what to do next. Clear service pages, contact routes, and agreed integrations can give your business a more useful home online and make enquiries easier to handle.",
      "ecommerce-solutions":
        "An online store can let customers browse your products and place orders without relying on an in-person visit or a manual message for every purchase. A store is planned around your catalogue, checkout, payment, and fulfilment needs.",
      "mobile-app-development":
        "When customers or staff need mobile-specific journeys, an app can bring those agreed tasks into a dedicated experience. It is most useful when the required workflows go beyond what a responsive website can comfortably support.",
      "booking-scheduling":
        "A booking workflow can bring services, availability, locations, and staff coordination into one clearer process. Customers can use the agreed booking flow, while your team can spend less time resolving scheduling details through back-and-forth messages.",
      "crm-systems":
        "A CRM can give leads and customer records a more consistent place to live, alongside pipelines, tasks, follow-up, and reporting. That helps a team see what needs attention instead of relying on scattered notes or individual memory.",
      "client-portal-solutions":
        "A client portal can give customers authenticated access to agreed documents, project information, or service modules. It can make shared information easier to find and reduce repeated requests for updates that are already available in the portal.",
      "invoicing-solutions":
        "A consistent invoicing workflow can connect customer records with quotes, invoices, receipts, and payment tracking. This makes it easier to follow the status of billing work and keep records together, according to the agreed setup.",
      "stock-inventory-management":
        "Inventory workflows can help you record products, suppliers, stock movements, counts, and low-stock signals in a more reliable way. Better visibility can support decisions about what is available and what may need attention.",
      "pos-systems":
        "A point-of-sale setup can make checkout and sales recording more consistent across the products, users, devices, and retail workflows in scope. It can help bring day-to-day sales activity into a process your team can follow.",
      "automation-ai":
        "Automation or AI may help with suitable repetitive steps across existing applications, such as agreed handoffs or data movement. The first step is to map the workflow and confirm what can be connected safely and usefully; features are limited to what is included in scope.",
    },
    combinations: [
      {
        title: "Website + CRM",
        description:
          "Give visitors a clear enquiry route, then organize incoming leads and follow-up in a CRM workflow.",
      },
      {
        title: "Booking + invoicing",
        description:
          "Connect appointment planning with agreed customer and billing workflows to make the journey easier to track.",
      },
      {
        title: "Online store + inventory or POS",
        description:
          "Plan how online orders relate to stock visibility or in-person sales, based on the systems and integrations you need.",
      },
    ],
  },
  brand: {
    title: "Make your business easier to recognize",
    introduction:
      "Branding is how your business presents itself wherever customers meet it. A clear visual system can help people recognize your business, understand your offer, and experience a more consistent look across the materials you use.",
    note:
      "The right deliverables depend on the selected service and package, including the formats, platforms, print requirements, and assets agreed for the project.",
    outcomes: [
      {
        title: "Create a recognizable foundation",
        description:
          "Build a logo and visual identity that can be used consistently across the touchpoints your business needs.",
      },
      {
        title: "Explain your offer more clearly",
        description:
          "Use considered layouts and branded materials to support sales conversations, campaigns, and product information.",
      },
      {
        title: "Keep recurring content coherent",
        description:
          "Give social profiles and repeat posts a consistent visual direction instead of starting from scratch each time.",
      },
    ],
    serviceBenefits: {
      "logo-design":
        "A new logo direction or a more usable set of logo files can give your business a recognizable mark for its intended uses. The supplied variations and file types are based on the selected offer, helping you apply the logo more consistently where it is needed.",
      "brand-identity":
        "A visual identity brings elements such as the included logo suite, colours, typography, graphics, and selected brand assets into a more consistent system. This helps your materials feel connected across the agreed customer touchpoints.",
      "marketing-materials":
        "Branded cards, flyers, presentations, or campaign materials can make it easier to explain an offer in a format suited to the audience and situation. Clear, consistent collateral can support a campaign or sales conversation without leaving every new asset to be designed independently.",
      "packaging-product-design":
        "Considered labels or packaging assets can help present product information and the product itself more clearly in its intended format. The design is planned using the product details and printer specifications supplied for the project.",
      "social-media-branding":
        "Profile assets and reusable templates can make social channels look more consistent and help recurring posts stay within a recognizable visual direction. The platforms, formats, and number of assets depend on the selected package.",
    },
    combinations: [
      {
        title: "Logo + brand identity",
        description:
          "Pair a usable mark with colours, typography, and selected visual assets to create a more complete foundation.",
      },
      {
        title: "Brand identity + marketing materials",
        description:
          "Apply the same visual direction to the materials customers use to learn about an offer or campaign.",
      },
      {
        title: "Packaging + social templates",
        description:
          "Carry a coherent product look from packaging into the social content used to introduce or support it.",
      },
    ],
  },
  growth: {
    title: "Reach the right people and keep them engaged",
    introduction:
      "Growth services can help your business improve how it is discovered, communicate useful ideas, run defined campaigns, and stay in touch with an opted-in audience. The best starting point depends on who you want to reach and what you want to learn or improve.",
    note:
      "Search rankings, traffic, ad performance, audience growth, and revenue are not guaranteed. Advertising spend and third-party platform costs are separate where applicable; email activity should use audiences with appropriate permission.",
    outcomes: [
      {
        title: "Improve how people find you",
        description:
          "Use agreed search optimization and useful content to make your website’s structure and information clearer to search engines and visitors.",
      },
      {
        title: "Give campaigns a defined purpose",
        description:
          "Plan advertising around a target market, campaign structure, and tracking context so activity can be reviewed against its goals.",
      },
      {
        title: "Communicate consistently",
        description:
          "Use written, visual, video, and email content to explain your offer and maintain appropriate contact with your audience.",
      },
    ],
    serviceBenefits: {
      seo:
        "SEO work can improve agreed technical and on-page elements, keyword structure, and reporting so your site is easier to understand and optimize over time. It provides prioritized work and clearer search foundations, but cannot promise rankings or traffic.",
      "paid-advertising":
        "A defined paid campaign can help you reach a selected target market with a clearer structure and tracking context. Planning and reporting can make it easier to review what was run; results depend on factors such as the offer, audience, platform, and media budget.",
      "content-creation":
        "Planned written or visual assets, captions, and calendars can give your business a steadier way to communicate what it offers. A defined content scope helps align production with the platforms and schedule that matter to your business.",
      "video-content":
        "Video assets can help explain a product, service, or idea in formats suited to agreed platforms. The work may involve editing supplied footage or separately scoped production, with deliverables set before the work begins.",
      "email-marketing":
        "Branded campaigns, audience segments, and lifecycle automations can help you communicate with people who have opted in to hear from you. Clearer email journeys can support timely, relevant updates within the selected offer and platform limits.",
    },
    combinations: [
      {
        title: "SEO + content creation",
        description:
          "Align agreed search topics with useful content so the site has clearer information for visitors and ongoing optimization.",
      },
      {
        title: "Paid advertising + landing page",
        description:
          "Pair a defined campaign with a relevant destination so visitors can understand the offer and take the intended next step.",
      },
      {
        title: "Content + email marketing",
        description:
          "Reuse suitable content in permission-based email communication to keep an opted-in audience informed.",
      },
    ],
  },
};

type ServiceBenefitsScreenProps = {
  category: ServiceCategory;
};

export function ServiceBenefitsScreen({
  category,
}: ServiceBenefitsScreenProps) {
  const guide = categoryGuides[category.id];

  return (
    <article
      className="benefit-reading"
      data-category={category.id}
      aria-labelledby="benefit-reading-title"
    >
      <header className="benefit-reading__intro">
        <p className="screen-eyebrow">{category.shortName} / HOW IT HELPS</p>
        <h1 id="benefit-reading-title">{guide.title}</h1>
        <p className="benefit-reading__lead">{guide.introduction}</p>
        <Link
          className="portal-button benefit-reading__back-link"
          href={`/services/${category.id}`}
        >
          Browse {category.shortName} services
        </Link>
      </header>

      <section
        className="benefit-reading__outcomes"
        aria-labelledby="benefit-outcomes-title"
      >
        <h2 id="benefit-outcomes-title">What this can help with</h2>
        <div className="benefit-reading__outcome-list">
          {guide.outcomes.map((outcome) => (
            <section className="benefit-reading__outcome" key={outcome.title}>
              <h3>{outcome.title}</h3>
              <p>{outcome.description}</p>
            </section>
          ))}
        </div>
      </section>

      <section
        className="benefit-reading__services"
        aria-labelledby="benefit-services-title"
      >
        <h2 id="benefit-services-title">
          How each {category.shortName.toLowerCase()} service can help
        </h2>
        <p className="benefit-reading__section-intro">
          Explore the services in this category and the business needs each one
          can support.
        </p>
        <div className="benefit-reading__service-list">
          {category.services.map((service) => {
            const profile = getServiceProfile(
              service.id as CatalogueServiceId,
            );
            const query = new URLSearchParams({ service: service.id });

            return (
              <section
                className="benefit-reading__service"
                id={`benefit-${service.id}`}
                key={service.id}
              >
                <h3>{service.name}</h3>
                <p className="benefit-reading__service-overview">
                  {profile.overview}
                </p>
                <p>{guide.serviceBenefits[service.id]}</p>
                <Link
                  className="benefit-reading__service-link"
                  href={`/packages?${query.toString()}`}
                >
                  Explore {service.name} options
                </Link>
              </section>
            );
          })}
        </div>
      </section>

      <section
        className="benefit-reading__combinations"
        aria-labelledby="benefit-combinations-title"
      >
        <h2 id="benefit-combinations-title">Services can work together</h2>
        <p className="benefit-reading__section-intro">
          Some business needs cross more than one service. These are examples
          of ways to connect the work; you can also begin with a single service.
        </p>
        <ul>
          {guide.combinations.map((combination) => (
            <li key={combination.title}>
              <h3>{combination.title}</h3>
              <p>{combination.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <aside className="benefit-reading__note">
        <h2>Worth knowing</h2>
        <p>{guide.note}</p>
      </aside>

      <footer className="benefit-reading__footer">
        <p>Ready to explore the options for your business?</p>
        <Link
          className="portal-button"
          href={`/services/${category.id}`}
        >
          Browse {category.shortName} services
        </Link>
      </footer>
    </article>
  );
}
