import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, ErrorText, Field, Screen, Subtitle, Title, colors } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import { useAuth } from '@/lib/auth';

interface Line {
  medicationName: string;
  dosage: string;
  frequency: string;
  duration: string;
}

const EMPTY_LINE: Line = { medicationName: '', dosage: '', frequency: '', duration: '' };

/** Doctor-authored prescription. No default doses are pre-filled by the system. */
export default function NewPrescriptionScreen(): React.JSX.Element {
  const { patientId } = useLocalSearchParams<{ patientId: string }>();
  const { locale } = useLocale();
  const { me } = useAuth();
  const [lines, setLines] = useState<Line[]>([EMPTY_LINE]);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const updateLine = (index: number, patch: Partial<Line>): void => {
    setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  };

  const save = async (): Promise<void> => {
    const items = lines
      .filter((line) => line.medicationName.trim().length > 0)
      .map((line) => ({
        medicationName: line.medicationName.trim(),
        ...(line.dosage.trim() ? { dosage: line.dosage.trim() } : {}),
        ...(line.frequency.trim() ? { frequency: line.frequency.trim() } : {}),
        ...(line.duration.trim() ? { duration: line.duration.trim() } : {}),
      }));
    if (items.length === 0) {
      setError(locale === 'ar' ? 'أضف دواءً واحدًا على الأقل.' : 'Add at least one medication.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.post(
        '/prescriptions',
        { patientId, items, ...(notes.trim() ? { notes: notes.trim() } : {}), ...(me?.doctor?.id ? { doctorId: me.doctor.id } : {}) },
        { scoped: true },
      );
      router.back();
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
          <Title>{t(locale, 'rx.title')}</Title>
          <Subtitle>{t(locale, 'common.medicalDisclaimer')}</Subtitle>
          <ErrorText message={error} />

          {lines.map((line, index) => (
            <Card key={index}>
              <Field
                label={t(locale, 'rx.medication')}
                value={line.medicationName}
                onChangeText={(value) => updateLine(index, { medicationName: value })}
              />
              <Field label={t(locale, 'rx.dosage')} value={line.dosage} onChangeText={(value) => updateLine(index, { dosage: value })} />
              <Field label={t(locale, 'rx.frequency')} value={line.frequency} onChangeText={(value) => updateLine(index, { frequency: value })} />
              <Field label={t(locale, 'rx.duration')} value={line.duration} onChangeText={(value) => updateLine(index, { duration: value })} />
            </Card>
          ))}

          <Button label={t(locale, 'rx.addLine')} variant="secondary" onPress={() => setLines((current) => [...current, EMPTY_LINE])} />

          <Card>
            <Field label={locale === 'ar' ? 'ملاحظات' : 'Notes'} value={notes} onChangeText={setNotes} multiline />
            <Button label={t(locale, 'rx.save')} onPress={() => void save()} loading={busy} />
          </Card>

          <View style={{ height: 24 }} />
          <Text style={{ color: colors.muted, fontSize: 12 }}>{t(locale, 'common.medicalDisclaimer')}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
