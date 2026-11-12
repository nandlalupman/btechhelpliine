# BtechHelpline review — 12 November 2026

## Scope and findings

Focused review of the live homepage, college directory, comparison, budget planner and tools hub, alongside the public features of College Pravesh, Careers360 and Shiksha. This is not an exhaustive review of every competitor or a new real-inbox/authenticated-browser certification.

| Reference | Observed emphasis | Useful direction for BtechHelpline |
| --- | --- | --- |
| [College Pravesh](https://www.collegepravesh.com/) | Institution-level course, cutoff, fee and placement sections | Deepen dated official evidence for each priority college; retain programme and batch context. |
| [Careers360](https://www.careers360.com/college-predictor) | Rank/category/state-based college exploration and reports | Keep the existing historical rank explorer precise; help students turn shortlisted colleges into an ordered discussion list. |
| [Shiksha comparison](https://www.shiksha.com/compare) | Compare fees, placements, cutoffs, reviews and eligibility | Make the next action after comparison easier: preference order, personal questions and export for family/counselling discussions. |

The existing site already has college search, saved lists, historical JoSAA comparisons, scholarships, state resources, budgets, private messages and student accounts. More useful immediate gaps were an ordered preference report, a clear social destination, and tool-page SEO titles: the titles previously included escaped HTML heading markup.

## Implemented in this pass

- `/choice-list/`: add colleges, copy the browser shortlist, reorder preferences, retain personal notes, remove entries, export spreadsheet-friendly CSV and print/save PDF through the browser. Copying is explicit; the shortlist remains separate. Notes stay in this browser and are included only when the student exports or prints. Storage failures show a warning rather than pretending a save succeeded.
- Tools hub and shortlist link to the preference tool; the public tool is included in the sitemap. This planner does not submit or lock choices on an admission portal, establish eligibility or predict admission.
- Tool-page titles now contain plain text while visible headings retain their intended formatting.
- Homepage Instagram section and shared footer link use the profile supplied by the owner: `https://www.instagram.com/btechhelpline/`. The supplied post is `https://www.instagram.com/p/DbOlm01E4Lc/`; tracking parameters were removed. Instagram could not be read by the research tool, so profile ownership, post content and current feed were not independently verified. No follower counts, quotes, post previews or automatic embed are fabricated.
- The original logo and wordmark are preserved.

## Next priorities

1. **Evidence depth:** the catalogue has 296 live college identities, while programme-specific reviewed fee snapshots cover only a few institutions. Review the most-used colleges first: exact course/year tuition, hostel/mess components, official admissions links and dated outcome definitions. Unknown figures must remain unknown.
2. **Production mail and reminders:** test delivery using an owner's real inbox. Review the serverless reminder scheduler and secret configuration; local scheduling does not establish recurring production delivery. Current app booking availability also requires real staff-published slots.
3. **Student journey:** verify registration → email verification → saved colleges → private request → team response in an interactive browser, including mobile layouts. New checks here use source/HTTP and interaction doubles; no new visual browser certification is claimed.
4. **Source and SEO coverage:** improve indexable college details using verified content, continue current sitemap/canonical handling, and measure useful discovery-to-message actions with the existing consent system. Avoid unsupported ratings, guarantees or FAQ content built only to target search engines.
5. **Social operations:** confirm the supplied Instagram handle and post, then curate approved posts if richer previews are wanted. A live Instagram API integration needs a supported account/API setup; links work without that integration.

## Validation

The new tests cover preference cleaning, stable order and notes, CSV formula/quote/newline handling, the actual controller's import/add/reorder flow, storage failure messaging, public route and sitemap integration, plain SEO titles and social-link rendering. The existing complete suite additionally checks directory interactions, account/message ownership, database persistence and public routes. Real browser printing/download gestures and live Instagram content remain outside those automated checks.
