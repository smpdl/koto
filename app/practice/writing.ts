import { z } from 'zod';

const text = z.string().trim().min(1).max(3000);
export const exerciseSchema = z.object({ prompt: text, suggestedVocabulary: z.array(z.string().trim().min(1).max(100)).max(12) });
export const feedbackSchema = z.object({
  correctedSubmission: text,
  overallFeedback: text,
  grammarCorrections: z.array(z.object({ original: text, correction: text, explanation: text })).max(20),
  naturalExpressions: z.array(z.object({ original: text, suggestion: text, explanation: text })).max(20),
  vocabularyUsage: z.array(z.object({ term: text, feedback: text })).max(12),
  improvements: z.array(text).max(10),
});
export const generateWritingSchema = z.strictObject({});
export const evaluateWritingSchema = z.strictObject({ exercise: exerciseSchema, submission: text });
export type Exercise = z.infer<typeof exerciseSchema>;
export type Feedback = z.infer<typeof feedbackSchema>;
