import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Link, router } from 'expo-router';
import { Button, Card, ErrorText, Field, Screen, Subtitle, Title, colors } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import { ApiError } from '@/lib/api';

export default function LoginScreen(): React.JSX.Element {
  const { locale } = useLocale();
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      await signIn(email.trim(), password);
      router.replace('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Title>{t(locale, 'appName')}</Title>
          <Subtitle>{locale === 'ar' ? 'تطبيق المريض — تابع مواعيدك ووصفاتك' : 'Patient app — your appointments and prescriptions'}</Subtitle>

          <Card>
            <ErrorText message={error} />
            <Field
              label={t(locale, 'auth.email')}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              textContentType="emailAddress"
            />
            <Field label={t(locale, 'auth.password')} value={password} onChangeText={setPassword} secureTextEntry />
            <Button label={t(locale, 'auth.login')} onPress={() => void submit()} loading={busy} />
          </Card>

          <Link href="/register" style={{ alignSelf: 'center', marginTop: 12 }}>
            <Text style={{ color: colors.brand, fontWeight: '600' }}>{t(locale, 'auth.register')}</Text>
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
