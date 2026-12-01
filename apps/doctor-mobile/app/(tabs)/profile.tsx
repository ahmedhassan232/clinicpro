import React from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Screen, Subtitle, Title, colors } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';

export default function ProfileScreen(): React.JSX.Element {
  const { locale, toggle } = useLocale();
  const { me, signOut } = useAuth();

  return (
    <Screen>
      <Title>{t(locale, 'tabs.profile')}</Title>
      <Subtitle>{me?.user.fullName ?? ''}</Subtitle>

      <Card>
        <Text style={{ color: colors.muted, marginBottom: 4 }}>{me?.user.email ?? ''}</Text>
        <Text style={{ color: colors.ink }}>
          {me?.tenant?.roles.map((role) => role).join(' · ') ?? '—'}
        </Text>
        {me?.doctor ? <Text style={{ color: colors.brand, marginTop: 6 }}>{me.doctor.fullName}</Text> : null}
      </Card>

      <Text style={{ color: colors.muted, fontSize: 12, marginBottom: 12 }}>{t(locale, 'common.medicalDisclaimer')}</Text>

      <Button label={`${locale === 'ar' ? 'اللغة' : 'Language'}: ${locale === 'ar' ? 'العربية' : 'English'}`} variant="secondary" onPress={toggle} />
      <Button
        label={t(locale, 'auth.logout')}
        variant="danger"
        onPress={() => {
          void signOut().then(() => router.replace('/login'));
        }}
      />
    </Screen>
  );
}
