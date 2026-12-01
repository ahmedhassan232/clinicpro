import React from 'react';
import { Tabs } from 'expo-router';
import { colors } from '@/components/ui';
import { t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';

export default function TabsLayout(): React.JSX.Element {
  const { locale } = useLocale();
  return (
    <Tabs screenOptions={{ tabBarActiveTintColor: colors.brand, headerTitleAlign: 'center' }}>
      <Tabs.Screen name="index" options={{ title: t(locale, 'tabs.today') }} />
      <Tabs.Screen name="queue" options={{ title: t(locale, 'tabs.queue') }} />
      <Tabs.Screen name="profile" options={{ title: t(locale, 'tabs.profile') }} />
    </Tabs>
  );
}
