import React from 'react';
import { Redirect } from 'expo-router';
import { Loading, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';

/** Entry gate: unauthenticated → login, authenticated without a linked record → link, else tabs. */
export default function Index(): React.JSX.Element {
  const { ready, session, profile } = useAuth();

  if (!ready) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  if (!session) return <Redirect href="/login" />;
  if (!profile) return <Redirect href="/link" />;
  return <Redirect href="/(tabs)" />;
}
