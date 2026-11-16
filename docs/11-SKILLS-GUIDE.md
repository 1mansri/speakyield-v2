# 11 · Skills guide: which skill, when

Claude Code skills are instruction packs loaded on demand. This doc says which installed skill to load for which task in this project, and which to leave alone. Load a skill with `/name`, or ask Claude to load it. Checked against the skills installed on 15 Nov 2026.

## Three rules

1. **The docs win over any skill.** The farmer UI direction (`03`) and the landing page (`10`) are approved. Design skills are used to build and check those designs, never to propose a new look. Tell the skill so when loading it.
2. **Load the full set the task needs.** For UI work that is the table in `03` "Skills to load for UI work", which is required: the landing design used about ten skills and the app must get the same care. For other work, one or two skills are usually enough. Invoke skills with the Skill tool; naming them is not loading them.
3. **No skill replaces current vendor documentation.** For Sarvam, Inngest, Neon, Drizzle, Vercel Blob, Docker and Dokploy there is no installed skill; read the vendor's current docs (see "Gaps" below).

## By phase

| Phase | Task | Skill | Note |
|---|---|---|---|
| 0 | Scaffold, layers, schema, price job, Docker, CI | none | Read the current Next.js, Drizzle, Inngest and pnpm docs |
| 0 | Keep the code small and to scope | `andrej-karpathy-skills:karpathy-guidelines` | Optional; useful when a session starts adding things nobody asked for |
| 1 | Farmer screens 1–5, 11, 12 | `frontend-design` | Brief = `03-UI-UX-DESIGN.md`; direction is fixed |
| 1 | Mic ring, press feedback, transitions | `emil-design-eng` | CSS only on `/app`; no animation library |
| 1 | Phone quirks: 100vh, tap highlight, safe areas, input zoom | `mobile-native` (through `skill-router`) | Load when a screen misbehaves on a real phone |
| 1–3 | Look at every UI change in a browser | `run` | 360 × 640 for `/app`; 1280 wide for `/buyer` and `/admin` |
| 2 | `claudeIntent` adapter (Claude Haiku, structured output) | `claude-api` | Required before any Anthropic code; do not use model IDs or parameters from memory |
| 2 | Service worker and offline cache | none | MDN and the Next.js docs |
| 3 | Clerk on `/buyer`, roles, route protection | `clerk-nextjs-patterns` | Required before any Clerk code |
| 3 | Sign-up and sign-in pages in our own look | `clerk-custom-ui` | Only if the stock Clerk forms are not acceptable |
| 3 | Accessibility and touch-target review | `ui-ux-pro-max` | Use it as a checklist; ignore its style and palette suggestions |
| 3 | Worst-case data: long crop names, empty buyer board, huge quantities | `break-ui` (through `skill-router`) | Run on the answer card, compare card and buyer board |
| 3 | Formal review of a finished screen | `interface-review` (through `skill-router`) | Gives a ranked findings table and a verdict |
| 4 | `/admin` trace and buyer approvals | `frontend-design` | Plain and readable; CSS transitions only, no GSAP |
| 4 | Bundle size, Core Web Vitals, Lighthouse | `web-perf` | Throttled low-end profile; budgets are in `01` |
| 4 | Security pass on the whole diff | `security-review` | Then tick the checklist in `06` |
| 4 | Deeper scan of the codebase before judging | `claude-security:claude-security` | Optional; slower and costlier than `security-review` |
| 4L | Port the landing page | `frontend-design` → `gsap-react`, `gsap-scrolltrigger`, `gsap-performance` | Same order as the end of `10` |
| 4L | Landing page checks | `ui-ux-pro-max`, `web-perf`, `run` | |
| 4L | Search, answer-engine and AI visibility (`12` §1–3) | none installed; `web-perf` covers the speed part | Follow doc 12 and the current Next.js Metadata docs; `find-skills` can look for an SEO skill |
| 5 | Diagrams and charts for the dossier | `dataviz` | Before drawing any chart of latency or accuracy numbers |
| 5 | Dossier as PDF or Word; edits to the deck | `anthropic-skills:pdf`, `anthropic-skills:docx`, `pptx` | The deck is `.pptx`, so `pptx` applies to any change to it |
| 5 | The 5-minute video | `skill-router` → `hyperframes` | Only for titles, captions and overlays; the footage of a real farmer is recorded, not generated |
| every phase end | Review the diff for bugs | `/code-review` | Already required by `07`; `high` effort before Phase 4 ends |
| every phase end | Remove duplication and needless code | `/simplify` | After `/code-review`, not instead of it |
| any | Check the layering and SOLID rules against the plan | `feature-dev:feature-dev` | Optional, for a larger feature; point it at `02` and `CLAUDE.md` first |
| any | Update `CLAUDE.md` with what a session learned | `claude-md-management:revise-claude-md` | Keep the rules short |

