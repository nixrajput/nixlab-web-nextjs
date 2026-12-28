import { site } from "./content";
import type { ServicePage } from "./service-pages";

const id = `${site.url}/#organization`;

export const organization = {
  "@type": "Organization",
  "@id": id,
  name: site.name,
  url: site.url,
  logo: `${site.url}/apple-icon.png`,
  description: site.description,
  email: site.email,
  address: {
    "@type": "PostalAddress",
    addressLocality: site.place.city,
    addressRegion: site.place.region,
    addressCountry: site.place.countryCode,
  },
  sameAs: site.social.map(({ url }) => url),
};

export const website = {
  "@type": "WebSite",
  "@id": `${site.url}/#website`,
  name: site.name,
  alternateName: "NixLab",
  url: site.url,
  publisher: { "@id": id },
};

/** The way from the home page to a service, as the page shows it. */
export const trail = ({ name, path }: ServicePage) => [
  { name: "Home", path: "/" },
  { name: "Services", path: "/#services" },
  { name, path },
];

export const breadcrumbs = (page: ServicePage) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail(page).map(({ name, path }, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: new URL(path, site.url).href,
  })),
});

export const service = ({ name, description, path }: ServicePage) => ({
  "@type": "Service",
  name,
  description,
  url: `${site.url}${path}`,
  provider: { "@type": "Organization", "@id": id, name: site.name, url: site.url },
});
