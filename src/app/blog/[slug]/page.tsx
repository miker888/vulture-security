import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { marked } from "marked";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { ButtonLink } from "@/components/ui";
import { formatPostDate, getPostBySlug, getPublishedPosts, getRelatedPosts } from "@/lib/posts";
import { site } from "@/lib/site";
import { siteUrl } from "@/lib/url";

// Static export: every published post becomes its own HTML page at build time.
export const dynamicParams = false;

export function generateStaticParams() {
  const posts = getPublishedPosts();
  // A static export needs at least one path; this placeholder renders a 404
  // until the first post is published.
  return posts.length > 0 ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "coming-soon" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return { title: "Post not found", robots: { index: false } };

  const path = `/blog/${post.slug}/`;
  return {
    title: { absolute: post.title },
    description: post.excerpt || site.description,
    alternates: { canonical: path },
    openGraph: {
      title: post.title,
      description: post.excerpt || site.description,
      type: "article",
      url: path,
      publishedTime: post.date || undefined,
      modifiedTime: post.updated || post.date || undefined,
      authors: [post.author],
    },
  };
}

// Escape "<" so post text can never close the JSON-LD script tag.
function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}

export default async function BlogPost({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const html = await marked.parse(post.content);
  const related = getRelatedPosts(post.slug);
  const url = `${siteUrl}/blog/${post.slug}/`;

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      datePublished: post.date,
      dateModified: post.updated || post.date,
      mainEntityOfPage: url,
      url,
      author: { "@type": "Organization", name: site.legalName, url: `${siteUrl}/` },
      publisher: {
        "@type": "Organization",
        name: site.legalName,
        url: `${siteUrl}/`,
        logo: { "@type": "ImageObject", url: `${siteUrl}/og.jpg` },
      },
      image: `${siteUrl}/og.jpg`,
      ...(post.keyword ? { keywords: post.keyword } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${siteUrl}/blog/` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];

  return (
    <>
      <Header showNews />
      <main className="bg-paper text-graphite">
        <article className="wrap max-w-[820px] py-[clamp(48px,6vw,96px)]">
          <nav aria-label="Breadcrumb">
            <Link
              href="/blog/"
              className="font-display text-base font-bold uppercase tracking-[2px] text-brand-deep hover:text-graphite"
            >
              ← Security blog
            </Link>
          </nav>

          <h1 className="mt-6 font-display text-[clamp(36px,4.2vw,58px)] font-extrabold uppercase leading-[0.98]">
            {post.title}
          </h1>
          <p className="mt-4 text-sm font-semibold text-pebble">
            {formatPostDate(post.date)}
            {post.updated && post.updated !== post.date ? ` · Updated ${formatPostDate(post.updated)}` : ""}
            {" · "}
            {post.readingMinutes} min read · {post.author}
          </p>

          <div className="prose-vulture mt-10" dangerouslySetInnerHTML={{ __html: html }} />

          <div className="mt-16 flex flex-col items-start gap-4 rounded-[2px] border border-sand bg-white p-8">
            <h2 className="font-display text-3xl font-extrabold uppercase leading-none">
              Need coverage in Calgary?
            </h2>
            <p className="text-base leading-relaxed text-slate">
              Tell us about your site and we&apos;ll recommend coverage that fits. No cost and no
              obligation, or call us at{" "}
              <a href={site.contact.phoneHref} className="font-semibold text-graphite underline underline-offset-4">
                {site.contact.phone}
              </a>
              .
            </p>
            <ButtonLink href="/risk-assessment/" icon="calendar">
              Book a free risk assessment
            </ButtonLink>
          </div>

          {related.length > 0 && (
            <aside aria-labelledby="related-heading" className="mt-16">
              <h2
                id="related-heading"
                className="font-display text-base font-bold uppercase tracking-[3px] text-brand-deep"
              >
                Keep reading
              </h2>
              <ul className="mt-4 border-t border-[#d9d4cc]">
                {related.map((r) => (
                  <li key={r.slug} className="border-b border-[#d9d4cc]">
                    <Link href={`/blog/${r.slug}/`} className="group flex flex-col gap-1.5 py-5">
                      <span className="font-display text-2xl font-extrabold uppercase leading-[1.05] group-hover:text-brand-deep">
                        {r.title}
                      </span>
                      {r.excerpt && <span className="text-base leading-relaxed text-slate">{r.excerpt}</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </article>
      </main>
      <Footer showNews />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(structuredData)} />
    </>
  );
}
