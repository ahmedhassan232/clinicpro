import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { Link, router } from 'expo-router';
import { Button, Card, ErrorText, Field, Screen, Subtitle, Title, colors } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import { ApiError } from '@/lib/api';

export default function RegisterScreen(): React.JSX.Element {
  const { locale } = useLocale();
  const { register } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (): Promise<void> => {
    setError(null);
    setBusy(true);
    try {
      await register({ fullName: fullName.trim(), email: email.trim(), phone: phone.trim(), password });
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
          <Title>{t(locale, 'auth.register')}</Title>
          <Subtitle>{locale === 'ar' ? 'أنشئ حسابًا لعرض بياناتك الطبية لدى عيادتك' : 'Create an account to access your clinic records'}</Subtitle>

          <Card>
            <ErrorText message={error} />
            <Field label={t(locale, 'auth.fullName')} value={fullName} onChangeText={setFullName} />
            <Field label={t(locale, 'auth.email')} value={email} onChangeText={setEmail} keyboardType="email-address" />
            <Field
              label={t(locale, 'auth.phone')}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholder="01xxxxxxxxx"
            />
            <Field label={t(locale, 'auth.password')} value={password} onChangeText={setPassword} secureTextEntry />
            <Button label={t(locale, 'auth.register')} onPress={() => void submit()} loading={busy} />
          </Card>

          <Link href="/login" style={{ alignSelf: 'center', marginTop: 12 }}>
            <Text style={{ color: colors.brand, fontWeight: '600' }}>{t(locale, 'auth.haveAccount')}</Text>
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
