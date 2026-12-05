import { z } from 'zod';

const topic = z.enum(['restaurant', 'introductions', 'shopping', 'travel', 'friends', 'library', 'park']);

export type SpeakingTopic = z.infer<typeof topic>;

export const speakingTopics: Record<SpeakingTopic, string> = {
  restaurant: 'Ordering at a restaurant',
  introductions: 'Introducing yourself',
  shopping: 'Shopping',
  travel: 'Traveling in Japan',
  friends: 'Catching up with a friend',
  library: 'At the library',
  park: 'A walk in the park',
};

export const startSpeakingSchema = z.strictObject({
  topic,
  mode: z.enum(['voice', 'text']).default('voice'),
  savedTerms: z.array(z.string().trim().min(1).max(80)).max(40).optional(),
});

export type SpeakingMode = z.infer<typeof startSpeakingSchema>['mode'];

export const completeSpeakingSchema = z.strictObject({ sessionId: z.uuid() });

const sessionAuthorization = {
  sessionId: z.uuid(),
  dynamicVariables: z.object({
    koto_topic: z.string(),
    koto_jlpt_level: z.string(),
    koto_vocabulary: z.string(),
    koto_preferences: z.string(),
  }),
};

export const speakingAuthorizationSchema = z.discriminatedUnion('mode', [
  z.object({ ...sessionAuthorization, mode: z.literal('voice'), conversationToken: z.string().min(1) }),
  z.object({ ...sessionAuthorization, mode: z.literal('text'), signedUrl: z.string().regex(/^wss:\/\//u) }),
]);
