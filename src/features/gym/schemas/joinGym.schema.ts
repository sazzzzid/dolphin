import { z } from 'zod';

/**
 * Mirrors `fitmyfeat-backend`, which numbers gyms and members from 0001 to 9999. It writes a member
 * code as "MEM-0163". The prefix is optional here, because it is the same for everyone.
 */
const GYM_CODE_PATTERN = /^(?!0000)\d{4}$/;
const MEMBER_CODE_PATTERN = /^(?:MEM[-\s]?)?(?!0000)\d{4}$/i;

export const joinGymFormSchema = z.object({
  gymCode: z.string().trim().regex(GYM_CODE_PATTERN, 'Enter the 4-digit gym code, like 0427.'),
  memberCode: z
    .string()
    .trim()
    .regex(MEMBER_CODE_PATTERN, 'Enter the full MEM code, like MEM-0163.'),
});

export type JoinGymFormInput = z.input<typeof joinGymFormSchema>;
