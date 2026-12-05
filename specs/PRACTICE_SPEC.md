# Koto — Writing, Speaking & Settings Subspec

## 1. Objective

Implement Koto's personalized writing practice, speaking practice, and learner settings functionality.

These features must integrate with Koto's shared backend architecture and persistent learner profile, allowing users to actively apply their Japanese knowledge through personalized language production exercises.

## 2. Implementation Ownership

### In Scope

- Writing practice frontend and backend.
- Speaking practice frontend and backend.
- Settings frontend and backend.
- ElevenLabs integration.
- Gemini-powered writing generation and evaluation.
- Integration with the shared learner profile.
- Practice session and performance persistence.

### Out of Scope

The following features are owned by the other developer:

- Translation and DeepL integration.
- Interactive content analysis.
- Vocabulary extraction and saving.
- Vocabulary quizzes.
- Quiz generation and evaluation.

Shared infrastructure, database migrations, and data contracts must be coordinated between both developers.

## 3. Architecture

All practice modalities must consume the same persistent learner profile.

Writing and speaking must not maintain independent copies of user proficiency, preferences, or vocabulary mastery.

```mermaid
flowchart TD
    U[User] --> W[Writing Practice]
    U --> S[Speaking Practice]
    U --> P[Settings]

    W --> B[Next.js Backend]
    S --> B
    P --> B

    B --> L[Learner Context Service]
    L --> DB[(Supabase)]

    B --> G[Gemini]
    B --> E[ElevenLabs]

    G --> F[Practice Feedback]
    E --> F
    F --> B
```

### Technology Stack

- Next.js and TypeScript
- Supabase PostgreSQL and Auth
- Zod
- Gemini
- ElevenLabs
- shadcn/ui
- Tailwind CSS
- Motion

All external API secrets must remain server-side.

## 4. Writing Practice

### Objective

Enable users to improve Japanese written communication through personalized prompts, corrections, and natural expression feedback.

### P0 — Required

- Generate writing prompts appropriate to the user's JLPT level.
- Incorporate previously saved vocabulary when available.
- Display suggested vocabulary for each exercise.
- Provide a Japanese text input area.
- Submit writing for evaluation through Gemini.
- Identify grammatical errors.
- Explain corrections according to the user's explanation preferences.
- Suggest more natural Japanese expressions.
- Display the corrected version of the submission.
- Persist completed practice sessions and assessment results.

### P1 — Enhancements

- Free writing mode.
- Previous writing submission history.
- Regenerate prompts.
- Retry a writing exercise after receiving feedback.
- More detailed writing assessment categories.

### User Flow

```mermaid
flowchart TD
    A[Start Writing Practice] --> B[Retrieve Learner Context]
    B --> C[Generate Writing Prompt]
    C --> D[Display Suggested Vocabulary]
    D --> E[User Writes Response]
    E --> F[Submit Response]
    F --> G[Gemini Evaluation]
    G --> H[Display Structured Feedback]
    H --> I[Persist Practice Results]
```

### Writing Feedback Contract

The evaluation response should contain:

- Original submission.
- Corrected submission.
- Overall feedback.
- Grammar corrections.
- Natural expression suggestions.
- Target vocabulary usage.
- Recommended areas for improvement.

Gemini-generated responses must be validated using Zod before being consumed by the frontend.

### Acceptance Criteria

- A learner can generate and complete a writing exercise.
- Prompts reflect the learner's proficiency.
- Saved vocabulary influences prompt generation when available.
- Feedback is structured and understandable.
- Completed exercises persist across sessions.
- API failures produce recoverable error states.

## 5. Speaking Practice

### Objective

Enable learners to practice spoken Japanese through interactive AI conversations adapted to their proficiency and learning history.

### P0 — Required

- Provide conversation topic selection.
- Initialize an ElevenLabs conversational session.
- Request microphone permissions.
- Enable spoken interaction with the AI.
- Adapt conversation difficulty to the user's JLPT level.
- Provide relevant saved vocabulary as conversational context.
- Display conversation connection status.
- Allow users to start and end conversations.
- Persist basic session metadata.

### Suggested Conversation Scenarios

