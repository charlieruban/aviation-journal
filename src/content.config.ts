import { defineCollection } from 'astro:content';
import * as z from 'zod/v4';
import { glob } from 'astro/loaders';
import { COUNTRY_NAMES } from './lib/countries';
import { CATEGORIES } from './lib/site';
import { validateSummaryLength } from './lib/editorial.mjs';

const wordCount = (value: string) => value.trim().split(/\s+/).filter(Boolean).length;

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string().min(8),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    standfirst: z.string().min(20).max(240),
    // Legacy articles: 130-180 word summary. Long-form articles from
    // 2026-12-31: concise 60-160 word introduction, body carries the story.
    // Exact bounds are enforced in superRefine via validateArticleLength;
    // the markdown body length is enforced by scripts/validate-content.mjs.
    summary: z.string().refine((v) => wordCount(v) >= 40 && wordCount(v) <= 240, {
      message: 'Summary length is outside the allowed range.'
    }),
    keyFacts: z.array(z.string().min(3)).min(3).max(4),
    whyItMatters: z.string().min(30),
    category: z.enum(CATEGORIES),
    countries: z.array(z.string().refine((v) => COUNTRY_NAMES.includes(v), 'Unknown country')).min(1),
    tags: z.array(z.string().min(2)).min(4).max(5),
    sourceName: z.string().default(''),
    sourceUrl: z.string().default(''),
    sourcePublishedAt: z.coerce.date().optional(),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    author: z.string().min(2).default('Airways Record'),
    format: z.enum(['news', 'review', 'report']).default('news'),
    readingMinutes: z.number().int().positive().optional(),
    status: z.enum(['draft', 'published', 'sample']),
    featured: z.boolean().default(false),
    image: z.object({
      src: z.string().min(1),
      alt: z.string().min(5),
      credit: z.string().min(2),
      licence: z.string().min(2),
      // Article images display at 3:2 by default (Ventus, 2027-01-01).
      // Portrait 3:4 only when Ventus explicitly asks for that image/article.
      ratio: z.enum(['3:2', '3:4']).default('3:2'),
      // CSS object-position keeping the subject in frame when cropped,
      // e.g. "center 30%". Defaults to center.
      focus: z.string().regex(/^(left|center|right|\d{1,3}%)(\s+(top|center|bottom|\d{1,3}%))?$/).optional(),
      // Wide aircraft spanning edge to edge: contain keeps nose and tail
      // fully framed inside the 3:2 frame instead of cropping them off.
      fit: z.enum(['cover', 'contain']).optional(),
      // Natural pixel dimensions. Required by the validator for new
      // articles so templates can auto-contain wide aircraft instead of
      // cropping nose/tail off (Ventus, 2027-01-01).
      width: z.number().int().positive().optional(),
      height: z.number().int().positive().optional()
    }).optional(),
    correctionNote: z.string().optional(),
    access: z.enum(['free', 'registered', 'premium', 'corporate']).default('free'),
    sponsored: z.boolean().default(false),
    sponsorName: z.string().optional(),
    sponsorLogo: z.string().optional(),
    affiliateProducts: z.array(z.object({
      name: z.string().min(2),
      description: z.string().min(5),
      url: z.url(),
      image: z.string().optional(),
      price: z.string().optional()
    })).default([])
  }).superRefine((data, ctx) => {
    if (data.status === 'published') {
      if (!data.sourceName.trim()) ctx.addIssue({ code: 'custom', path: ['sourceName'], message: 'Published articles need a source name.' });
      try {
        const url = new URL(data.sourceUrl);
        if (url.protocol !== 'https:') throw new Error('not https');
      } catch {
        ctx.addIssue({ code: 'custom', path: ['sourceUrl'], message: 'Published articles need a valid HTTPS source URL.' });
      }
      if (/sample story/i.test(data.title)) ctx.addIssue({ code: 'custom', path: ['status'], message: 'Sample content must not be marked as published news.' });
    }
    if (data.status === 'sample' && !/sample story/i.test(data.title)) {
      ctx.addIssue({ code: 'custom', path: ['title'], message: 'Sample articles must be labelled Sample story.' });
    }
    for (const message of validateSummaryLength({ ...data, publishedAt: data.publishedAt.toISOString() })) {
      ctx.addIssue({ code: 'custom', path: ['summary'], message });
    }
    if (data.sponsored && !data.sponsorName?.trim()) ctx.addIssue({ code: 'custom', path: ['sponsorName'], message: 'Sponsored articles need a sponsor name.' });
    const copy = [data.title, data.standfirst, data.summary, data.whyItMatters, ...data.keyFacts].join(' ');
    if (copy.includes('\u2014')) ctx.addIssue({ code: 'custom', path: ['summary'], message: 'Do not use em dashes in article copy.' });
    if (/\bjet\b/i.test(copy)) ctx.addIssue({ code: 'custom', path: ['summary'], message: 'Use aircraft or plane, not jet as a noun.' });
  })
});

export const collections = { articles };
