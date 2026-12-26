import type { ReactElement } from 'react';
import { StyleSheet, View } from 'react-native';

import { useTranslation } from 'react-i18next';

import { Text } from '@/shared/components/ui';
import { Image } from '@/shared/theme/interop';

import { MEMBER_CODE_PREFIX } from '../constants';
import { useMembershipCard } from '../hooks/useMembershipCard';
import type { JoinStep } from '../services/joinRequest.service';
import { CardCode } from './CardCode';
import { CardFace } from './CardFace';
import { CardHolderRow } from './CardHolderRow';
import { CardPlate } from './CardPlate';
import { CardShine } from './CardShine';
import { CardTag } from './CardTag';

const TAG_KEY = {
  codes: null,
  waiting: 'card.tag.waiting',
  approved: 'card.tag.approved',
  rejected: 'card.tag.rejected',
} as const satisfies Record<JoinStep['step'], string | null>;

export function CardFront(): ReactElement {
  const { t } = useTranslation(['gym']);
  const { motion, holder, draft, showsDraft, problem, joinStep, isJustApproved } =
    useMembershipCard();
  const request = joinStep && joinStep.step !== 'codes' ? joinStep.request : null;
  // After the approval it still says "Waiting", until the stamp comes down.
  const step = isJustApproved && !motion.hasStamped ? 'waiting' : (joinStep?.step ?? 'codes');
  const isMember = step === 'approved';
  const tagKey = TAG_KEY[step];
  const { gymCode, memberCode } = request ?? draft;
  const isEditable = request === null;
  const gymName = request?.gymName ?? (showsDraft ? null : t('card.noGym'));

  return (
    <CardFace isMember={isMember}>
      <CardPlate />
      <Image source={require('@assets/images/logo.png')} contentFit="contain" style={styles.logo} />
      {gymName ? (
        <Text
          numberOfLines={1}
          allowFontScaling={false}
          style={styles.gymName}
          className="font-heading font-bold"
        >
          {gymName}
        </Text>
      ) : null}
      {request || showsDraft ? (
        <View style={styles.codes} className="flex-row justify-between">
          <CardCode
            label={t('code.gym')}
            code={gymCode}
            isEditable={isEditable}
            isActive={draft.activeField === 'gymCode'}
            isWrong={problem?.fields.includes('gymCode') ?? false}
          />
          <CardCode
            label={t('code.member')}
            prefix={MEMBER_CODE_PREFIX}
            code={memberCode}
            isEditable={isEditable}
            isActive={draft.activeField === 'memberCode'}
            isWrong={problem?.fields.includes('memberCode') ?? false}
          />
        </View>
      ) : null}
      {holder.name ? <CardHolderRow {...holder} /> : null}
      {tagKey ? (
        <CardTag
          title={t(tagKey)}
          isMember={isMember}
          isStamped={isMember && motion.isCelebrating}
        />
      ) : null}
      <CardShine progress={motion.values.shine} />
    </CardFace>
  );
}

const styles = StyleSheet.create({
  logo: { position: 'absolute', left: 14, top: 10, width: 92, height: 50 },
  gymName: {
    position: 'absolute',
    left: 18,
    right: 18,
    top: 64,
    fontSize: 25,
    lineHeight: 31,
  },
  codes: { position: 'absolute', left: 18, right: 18, top: 100 },
});
