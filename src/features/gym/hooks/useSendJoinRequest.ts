import { useMutation, type UseMutationResult, useQueryClient } from '@tanstack/react-query';

import { joinRequestApi } from '../fetchers/joinRequest.fetchers';
import { joinRequestKeys } from '../fetchers/joinRequest.keys';
import type { JoinCodes } from '../schemas/joinGym.schema';
import type { SendReply } from '../types/joinRequest.types';
import { useMembershipCard } from './useMembershipCard';

/** Sends the codes. Once they are accepted, the card flies off, and then the next page opens. */
export function useSendJoinRequest(): UseMutationResult<SendReply, Error, JoinCodes> {
  const queryClient = useQueryClient();
  const { motion, setTryingAgain } = useMembershipCard();

  return useMutation({
    mutationFn: async (codes) => {
      const reply = await joinRequestApi.send(codes);
      if (reply.status === 'accepted') await motion.flyAway();
      return reply;
    },
    onSuccess: (reply) => {
      if (reply.status === 'refused') return;
      queryClient.setQueryData(joinRequestKeys.current, reply.request);
      setTryingAgain(false);
    },
  });
}