## By question

| You want to… | Use |
|---|---|
| Build or restyle a screen | `frontend-design` (brief from `03` or `10`) |
| Make a control feel right | `emil-design-eng` |
| Check accessibility and tap targets | `ui-ux-pro-max`; for a formal report `interface-review` |
| Add or fix an animation on the landing page | `gsap-react` first, then the specific one: `gsap-scrolltrigger`, `gsap-timeline`, `gsap-plugins`, `gsap-utils` |
| Fix a janky animation | `gsap-performance`; for CSS motion `animation-performance` (through `skill-router`) |
| Decide whether a screen needs motion at all | `find-animation-opportunities` or `remove-animations` (through `skill-router`) |
| Make the page faster | `web-perf` |
| Write code that calls Claude | `claude-api` |
| Write code that uses Clerk | `clerk-nextjs-patterns`; `clerk-custom-ui` for custom sign-in screens |
| See the app running, take a screenshot | `run` |
| Look up vendor documentation | `web-fetching` |
| Find a bug in the diff | `/code-review` |
| Find a security problem | `security-review`; `claude-security:claude-security` for a full scan |
| Draw a chart | `dataviz` |
| Check whether a skill exists for something | `find-skills` |

## Skills behind `skill-router`

Many design, motion and video skills are hidden to save tokens. Load `skill-router` and it loads the one that fits. The ones useful here: `mobile-native`, `break-ui`, `interface-review`, `design-review` (a quick critique), `animate`, `animation-performance`, `find-animation-opportunities`, `remove-animations`, and `hyperframes` with its family for the video.

## Do not use in this project

| Skill | Why not |
|---|---|
| `shadcn`, `astryx`, `pick-ui-library` | No component library on the farmer path (rule 7, D9). On `/buyer` and `/admin`, plain Tailwind is enough for the few controls there |
| `huashu-design`, `apple-design`, `prototype` (but `design-taste-frontend` and `landing-page-design` are required for UI and landing work, as checklists against the fixed direction: `03`, D40, D41) | They start new visual directions or variants. Both designs are approved and fixed |
| `threejs-animation`, `raea` | No 3D anywhere (D9, D15) |
| `gsap-frameworks` | It covers Vue and Svelte; this is React, so use `gsap-react` |
| Any GSAP skill on `/app` | No animation library on the farmer path |
| `sentry:*` | Sentry is not in the stack. If error tracking is added later, record it in `09` first, then start with `sentry:sentry-get-started` |
| `coderabbit:*` | A second review tool is not needed; `/code-review` is the one in the plan |
| `figma`, `figma-designer`, `accessibility-review`, `bento-board` | They need Figma; this project has no Figma file |
| `gws-slides`, `lark-slides`, `stageshow`, `egm:*` | Not relevant to this build |

## Gaps: no installed skill, so read current docs

| Topic | Where to look | When |
|---|---|---|
| Inngest (functions, cron, serving from Next.js, dev server, signing key) | Inngest docs | Phase 0 |
| Drizzle and Neon (serverless driver, migrations, regions) | Drizzle and Neon docs. A Neon connector exists in Claude Code but must be authorised before it can be used | Phase 0 |
| Sarvam speech-to-text and text-to-speech (model IDs, formats, limits) | Sarvam docs and its cookbook | Phase 1 |
| Vercel Blob | Vercel docs | Phase 1 |
| Clerk first-time set-up | Clerk's Next.js quickstart. The installed Clerk skills cover patterns and custom screens, not set-up; `find-skills` can look for Clerk's own set-up skill | Phase 3 |
| Docker for Next.js (standalone output, pnpm in a multi-stage build) | Next.js deployment docs, pnpm Docker docs | Phase 0 |
| Dokploy and Lightsail (install, minimum size, deploy webhook, firewall) | Dokploy and AWS Lightsail docs | Phase 4 |
| GitHub Actions (pnpm cache, pushing to the container registry) | GitHub and pnpm docs | Phase 0 and 4 |

If one of these comes up often, `find-skills` can search for a skill; record any skill added here.
