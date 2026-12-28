# Draft review queue

Ingestion writes internal draft leads here. Files in this folder are never deployed as published articles.

Each draft contains only source title, source URL, source publication time, suggested category, suggested countries, suggested tags and short internal review notes. It must not contain full copyrighted article text or source images.

To publish, a human editor checks the original source, writes an original briefing using `templates/article-template.md`, saves the finished article in `src/content/articles/`, and changes its status to `published` only after approval.

Merging a reviewed draft pull request is publishing approval only for the finished article files included in that pull request. Draft leads in this folder do not publish anything by themselves.
