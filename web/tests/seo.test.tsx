import { expect, it } from "vitest";
import { headTags, robotsTxt, seo, sitemapXml } from "../seo";

const origin = "https://mail.example";

it("keeps an installation without a public address out of search", () => {
  expect(headTags()).toEqual([
    { tag: "meta", attrs: { name: "robots", content: "noindex" } },
  ]);
  expect(robotsTxt()).not.toContain("Sitemap");
  expect(sitemapXml()).not.toContain("<loc>");
});

it("gives a public site absolute addresses", () => {
  const head = JSON.stringify(headTags(origin));
  expect(head).not.toContain("noindex");
  expect(head).toContain(`"rel":"canonical","href":"${origin}/"`);
  expect(head).toContain(`${origin}/social.png`);
  expect(robotsTxt(origin)).toContain(`Sitemap: ${origin}/sitemap.xml`);
  expect(sitemapXml(origin)).toContain(`<loc>${origin}/</loc>`);
});

it("rejects an address that is not a URL", () => {
  expect(() => seo("mail.example")).toThrow();
});
