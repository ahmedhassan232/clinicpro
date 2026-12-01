import React from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, Screen, Subtitle, Title, colors } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';

export default function ProfileScreen(): React.JSX.Element {
  const { locale, toggle } = useLocale();
  const { profile, signOut } = useAuth();

  return (
    <Screen>
      <Title>{t(locale, 'profile.title')}</Title>
      <Subtitle>{profile?.fullName ?? ''}</Subtitle>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ color: colors.muted }}>{t(locale, 'profile.mrn')}</Text>
          <Text style={{ color: colors.ink, fontWeight: '600' }}>{profile?.mrn ?? '-'}</Text>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text style={{ color: colors.muted }}>{t(locale, 'profile.clinic')}</Text>
          <Text style={{ color: colors.ink, fontWeight: '600' }}>
            {profile ? (locale === 'ar' ? profile.clinic.nameAr ?? profile.clinic.name : profile.clinic.name) : '-'}
          </Text>
        </View>
      </Card>

      <Button label={`${t(locale, 'profile.language')}: ${locale === 'ar' ? 'العربية' : 'English'}`} variant="secondary" onPress={toggle} />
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
