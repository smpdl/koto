# Koto — Product Specification

## Product Vision

Koto is an adaptive Japanese language learning platform that transforms authentic Japanese content into interactive learning experiences and personalized practice sessions.

## Problem Statement

Japanese language learners face three interconnected problems:

- Authentic Japanese content is difficult to understand without repeatedly consulting dictionaries and translation tools.
- Learning resources rarely adapt to the vocabulary and grammar an individual already knows.
- Opportunities to practice natural Japanese conversation are limited.

Koto addresses these problems through a unified learning experience that maintains an evolving understanding of the learner.

## Core Features

### 1. Interactive Learning Chat

A familiar AI chat interface where users can:

- Paste Japanese transcripts, sentences, vocabulary, or individual kanji.
- Ask natural-language questions about the submitted content.
- Request specific output formats or multiple formats.
- Receive a default interactive analysis when no instructions are provided.
- Click Japanese words to inspect their contextual meaning, reading, and kanji breakdown.
- Save unfamiliar vocabulary to their personal learning history.

### 2. Learner Profile

Maintain a persistent representation of the user's Japanese proficiency.

- Initial self-reported JLPT proficiency level.
- Known and newly encountered vocabulary.
- Vocabulary mastery and practice history.
- User preferences and learning settings.
- Adaptive difficulty based on learning progress.

### 3. Vocabulary Practice

Generate personalized practice sessions using the learner's existing vocabulary and proficiency.

- Review previously encountered vocabulary.
- Test meanings and readings.
- Practice vocabulary in contextual sentences.
- Update mastery based on performance.
- Introduce appropriate new vocabulary.

### 4. Speaking Practice

Provide interactive Japanese conversations using ElevenLabs.

- Real-time spoken Japanese interaction.
- Conversations adapted to the user's proficiency.
- Incorporation of previously learned vocabulary.
- Topic-based conversation practice.
- Post-conversation feedback, if time permits.

## Core Learning Loop

Import → Understand → Save → Practice → Assess → Adapt

Every learning interaction should contribute to a more personalized future learning experience.

## Technology Stack

- Framework: Next.js with TypeScript
- UI: shadcn/ui
- Styling: Tailwind CSS
- Animation: Motion
- Deployment: Vercel 
- Translator API: DeepL
- Voice interaction: ElevenLabs
- Database: Supabase
- Schema Validation: Zod
- LLM provider: Gemini

## Non-Goals for the Hackathon

- Comprehensive language proficiency certification.
- Complex spaced repetition algorithms.
- Full-scale social networking.
- Native mobile applications.
- Production-scale infrastructure.
- Extensive gamification.