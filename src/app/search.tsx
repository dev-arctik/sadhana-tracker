// src/app/search.tsx
// Finds people by name. The keyboard opens by itself, and the results change while the person types.
// Opened from "Change my counsellor" it leads to the only page where a second counsellor can be asked.
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ProgressBar, Text, TextInput, useTheme } from 'react-native-paper';

import { people } from '@/features/account/account';
import { ROLES } from '@/features/account/role-cards';
import { TroubleState } from '@/features/people/link-page';
import { LEAST_LETTERS, MOST_FOUND } from '@/features/people/people-store';
import { PersonRow } from '@/features/people/person-row';
import { SEARCH_LABEL } from '@/features/people/search-field';
import type { Person } from '@/features/people/types';
import { usePeople, useSortedLinks } from '@/features/people/use-people';
import { NO_INTERNET, sayDays } from '@/features/people/words';
import { needsServer } from '@/features/update/must-update';
import { EmptyState } from '@/ui/empty-state';
import { Page } from '@/ui/page';
import { openScreen } from '@/ui/tap-guard';
import { fieldOutline, SIDE, space } from '@/ui/theme';

function SearchScreen() {
  const { colors } = useTheme();
  const { change } = useLocalSearchParams<{ change?: string }>();
  const [text, setText] = useState('');
  const { busy, found, trouble } = usePeople().search;
  const { counsellor, mentors, devotees } = useSortedLinks();
  const quiet = { color: colors.onSurfaceVariant };

  // Other people's names do not stay longer than the page.
  useEffect(() => () => people?.search(''), []);

  function type(next: string) {
    setText(next);
    people?.search(next);
  }

  function open(person: Person) {
    const guide = [counsellor, ...mentors].find((link) => link?.person.id === person.id);
    const devotee = devotees.find((link) => link.person.id === person.id);
    if (guide) return openScreen({ pathname: '/guide/[id]', params: { id: guide.id, ...(change && { change }) } });
    // Somebody I guide can still be the one I look for.
    if (devotee && !change) return openScreen({ pathname: '/devotee/[id]', params: { id: devotee.id } });
    people?.remember(person);
    openScreen({ pathname: '/person/[id]', params: { id: person.id, ...(change && { change }) } });
  }

  const showsStreak = found?.people.some(({ streak }) => Boolean(streak));

  return (
    <Page
      fullWidth
      header={
        <View style={styles.field}>
          {/* 0 takes away the library's own limit, so typed text grows with the phone's text size like everything else. */}
          <TextInput
            mode="outlined"
            dense
            autoFocus
            autoCorrect={false}
            autoCapitalize="words"
            returnKeyType="search"
            maxFontSizeMultiplier={0}
            accessibilityLabel={SEARCH_LABEL}
            placeholder={SEARCH_LABEL}
            value={text}
            onChangeText={type}
            outlineStyle={fieldOutline}
            right={text ? <TextInput.Icon icon="close" accessibilityLabel="Clear the search" onPress={() => type('')} /> : undefined}
          />
        </View>
      }>
      <ProgressBar indeterminate visible={busy} style={styles.line} />
      {change && counsellor && <Text variant="bodyLarge" style={[styles.words, quiet]}>{`${counsellor.person.name} stays until the new one accepts.`}</Text>}
      {!found && !busy && !trouble && <Text variant="bodyLarge" style={[styles.words, quiet]}>{`Type at least ${LEAST_LETTERS} letters of the name.`}</Text>}
      {trouble && <TroubleState trouble={trouble} text={NO_INTERNET.find} onRetry={() => people?.search(text)} />}
      {found?.people.map((person) => (
        <PersonRow
          key={person.id}
          person={person}
          locked={person.role === null}
          lines={person.role ? [[ROLES[person.role].name, person.templeOrCity].filter(Boolean).join(', ')] : ['Hidden profile']}
          streak={person.streak ? sayDays(person.streak) : null}
          onPress={() => open(person)}
        />
      ))}
      {showsStreak && <Text variant="bodyMedium" style={[styles.words, quiet]}>The days show the mala streak.</Text>}
      {found?.people.length === MOST_FOUND && <Text variant="bodyMedium" style={[styles.words, quiet]}>{`Only the first ${MOST_FOUND} people are shown. Type more of the name.`}</Text>}
      {found?.people.length === 0 && (
        <EmptyState icon="account-search-outline" title={`Nobody found for “${found.text}”`} text="Check the spelling, or type only the first letters. The person must also have the app. Ask them which name they use there." />
      )}
    </Page>
  );
}

export default needsServer(SearchScreen);

const styles = StyleSheet.create({
  field: { paddingRight: space.m },
  line: { marginHorizontal: SIDE },
  words: { paddingHorizontal: SIDE, paddingVertical: space.s },
});