- Ordering at a restaurant.
- Introducing yourself.
- Shopping.
- Traveling in Japan.
- Casual conversations with friends.

### P1 — Enhancements

- Display conversation transcripts.
- Post-conversation grammar feedback.
- Vocabulary usage summaries.
- Suggested natural expressions.
- Conversation history.
- Custom conversation topics.

### P2 — Deferred

- Detailed pronunciation assessment.
- Phonetic scoring.
- Advanced speech analytics.

### User Flow

```mermaid
sequenceDiagram
    actor User
    participant Frontend
    participant Backend
    participant Supabase
    participant ElevenLabs

    User->>Frontend: Select conversation topic
    Frontend->>Backend: Initialize session
    Backend->>Supabase: Retrieve learner context
    Supabase-->>Backend: Profile and vocabulary
    Backend->>ElevenLabs: Authorize conversation
    Backend-->>Frontend: Session connection details
    Frontend->>ElevenLabs: Connect with learner context
    loop Active conversation
        User->>ElevenLabs: Speak Japanese
        ElevenLabs-->>User: Spoken response
    end
    User->>Frontend: End session
    Frontend->>Backend: Finalize session
    Backend->>Supabase: Persist session metadata
```

### Acceptance Criteria

- Users can establish and terminate a voice conversation.
- The AI responds in Japanese.
- Conversation difficulty reflects the learner's proficiency.
- Saved vocabulary can influence the conversation.
- ElevenLabs API secrets are never exposed to the browser.
- Microphone denial and connection failures are handled gracefully.

## 6. Settings

### Objective

Allow users to manage the persistent learner profile established during onboarding.

### P0 — Required

- Display account information.
- Display current JLPT proficiency.
- Update JLPT proficiency.
- Display existing explanation preferences.
- Update explanation preferences.
- Persist changes to Supabase.
- Display save confirmation and error states.

### P1 — Enhancements

- Preferred AI voice.
- Conversation difficulty override.
- Additional learning preferences.

### P2 — Deferred

- Reset learning progress.
- Advanced account management.

### Data Requirements

Settings must reuse the existing onboarding data model.

Do not create a separate settings table for information already represented in the learner profile.

Changes must be reflected in subsequent writing, speaking, translation, and quiz generation requests.

```mermaid
flowchart LR
    A[Onboarding] --> P[(Learner Profile)]
    B[Settings] <--> P
    P --> W[Writing]
    P --> S[Speaking]
    P --> Q[Quizzes]
    P --> T[Translation]
```

### Acceptance Criteria

- Previously selected onboarding preferences appear in settings.
- Users can update supported preferences.
- Changes persist after refreshing the application.
- Subsequent practice sessions consume the updated preferences.
- Users cannot modify another learner's profile.

## 7. Proposed API Contracts

Endpoint names are provisional and must be aligned with BACKEND_SPEC.md and the existing repository.

| Method | Endpoint | Responsibility |
|---|---|---|
| GET | /api/profile | Retrieve learner profile |
| PATCH | /api/profile | Update learner preferences |
| POST | /api/practice/writing/generate | Generate writing exercise |
| POST | /api/practice/writing/evaluate | Evaluate writing submission |
| POST | /api/practice/speaking/session | Initialize authorized voice session |
| POST | /api/practice/speaking/complete | Finalize speaking session |
| GET | /api/practice/history | Retrieve practice history (P1) |

All applicable endpoints must:

- Authenticate the requesting user.
- Validate inputs using Zod.
- Enforce resource ownership.
- Return consistent response structures.
- Handle external provider failures.
- Avoid exposing sensitive credentials.

## 8. Shared Database Dependencies

Reuse tables defined in BACKEND_SPEC.md.

| Table | Usage |
|---|---|
| profiles | Proficiency and learning preferences |
| vocabulary | Canonical vocabulary information |
| user_vocabulary | Learner-specific vocabulary and mastery |
| practice_sessions | Writing and speaking session metadata |
| practice_attempts | Exercise-level assessment results |

Practice sessions must distinguish between modalities using a practice_type field or the equivalent shared schema.

Writing feedback and speaking session metadata may use validated, modality-specific JSONB structures where appropriate.

