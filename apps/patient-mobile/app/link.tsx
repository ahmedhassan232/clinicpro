import React, { useState } from 'react';
import { router } from 'expo-router';
import { Button, Card, ErrorText, Field, Screen, Subtitle, Title } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import { ApiError } from '@/lib/api';

export default function LinkScreen(): React.JSX.Element {
  const { locale } = useLocale();
  const { linkRecord, signOut } = useAuth();
  const [mrn, setMrn] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      await linkRecord(mrn.trim().toUpperCase(), phone.trim());
      router.replace('/(tabs)');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Title>{t(locale, 'link.title')}</Title>
      <Subtitle>{t(locale, 'link.subtitle')}</Subtitle>
      <Card>
        <ErrorText message={error} />
        <Field label={t(locale, 'link.mrn')} value={mrn} onChangeText={setMrn} placeholder="MRN-000123" />
        <Field label={t(locale, 'auth.phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="01xxxxxxxxx" />
        <Button label={t(locale, 'link.cta')} onPress={() => void submit()} loading={busy} />
        <Button label={t(locale, 'auth.logout')} onPress={() => void signOut()} variant="secondary" />
      </Card>
    </Screen>
  );
}
