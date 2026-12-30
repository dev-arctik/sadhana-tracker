// src/features/comments/own-comments.tsx
// The comments on one of my own days, right after the rounds: one box for each guide, and a reply where the guide has written first.
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text, useTheme } from 'react-native-paper';

import { others } from '@/features/account/account';
import { OFFER } from '@/features/people/people-store';
import { PersonPhoto } from '@/features/people/person-photo';
import { nameOf } from '@/features/people/rules';
import { useFresh } from '@/features/people/use-fresh';
import { usePeople } from '@/features/people/use-people';
import { sayTrouble } from '@/features/people/words';
import { AppButton } from '@/ui/app-button';
import { Notice } from '@/ui/notice';
import { radius, SIDE, space } from '@/ui/theme';

import { CommentField } from './comment-field';
import { CommentLines } from './comment-lines';
import { dayKey } from './comments-store';
import { type Conversation, toConversations } from './rules';
import type { HoldPage } from './unsent';
import { useComments, useNewHere } from './use-comments';
import { sayOnlyYou } from './words';

type BoxProps = { conversation: Conversation; owner: string; day: string; fresh: ReadonlySet<string>; hold?: HoldPage };

function ConversationBox({ conversation: { guide, name, comments, hasNew, isLinked, canReply }, owner, day, fresh, hold }: BoxProps) {
  const { colors } = useTheme();
  const [replying, setReplying] = useState(false);
  const color = hasNew ? colors.onPrimaryContainer : colors.onSurface;

  return (
    <View style={[styles.box, { backgroundColor: hasNew ? colors.primaryContainer : colors.elevation.level2 }]}>
      <View style={styles.top}>
        <PersonPhoto person={{ id: guide, name }} size={40} />
        <View style={styles.words}>
          <Text variant="titleMedium" accessibilityRole="header" style={{ color }}>{name}</Text>
          <Text variant="bodyMedium" style={{ color }}>{sayOnlyYou(name, isLinked)}</Text>
        </View>
      </View>
      <CommentLines comments={comments} name={name} fresh={fresh} color={color} />
      {/* An open field stays when the link ends, so nothing that was typed is lost and the reason can be read. */}
      {replying && <CommentField label="Write a reply" to={{ owner, day, guide }} autoFocus hold={hold} onSent={() => setReplying(false)} />}
      {!replying && canReply && <AppButton label={`Reply to ${name}`} onPress={() => setReplying(true)} style={styles.reply} />}
    </View>
  );
}

// silent: Today says nothing when there is no internet. hold keeps the page open while a reply is not sent.
export function OwnComments({ day, silent, hold }: { day: string; silent?: boolean; hold?: HoldPage }) {
  const { account, days } = useComments();
  const people = usePeople();
  const load = useCallback(async () => (account && others ? others.loadOwnDay(account, day) : null), [account, day]);
  const { trouble, retry } = useFresh(load);
  const comments = account ? days[dayKey(account, day)] : undefined;
  const fresh = useNewHere(comments ?? []);

  if (!account) return null;
  if (!comments) {
    // Whoever never had a guide or a request has no comments to miss.
    const mayHaveSome = people.closed.has(OFFER) && people.links?.length !== 0;
    return trouble && mayHaveSome && !silent ? <Notice text={trouble === 'offline' ? 'Comments need internet.' : sayTrouble(trouble)} action={{ label: 'Try again', onPress: retry }} /> : null;
  }

  const conversations = toConversations(comments, fresh, people.links, (person) => nameOf(people, person));
  if (conversations.length === 0) return null;
  return (
    <View style={styles.all}>
      <Text variant="titleMedium" accessibilityRole="header">Comments</Text>
      {conversations.map((conversation) => (
        <ConversationBox key={conversation.guide} conversation={conversation} owner={account} day={day} fresh={fresh} hold={hold} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  all: { paddingHorizontal: SIDE, gap: space.s },
  box: { borderRadius: radius.large, padding: space.l, gap: space.m },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  words: { flex: 1 },
  // Takes back its own space, so its words start on the line of the others.
  reply: { alignSelf: 'flex-start', marginLeft: -space.m, marginVertical: -space.s },
});