Do not modify shared database contracts without coordinating with the other developer.

M3 stores conversation metadata in `production_practice_sessions`, keyed to the
existing `learning_setup` profile. The proposed `practice_sessions` and
`practice_attempts` tables define the vocabulary quiz contract. The learner
context service reads the proposed `user_vocabulary` and `vocabulary` tables
when available and accepts the app's existing browser-saved glossary terms.

## 9. Shared Learner Context Service

Implement or reuse a shared service responsible for constructing the context passed to AI providers.

The context should include:

- Learner proficiency.
- Explanation preferences.
- Relevant saved vocabulary.
- Vocabulary mastery information.
- Practice modality.
- Exercise-specific instructions.

```mermaid
flowchart TD
    A[(Supabase)] --> B[Learner Context Service]
    B --> C[Writing Generator]
    B --> D[Writing Evaluator]
    B --> E[Speaking Conversation]
    B --> F[Quiz Generator]
    B --> G[Content Analysis]
```

Avoid duplicating learner-context retrieval and construction logic across individual features.

If the learner has no saved vocabulary, practice generation must still function using proficiency and preferences.

Vocabulary mastery updates must follow the shared assessment rules. Merely encountering a word does not demonstrate mastery.

## 10. Implementation Milestones

### M1 — Shared Foundation and Settings

- [x] Inspect existing repository and product specifications.
- [x] Confirm shared Supabase schema.
- [x] Confirm authentication and onboarding contracts.
- [x] Implement learner profile retrieval.
- [x] Implement learner profile updates.
- [x] Connect the settings interface.
- [x] Verify persistence.

### M2 — Writing Practice

- [ ] Implement writing practice interface.
- [ ] Implement Gemini prompt generation.
- [ ] Implement writing submission.
- [ ] Define structured evaluation schemas.
- [ ] Implement grammar and natural expression feedback.
- [ ] Persist writing results.
- [ ] Verify personalized prompt generation.

### M3 — Speaking Practice

- [x] Implement topic selection.
- [x] Implement ElevenLabs session authorization.
- [x] Implement microphone and conversation controls.
- [x] Integrate learner context.
- [x] Implement connection and failure states.
- [x] Persist speaking session metadata.
- [ ] Verify end-to-end voice interaction.

### M4 — Integration and Verification

- [ ] Verify compatibility with partner's vocabulary functionality.
- [ ] Verify settings changes affect generated exercises.
- [ ] Test empty vocabulary and new-user states.
- [ ] Verify authentication and ownership enforcement.
- [ ] Test external API failures.
- [ ] Run lint, type checks, and production build.
- [ ] Verify deployed application.

## 11. Engineering Constraints

- Preserve the existing onboarding implementation.
- Follow the established Koto design system.
- Reuse existing UI components where possible.
- Do not modify unrelated partner-owned features.
- Do not duplicate shared services.
- Keep credentials server-side.
- Use database migrations for schema changes.
- Prioritize functional P0 implementations over P1 and P2 enhancements.
- Avoid introducing unnecessary infrastructure during the hackathon.
- Document assumptions and deviations from the specification.

## 12. Definition of Done

The implementation is complete when:

- Users can manage their persistent learner preferences.
- Users can complete personalized Japanese writing exercises.
- Users can receive structured writing feedback.
- Users can participate in spoken Japanese conversations.
- Writing and speaking consume the shared learner profile.
- Practice results and session metadata persist in Supabase.
- Authentication and authorization are enforced.
- Existing onboarding and partner-owned features remain functional.
- The application builds successfully and works in the deployed environment.

## 13. Expected Demo Scenario

1. A learner completes onboarding and selects their JLPT level.
2. The learner encounters and saves unfamiliar vocabulary through the translation functionality.
3. The learner starts a personalized writing exercise incorporating that vocabulary.
4. Koto evaluates the learner's writing and provides feedback.
5. The learner starts a spoken Japanese conversation incorporating relevant vocabulary.
6. The learner updates their preferences in settings.
7. Subsequent exercises reflect the updated learner profile.

This demonstrates Koto's unified adaptive learning architecture across multiple language practice modalities.
