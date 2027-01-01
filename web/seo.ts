import type { Plugin } from "vite";

const repository = "https://github.com/HetulMistry/Mailonym";
const title = "Mailonym: a free, self-hosted email client";
const description =
  "Your own domains, existing accounts and aliases in one inbox. In development.";

export const robotsTxt = (origin?: string) =>
  `User-agent: *\nDisallow: /api/\n${origin ? `\nSitemap: ${origin}/sitemap.xml\n` : ""}`;

// The landing page is the only public page. The server marks the rest noindex.
export const sitemapXml = (origin?: string) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${origin ? `  <url><loc>${origin}/</loc></url>\n` : ""}</urlset>\n`;

export function headTags(origin?: string) {
  // A private installation has no public address, so it stays out of search.
  if (!origin)
    return [{ tag: "meta", attrs: { name: "robots", content: "noindex" } }];
  const home = `${origin}/`;
  const property = (name: string, content: string) => ({
    tag: "meta",
    attrs: { property: name, content },
  });
  return [
    {
      tag: "meta",
      attrs: { name: "robots", content: "max-image-preview:large" },
    },
    { tag: "link", attrs: { rel: "canonical", href: home } },
    property("og:url", home),
    property("og:image", `${origin}/social.png`),
    property("og:image:type", "image/png"),
    property("og:image:width", "1200"),
    property("og:image:height", "630"),
    property(
      "og:image:alt",
      "Every address. One inbox. Beside an engraving of an open mailbox full of letters.",
    ),
    {
      tag: "meta",
      attrs: { name: "twitter:card", content: "summary_large_image" },
    },
    {
      tag: "script",
      attrs: { type: "application/ld+json" },
      children: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": [
          { "@type": "WebSite", name: "Mailonym", url: home, description },
          {
            "@type": "SoftwareSourceCode",
            name: title,
            description,
            url: home,
            codeRepository: repository,
            license: "https://www.gnu.org/licenses/agpl-3.0.html",
            isAccessibleForFree: true,
          },
        ],
      }),
    },
  ];
}

/** Writes the search files and head tags. `address` is the public origin. */
export function seo(address?: string): Plugin {
  const origin = address ? new URL(address).origin : undefined;
  const files = {
    "robots.txt": robotsTxt(origin),
    "sitemap.xml": sitemapXml(origin),
  };
  return {
    name: "mailonym-seo",
    // At the end of the head, because charset must be in the first 1024 bytes.
    transformIndexHtml: () =>
      headTags(origin).map((tag) => ({ ...tag, injectTo: "head" as const })),
    configureServer(server) {
      for (const [name, text] of Object.entries(files))
        server.middlewares.use(`/${name}`, (_, response) => {
          response.setHeader(
            "Content-Type",
            name.endsWith("xml") ? "application/xml" : "text/plain",
          );
          response.end(text);
        });
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(files))
        this.emitFile({ type: "asset", fileName, source });
    },
  };
}
