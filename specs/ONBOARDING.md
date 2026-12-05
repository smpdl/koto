# Koto — Onboarding Specification

**Revision:** V5 — approved centered layout  
**Scope:** Three onboarding screens, profile persistence, and redirect to `/`  
**Audience:** Frontend implementation agent and backend integration partner

This revision supersedes the previous split-screen, two-step specification. Where older mockups conflict with this document, follow V5.

## 1. Product objective

Koto is a Japanese-specific AI language-learning companion. Onboarding introduces the product and collects two meaningful personalization inputs: self-assessed Japanese proficiency and preferences for AI explanations. The experience should be calm, welcoming, intelligent, and lightly playful, with polished motion rather than decorative overload.

The MVP has exactly three screens: Welcome → Proficiency → Learning preferences. After successful persistence, navigate to `/`. The destination belongs to the hackathon partner; do not implement, redesign, or modify it. No dedicated completion page, language selector, or placement test is required.

## 2. Visual references

| Reference | Borrow | Avoid |
| --- | --- | --- |
| [Lingua — Read and Translate](https://dribbble.com/shots/21961439-The-Lingua-application-Read-and-Translate-Nothing-more) | Matcha tones, whitespace, clean typography, restrained illustrations, rounded surfaces | Copying artwork or branding |
| [Finch](https://finchcare.com/) | Warmth, friendly illustrations, gentle playful feedback | Excessive gamification |
| [Japanese.io](https://www.japanese.io/) | Five descriptive proficiency cards with small leading icons, as in the supplied reference screenshot | Treating self-assessment as official JLPT certification |

The V5 interactive prototype is the layout reference. Earlier split-screen mockups are historical references only. Lingua is a design concept; Finch and Japanese.io are product references. Reference screenshots are not embedded in this file. All the visual references are inside the koto-inspiration folder 

**Approved wireframes already exist:** The V5 onboarding wireframes for Welcome, Japanese proficiency, and Learning preferences have already been created and reviewed. Screenshots captured by the user should be supplied to the implementation agent and used alongside this specification as visual references. Reproduce the approved layout, spacing, hierarchy, and selection states rather than designing the screens from scratch. Follow this specification for animations, behavior, and accessibility that static screenshots cannot convey. They are also inside the koto inspiration folder

## 3. Visual system and layout

### 3.1 Tokens

| Token | Prototype value | Use |
| --- | --- | --- |
| Cream | `#F8F8F0` | Page background |
| Ink | `#304B32` | Headings, primary text, wordmark |
| Forest | `#496B40` | Primary CTA, selected checkmark |
| Matcha | `#DDE8CE` | Soft decorative accents |
| Sage | `#91B47A` | Illustration accents |
| Selected | `#E4EDD7` | Selected card fill |
| Border | `#D6DFCE` | Default card border |
| Progress | `#789962` | Progress fill, active borders |
| Muted | `#586952` / `#5E6E58` | Secondary text |

Use the existing `DESIGN.md` and project theme where compatible. Proposed fonts remain Plus Jakarta Sans (headings) and DM Sans (body), with a Japanese-capable fallback such as Noto Sans JP. Do not replace established project fonts without checking the shared design system. Functional text must meet WCAG AA contrast; headings must explicitly use dark ink, not inherit light/white text from global styles. Verify actual rendered contrast, including disabled controls and focus indicators.

### 3.2 Persistent centered shell (P0)

- Warm cream full-page background; small dark `koto.` wordmark near the top-left.
- Center a single-column content region, approximately 565px maximum width including padding (about 515px usable content in the V5 prototype). Allow responsive adjustment.
- Use a three-segment horizontal progress bar above the content. Fill one, two, or three segments according to the current step. **No visible step numbers, percentages, or labels.** Provide accessible progress information programmatically.
- Keep the wordmark, background, progress bar, and content width consistent across steps. Animate only step content and progress fill.
- Center headings and supporting copy; left-align text inside selection cards. Avoid a large outer form card; individual cards provide structure.
- No left/right split, large illustration panel, bottom step rail/table of contents, chapter labels, restart button, or orbital/pathway artwork in the MVP.
- Optional faint pale-green waves near the bottom may remain decorative, but remove them if they compete with content. They must not intercept pointer events.
- Use generous spacing, consistent 10–12px card/button radii, restrained shadows, and clear visual hierarchy. Suggested desktop heading size 32–34px; adjust responsively. Use readable body sizes, not the prototype's small embedded-preview text as a strict production limit.
- On narrow screens, reduce horizontal padding, let descriptions wrap, and maintain comfortable touch targets (prefer at least 44px). Allow normal vertical scrolling on short screens; no fixed height that clips controls or horizontal overflow.

## 4. Screen 01 — Welcome

**Heading:** Welcome to Koto.  
**Supporting copy:** Make every word count. / Your personal AI companion for learning Japanese.

Place the original friendly frog illustration centered above the heading, around 174px wide in the prototype. It holds an open book with 言 and 葉 and may have a small こんにちは！ greeting bubble, pale circular backdrop, blush and sparse sparkles. Static illustration is P0; idle motion is P1; interactive mascot behavior is P2. Decorative artwork must not carry required information.

Three compact benefit rows, centered as a group with left-aligned text and small green icon tiles:

| Feature | Description |
| --- | --- |
| Learn through conversation | Explore Japanese in real-world contexts. |
| Understand every word | Discover translations and natural expressions. |
| Make learning stick | Build vocabulary and revisit what you learn. |

Full-width primary CTA: **Get started →**. Optional small footer copy: 一歩ずつ — One step at a time. Advance to proficiency without a backend write. First progress segment filled.

## 5. Screen 02 — Japanese proficiency

**Heading:** How's your Japanese?  
**Supporting copy:** Choose the level that best describes you.

Five vertically stacked single-select cards. Each has a small icon on the left, title and concrete description, and radio/check indicator on the right. Use the following copy and internal values (reconcile identifiers with the existing backend contract):

| Value | Label | Prototype icon | Description |
| --- | --- | --- | --- |
| `novice` | Novice | 🥚 | I'm still learning hiragana and katakana and know only a few Japanese words. |
| `beginner` | Beginner | 🐣 | I understand basic expressions, simple sentences, and common kanji. |
| `intermediate` | Intermediate | 🌱 | I can have simple conversations and understand texts about familiar topics. |
| `upper_intermediate` | Upper Intermediate | 🐸 | I can follow everyday conversations and read moderately complex Japanese texts. |
| `advanced` | Advanced | 🎓 | I understand complex Japanese and want to refine my natural expression and nuance. |

Icons are illustrative; consistent custom icons are acceptable. Self-assessment is not a JLPT placement test and must not imply official certification or a one-to-one mapping to N5–N1.

- No level preselected for a new user. Require explicit selection before Continue is enabled.
- Selected card: matcha tint, stronger green border, filled forest-green check indicator; unselected: neutral white surface and empty indicator.
- Preserve choice when going backward/forward within onboarding.
- Helper: “Not sure? Choose the closest level. You can change it later.” Confirm settings support before promising later editing; otherwise omit the second sentence.
- Actions: **← Back** and **Continue →**. Continue opens preferences; no persistence yet. First two progress segments filled.
- No learning pathway or constellation in the MVP. A winding pathway with 道 and illustrative N5–N1 milestones may be revisited as P2 only if it does not reintroduce a large side panel.

## 6. Screen 03 — Learning preferences (P0)

**Heading:** Make Koto yours.  
**Supporting copy:** Choose how you'd like Koto to explain Japanese to you. You can always change these preferences in your settings.

Confirm that later editing is supported before shipping the second sentence. The options control explanation content/presentation, not general learning goals or access to features.

| Proposed field | Label | Description | Icon direction |
| --- | --- | --- | --- |
| `showFurigana` | Reading assistance | Display furigana above kanji. | Languages |
| `showGrammar` | Grammar explanations | Break down grammar patterns and sentence structures. | Book |
| `showVocabulary` | Vocabulary breakdowns | Highlight useful Japanese words and their meanings. | Notebook |
| `showNaturalExpressions` | Natural expressions | Discover how native speakers would express the same idea. | Chat bubble |

- Four independently selectable cards using the same visual treatment as proficiency, but checkbox semantics.
- All four enabled by default for new users. Allow any combination, including none (basic response only). Preserve toggles on backward navigation.
- Helper: “Select any combination that works for you.”
- Actions: **← Back** and **Start learning →**. All three progress segments filled.
- Start learning validates and saves proficiency, preferences, and completion together; on success navigate to `/`.

### 6.1 Optional reactive example (P1)

Keep this collapsed by default to avoid clutter. A small “See an example response ↓” control expands an inline sample, and “Hide example ↑” collapses it. No separate panel or extra step. Use static local data, never an LLM request per toggle. Example:

- Japanese: 日本語を学ぶ。 (ruby readings にほんご and まな when furigana enabled)
- Translation: To learn Japanese. (always visible)
- Vocabulary: 学ぶ — to learn
- Grammar: を marks the object of the verb.
- Natural expressions: 日本語を勉強する。

Only enabled sections appear. Animate expansion/collapse and section opacity; keep the translation visible even when all options are off. Update the preview from the same preference state as the cards. Collapsed/hidden content must not remain focusable or misleadingly exposed to assistive technology. If time is tight, omit this example without affecting P0 preferences.

## 7. Motion design

Motion is organic, responsive, calm, and intentional. It should reinforce continuity and state changes, not compete with the form. The earlier side-panel crossfade, orbit, pathway drawing and milestone motion are removed from P0 because their visual elements no longer exist.

### 7.1 Shared tokens

| Token | Suggested value |
| --- | --- |
| `instant` | 100ms |
| `fast` | 180ms |
| `normal` | 300ms |
| `slow` | 450ms |
| `expressive` | 650ms |
| `stagger` | 45ms |
| `easeOut` | `[0.22, 1, 0.36, 1]` |
| `spring` | stiffness 260, damping 24 (starting point) |

Reuse existing motion utilities if available. These are timing targets, not hard dependencies or mandatory delays.

### 7.2 Choreography

| Interaction | Motion | Timing / priority |
| --- | --- | --- |
| Forward transition | Outgoing content fades/slides left ~12px; incoming content fades/slides from right ~18px | 180ms exit, 400ms entry; P0 |
| Backward transition | Reverse slide direction; retain selected state | Same timing; P0 |
| Progress | Smooth segment fill/unfill; stationary track | 450ms; P0 |
| Card hover | Lift ~2px, strengthen border, faint shadow | 180–220ms; P0 |
| Card press | Scale ~0.98; settle on release | 100–180ms; P0 |
| Card selection | Tint/border transition and checkmark reveal | 200–250ms; P0 |
| Primary CTA | Slight hover lift, arrow shifts ~4px, press scale ~0.98 | 180–200ms; P0 |
| Frog entrance | Gentle fade/rise or scale into place | Up to 650ms; P1 |
| Frog idle | Subtle breathing (~3s cycle), occasional blink (~5s interval) | P1 |
| Greeting bubble | Gentle pop/fade with restrained easing | Up to 650ms; P1 |
| Benefit/option entrances | Fade and rise ~10px, sequentially | 400ms, 45ms stagger; P1 |
| Example response | Expand/collapse height, fade sections and readings | 250–400ms; P1 |
| Submission | Loading indicator and success state only after save | P0; animated checkmark P1 |

Do not delay user input for decorative entrances. Guard against overlapping navigation transitions and duplicate final submission. Preserve the stable shell and avoid jumping layouts unnecessarily. Hover effects should not be necessary for touch interaction. Keep animation durations short and avoid artificial loading delays. Continuous decorative animation should be nonessential and respect reduced motion; provide a way to stop persistent motion if needed for accessibility.

### 7.3 Accessibility

Honor `prefers-reduced-motion`: disable decorative loops, slides, spring scaling and stagger; render final states immediately, retaining functional feedback. Use native radios/checkboxes or equivalent accessible semantics, keyboard navigation, visible focus, and properly named controls. Move focus to the incoming heading after navigation where appropriate. Expose progress with an accessible name and current step (e.g. 2 of 3) even though it is visually unlabeled. Announce save status/errors via an appropriate live region. Do not rely on color or animation alone to communicate selection or success. Keep decorative SVGs hidden from assistive technology.

## 8. Implementation approach

Use existing project conventions. Suggested stack: React/Next.js for state and routing, Motion (Framer Motion) for presence, springs and stagger, SVG for frog artwork, Tailwind CSS for layout and microinteractions, Zod for validation, Supabase for persistence. Verify installed versions and APIs before importing. No need for GSAP, Three.js, or a separate mascot engine.

Suggested components (names not mandatory): `OnboardingShell`, `StepProgress`, `WelcomeStep`, `FrogIllustration`, `ProficiencyStep`, `ProficiencyCard`, `PreferencesStep`, `PreferenceCard`, `OnboardingNavigation`, and optional `ResponsePreview`.

Maintain a single local state source for current step, proficiency (initially unset), preferences (all true initially), and submission status. Navigation must preserve inputs. Avoid adding a global state library solely for onboarding. Use existing authenticated profile loading if relevant; do not overwrite an existing user's saved data merely by rendering defaults. No model calls are required during onboarding.

## 9. Backend and routing contract

### 9.1 Proposed Zod schema

```ts
import { z } from "zod";

export const ProficiencySchema = z.enum([
  "novice",
  "beginner",
  "intermediate",
  "upper_intermediate",
  "advanced",
]);

export const OnboardingSchema = z.object({
  proficiency: ProficiencySchema,
  preferences: z.object({
    showFurigana: z.boolean(),
    showGrammar: z.boolean(),
    showVocabulary: z.boolean(),
    showNaturalExpressions: z.boolean(),
  }),
});

export type OnboardingInput = z.infer<typeof OnboardingSchema>;
```

This is proposed, not an inspected repository contract. Validate at the trusted persistence boundary as well as the client. Derive user identity from authenticated session, not arbitrary client-supplied IDs.

### 9.2 Persistence and submission lifecycle

Persist the selected proficiency, all four boolean preferences, and onboarding completion together, preferably in one authorized atomic write to the existing profile model. Suggested logical fields: `proficiency`, `preferences`, `onboarding_completed` (or existing completion timestamp). Confirm actual table/column names, storage structure, migrations, policies and API ownership with the backend partner. Use authenticated Supabase access and appropriate RLS; never expose privileged credentials to the browser. Make retries safe and check actual persistence success.

On final submit, disable duplicate submissions and conflicting controls, display a loading state, and await the write. On failure, remain on preferences, preserve all inputs, show a readable accessible error, restore controls, and allow retry. No success state or navigation on failure. On success, show brief success feedback (animated checkmark P1) and redirect immediately or after a short nonblocking transition. No artificial wait and no dedicated confirmation page.

### 9.3 AI integration

**Proficiency controls how Koto teaches; preferences control what Koto presents.**

| Proficiency | Suggested pedagogical adaptation |
| --- | --- |
| Novice | Simple explanations, foundational vocabulary/grammar, English support |
| Beginner | Basic Japanese and readable explanations |
| Intermediate | Natural Japanese with explanations of difficult expressions |
| Upper Intermediate | More complex structures and nuanced vocabulary |
| Advanced | Register, idioms, subtle distinctions, natural expression |

The context builder consumes the stored internal proficiency value. Preferences determine default reading aids and optional explanation sections; use structured output and renderer filtering where compatible with the existing response contract, and optionally avoid unnecessary generation. Do not let proficiency defaults silently override explicit preference toggles. Coordinate precedence for explicit per-message user requests and existing response formats with the partner. Preserve core translation/response functionality even when all four preferences are disabled. No inferred JLPT level or certification is saved. The onboarding owner must agree the persisted contract with the partner; avoid editing partner-owned chat implementation without coordination.

### 9.4 Routing — mandatory integration boundary

After successful persistence, navigate to exactly `/`. For Next.js App Router, use:

```tsx
router.replace("/");
```

If the project uses a different router, use its equivalent replace navigation. Replace is preferred to avoid adding a completed onboarding entry to history; it does not replace an agreed eligibility guard. Do not modify the root page, create a substitute `/chat` or `/dashboard` destination, or depend on the destination's UI. Coordinate any existing onboarding guard with the partner to prevent redirect loops.

## 10. Priorities

### P0 — Required MVP

- [ ] Responsive centered shell, dark readable headings, wordmark and unlabeled three-segment progress.
- [ ] Welcome screen with static frog illustration and product benefits.
- [ ] Five descriptive proficiency cards, explicit single selection and validation.
- [ ] Four learning preference toggles, enabled by default, independent multi-selection.
- [ ] Forward/back navigation preserving input; directional content transitions and animated progress.
- [ ] Card/button microinteractions, visible focus, keyboard access and reduced-motion support.
- [ ] Validate and persist proficiency, preferences and completion together; loading/error/success states and duplicate submission protection.
- [ ] Redirect to `/` after successful save; partner-owned destination unchanged.

### P1 — Additional polish

- [ ] Frog breathing, blinking, entrance and animated greeting bubble.
- [ ] Staggered benefit/card entrances.
- [ ] Animated completion checkmark.
- [ ] Collapsible reactive static response preview.

### P2 — Stretch only

- [ ] Interactive frog reactions and cursor-aware eyes.
- [ ] Advanced shared-element transitions and decorative motion.
- [ ] Optional winding learning pathway with 道 and illustrative JLPT milestones, only if compatible with the centered design. No formal level mapping.

Preferences are no longer P2. Do not reintroduce the side panel, bottom navigation, or restart control as part of polish. Finish and verify P0 before P1/P2.

## 11. Implementation sequence

1. Inspect `DESIGN.md`, theme, package manifest, routing, auth, profile schema and partner-owned boundaries. Confirm shared persistence contract and ownership.
2. Implement centered shell and welcome screen, including contrast and responsive behavior.
3. Implement proficiency and preferences, state preservation, keyboard semantics and progress.
4. Integrate authorized persistence, validation, error/retry behavior and redirect.
5. Add P0 transitions and microinteractions; verify reduced-motion behavior.
6. Run functional, responsive and accessibility checks, then lint/type checks/tests and production build using existing project commands.
7. Add P1 only after P0 is stable; consider P2 only if time and partner agreement permit.

## 12. Definition of done

- [ ] All three screens match V5's centered matcha direction; no side panel, pathway, bottom step rail, visible step labels/percentages, restart button, or language selector.
- [ ] Welcome heading and all functional copy have sufficient contrast; static frog and three benefit rows are visible.
- [ ] Five proficiency cards use descriptive text and clear radio states; no default selection for a new user; Continue disabled until selection.
- [ ] Four preference cards are checked initially, independently toggleable, and support all-off; choices survive back/forward navigation.
- [ ] Progress reflects all three screens and remains accessible without visible text.
- [ ] Animations are smooth, do not block interaction unnecessarily, and respect reduced-motion settings.
- [ ] Keyboard navigation, focus, touch targets and accessible state announcements work.
- [ ] Invalid proficiency/preference payloads rejected; authenticated users cannot write another user's profile.
- [ ] Save stores proficiency, all preferences and completion; duplicate submissions prevented; failure retains inputs and allows retry.
- [ ] Successful save alone triggers redirect to exactly `/`; no separate completion page.
- [ ] Partner-owned destination and unrelated files unchanged; no redirect loop.
- [ ] Mobile, tablet, desktop and short viewport checks pass; no unintended clipping, overflow or console errors.
- [ ] Existing lint/type checks, relevant tests and production build pass.
- [ ] If P1 preview ships, it reflects every toggle without API calls and remains collapsed initially.

## 13. Open integration checks

The approved V5 interaction and layout decisions are authoritative for onboarding. The actual repository, `DESIGN.md`, authentication strategy, Supabase profile schema/RLS, router, settings editing support and AI response contract have not been verified in this design exercise. Confirm them before implementation. Component names, schema field names, storage shape, proposed fonts and precise motion constants are implementation proposals, not claims about existing code. The prototype's save and completion view were simulated for demonstration only; production must use real persistence and redirect to the partner-owned root route.
