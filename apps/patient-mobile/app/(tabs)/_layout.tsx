import React from 'react';
import { Tabs } from 'expo-router';
import { colors } from '@/components/ui';
import { useLocale } from '@/lib/locale';
import { t } from '@/lib/i18n';

export default function TabsLayout(): React.JSX.Element {
  const { locale } = useLocale();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.brand,
        headerTitleAlign: 'center',
      }}
    >
      <Tabs.Screen name="index" options={{ title: t(locale, 'appointments.title') }} />
      <Tabs.Screen name="prescriptions" options={{ title: t(locale, 'prescriptions.title') }} />
      <Tabs.Screen name="invoices" options={{ title: t(locale, 'invoices.title') }} />
      <Tabs.Screen name="profile" options={{ title: t(locale, 'profile.title') }} />
    </Tabs>
  );
}
