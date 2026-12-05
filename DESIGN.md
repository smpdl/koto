# Koto (言) — Design System

*Beyond translation.* A practical starting point for a Japanese language-learning hackathon project.

## Direction and decision status

**Confirmed direction:** a Duolingo-inspired, pastel matcha aesthetic. Koto should make learning Japanese feel approachable, playful, and interactive while retaining its own calm identity.

**Proposed implementation defaults:** the palette values, fonts, component examples, dimensions, motion, and feature applications below consolidate the earlier design-system response and add practical guidance. They are starting points for the team to test and adjust, not independently confirmed decisions. The component examples are illustrative; no specific screen layout is implied.

**Inspiration:** Use the screenshots inside the inspirations/ folder as visual references when implementing Koto.

## Color

Use warm cream for the main canvas, matcha for primary actions, and deep forest for readable foregrounds. Reserve the other pastels for distinct learning states and accents; avoid turning every surface into a different color.

| Color | Hex | Suggested use |
| --- | --- | --- |
| Matcha | `#B8D8BA` | Primary controls, selected surfaces |
| Cream | `#FAF9F2` | Page background and light surfaces |
| Sencha | `#DCE9B5` | Learning highlights, gentle emphasis |
| Peach | `#F4D6B8` | Warm accents and feedback surfaces |
| Morning Sky | `#C4D9ED` | Conversation and informational accents |
| Deep Forest | `#34483B` | Primary text, icons, strong outlines |
| Roasted Matcha | `#8DB591` | Button edge, decorative borders |

Pastels are primarily surfaces, not small text colors. Check actual foreground/background combinations for contrast: aim for at least 4.5:1 for normal text, 3:1 for large text, and 3:1 for essential control boundaries and focus indicators against adjacent colors. Add a darker border or outline where a pastel edge lacks contrast. Color must not be the only way to convey meaning.

## Typography

- **English and interface:** [Nunito on Google Fonts](https://fonts.google.com/specimen/Nunito) — rounded and friendly. Use 400–600 for body text and 700–800 for headings and controls.
- **Japanese:** [Noto Sans JP on Google Fonts](https://fonts.google.com/specimen/Noto+Sans+JP) — clear Japanese glyphs. Use it for Japanese passages and as a fallback in mixed-language text.
- Start with 16px body text and roughly 1.5 line height; give Japanese transcript text room to breathe. Use a modest scale such as 14px labels, 16px body, 20px section headings, and 28–32px page headings.
- Mark Japanese passages with `lang="ja"` and English passages with `lang="en"` where appropriate. Avoid tiny furigana; let users enlarge text without clipping or loss of functionality.

## Components

| Component | Proposed style and behavior |
| --- | --- |
| Primary button | Matcha fill, deep forest text, 12–16px radius, and a solid 4px roasted-matcha bottom shadow. Use a clear action label. |
| Secondary button | Cream fill, visible deep forest outline, deep forest text, and matching radius. |
| Card | Cream or another restrained pastel surface, 16–24px radius, generous padding, and a subtle contrasting border when needed. |
| Input | Light surface, readable label above the field, strong boundary, visible focus ring, and text-based error message. Do not rely on placeholder text as the label. |
| Feedback and progress | Pair a short descriptive label with an icon or progress indicator. Celebrate completion gently without blocking the next action. |
| Chips and tags | Rounded, compact labels for vocabulary and status. Interactive chips need a clear selected state and accessible name. |

For a tactile primary button, move it down 2–4px on press while reducing its solid shadow by the same amount; the resting size and position of neighboring elements should stay stable. Provide hover, focus-visible, active, and disabled states. Disabled controls should remain legible and explain any prerequisite nearby when useful.

## Spacing and layout

Use a 4px base scale: 4, 8, 12, 16, 24, 32, and 48px. Start with 16–24px card padding, 8–12px between related elements, and 24–32px between sections. Keep screens spacious and uncluttered, with one obvious primary action per context. Use responsive widths, allow text to wrap, and keep transcript and conversation controls usable on narrow screens.

## Motion and interaction

Use soft spring-like motion for small feedback moments: button presses, card reveals, and progress changes. A short 150–250ms eased transition is a useful CSS baseline; tune actual spring behavior if an animation library is already in the project. Motion should be subtle, quick, and never required to understand a state. Respect `prefers-reduced-motion` by removing nonessential movement and using immediate state changes.

Use semantic buttons and form controls, logical keyboard order, and visible focus. Give icon-only controls accessible names. Aim for targets of at least 44 × 44 CSS pixels where practical. Announce important asynchronous state changes without repeatedly interrupting screen-reader users, and keep text, icons, and borders legible across interaction states.

## Feature application

### Interactive Japanese transcript and kanji

- Present Japanese text as the primary content, with comfortable line spacing and optional translation or reading support. Preserve natural reading order and avoid breaking Japanese text into inaccessible individual characters.
- Make selectable words or kanji recognizable as interactive through an underline, outline, or other non-color cue. Support keyboard activation and a visible focus state.
- Open an accessible detail panel or popover with the selected term, reading, meaning, and an example when available. Give it a clear close action, manage focus, and return focus to the trigger on close. On small screens, a full-width panel can be easier to use.
- Use matcha or sencha to highlight the active selection, supported by a border or other non-color indicator. Optional furigana and translations should be user-controlled and not obscure the original text.
- Provide loading, empty, and error states in plain language; keep the original transcript available if lookup fails.

### AI voice conversation

- Give the microphone action a prominent, labeled control and show explicit states such as **Ready**, **Listening**, **Processing**, **Speaking**, and **Error** using text and iconography as well as color.
- Request microphone access in context, explain why it is needed, and provide a usable text input when access is denied or voice is unavailable. Offer an obvious stop control while recording or playback is active.
- Display a readable conversation transcript with clear learner and AI labels. Make playback controls keyboard accessible and avoid relying on animated waveforms to communicate status.
- Use restrained Morning Sky accents for conversation surfaces, matcha for the primary action, and concise, encouraging feedback. Make loading and connection failures visible and offer a retry where appropriate.

## CSS starter tokens

These are proposed defaults. Put them in the app's global stylesheet and adjust after checking real screens and contrast.

```css
:root {
  --matcha: #B8D8BA;
  --cream: #FAF9F2;
  --sencha: #DCE9B5;
  --peach: #F4D6B8;
  --morning-sky: #C4D9ED;
  --deep-forest: #34483B;
  --roasted-matcha: #8DB591;

  --color-background: var(--cream);
  --color-text: var(--deep-forest);
  --color-primary: var(--matcha);
  --font-primary: "Nunito", "Noto Sans JP", sans-serif;
  --font-japanese: "Noto Sans JP", sans-serif;

  --radius-button: 14px;
  --radius-card: 20px;
  --shadow-button: 0 4px 0 var(--roasted-matcha);
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-6: 24px;
  --space-8: 32px;
  --space-12: 48px;
  --motion-fast: 150ms;
  --motion-default: 220ms;
  --ease-soft: cubic-bezier(0.2, 0.8, 0.2, 1);
}

:focus-visible {
  outline: 3px solid var(--deep-forest);
  outline-offset: 3px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

For a Next.js/Vercel hackathon, load the two fonts using the team's existing font setup, add these variables to global CSS, and build a small shared set of buttons, cards, inputs, and status indicators before styling individual screens. Validate the actual UI with keyboard navigation, reduced motion, zoom, narrow screens, and contrast checks; the tokens alone do not guarantee accessibility.
