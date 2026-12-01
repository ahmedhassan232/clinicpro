import React from 'react';
import { Redirect } from 'expo-router';
import { Loading, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth';

export default function Index(): React.JSX.Element {
  const { ready, authenticated } = useAuth();
  if (!ready) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  return <Redirect href={authenticated ? '/(tabs)' : '/login'} />;
}
