import { defineConfig, defineCollection, s } from "velite";
import rehypePrettyCode from "rehype-pretty-code";

// Content is plain markdown/MDX in /content. Velite validates frontmatter against
// these schemas at build time and emits typed JSON to .velite (imported via "#content").
// The frontend only ever sees the typed output, never the files.

// s.path() yields "projects/my-thing"; the slug is everything after the collection folder.
const fileSlug = (path: string) => path.split("/").slice(1).join("/");

const links = s
  .object({
    repo: s.string().url().optional(),
    demo: s.string().url().optional(),
    video: s.string().url().optional(),
    design: s.string().url().optional(),
    paper: s.string().url().optional(),
  })
  .default({});

const projects = defineCollection({
  name: "Project",
  pattern: "projects/**/*.mdx",
  schema: s
    .object({
      title: s.string().max(120),
      slug: s.path(),
      description: s.string().max(280),
      // Manual position (1 = first). Projects without one sort after, newest first.
      order: s.number().int().positive().optional(),
      date: s.isodate().optional(),
      featured: s.boolean().default(false),
      draft: s.boolean().default(false),
      tags: s.array(s.string()).default([]),
      thumbnail: s.image().optional(),
      links,
      metadata: s.metadata(),
      body: s.mdx(),
    })
    .transform((data) => {
      const slug = fileSlug(data.slug);
      return { ...data, slug, permalink: `/projects/${slug}` };
    }),
});

const posts = defineCollection({
  name: "Post",
  pattern: "posts/**/*.mdx",
  schema: s
    .object({
      title: s.string().max(120),
      slug: s.path(),
      description: s.string().max(280).optional(),
      date: s.isodate(),
      updated: s.isodate().optional(),
      draft: s.boolean().default(false),
      tags: s.array(s.string()).default([]),
      cover: s.image().optional(),
      metadata: s.metadata(),
      toc: s.toc(),
      body: s.mdx(),
    })
    .transform((data) => {
      const slug = fileSlug(data.slug);
      return { ...data, slug, permalink: `/blog/${slug}` };
    }),
});

// Months, not days: "2025-05".
const month = () => s.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Expected YYYY-MM");

const work = defineCollection({
  name: "Work",
  pattern: "work/**/*.mdx",
  schema: s
    .object({
      role: s.string().max(120),
      company: s.string().max(120),
      logo: s.image().optional(), // square-ish mark, shown on the trail
      logoFill: s.boolean().default(false), // logo brings its own margin (or background): fill the whole marker
      slug: s.path(),
      type: s.string(), // Full-time, Internship, ...
      location: s.string().optional(),
      start: month(),
      end: month().optional(), // leave out for a current role
      description: s.string().max(280),
      draft: s.boolean().default(false),
      body: s.mdx(),
    })
    .transform((data) => ({ ...data, slug: fileSlug(data.slug) })),
});

// Singleton: who you are. Frontmatter = structured facts, body = the long-form bio.
const profile = defineCollection({
  name: "Profile",
  pattern: "profile/index.mdx",
  single: true,
  schema: s.object({
    name: s.string(),
    headline: s.string(),
    location: s.string().optional(),
    email: s.string().email().optional(),
    avatar: s.image().optional(),
    socials: s
      .array(s.object({ label: s.string(), url: s.string().url() }))
      .default([]),
    body: s.mdx(),
  }),
});

export default defineConfig({
  root: "content",
  output: {
    data: ".velite",
    assets: "public/static",
    base: "/static/",
    name: "[name]-[hash:6].[ext]",
    clean: true,
  },
  collections: { projects, posts, work, profile },
  mdx: {
    rehypePlugins: [[rehypePrettyCode, { theme: "github-dark-dimmed", keepBackground: false }]],
  },
});
