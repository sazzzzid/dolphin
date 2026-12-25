import { useLocalSearchParams } from 'expo-router';
import { z } from 'zod';

const linkParamsSchema = z.object({ token: z.string().min(1) });

/** The token from an email link, or `null` when the link is incomplete. */
export function useLinkToken(): string | null {
  return linkParamsSchema.safeParse(useLocalSearchParams()).data?.token ?? null;
}
