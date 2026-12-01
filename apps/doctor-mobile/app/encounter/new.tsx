import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, ErrorText, Field, Screen, Subtitle, Title, colors } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import { useAuth } from '@/lib/auth';

/**
 * Creates an encounter for the patient. Free-text fields only: the system never
 * proposes a diagnosis, treatment or dosage.
 */
export default function NewEncounterScreen(): React.JSX.Element {
  const { patientId, appointmentId } = useLocalSearchParams<{ patientId: string; appointmentId?: string }>();
  const { locale } = useLocale();
  const { me } = useAuth();
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [examinationFindings, setExaminationFindings] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (): Promise<void> => {
    setError(null);
    setBusy(true);
    let encounterId: string | null = null;
    try {
      const created = await api.post<{ id: string }>(
        '/encounters',
        {
          patientId,
          ...(appointmentId ? { appointmentId } : {}),
          ...(me?.doctor?.id ? { doctorId: me.doctor.id } : {}),
          ...(chiefComplaint ? { chiefComplaint } : {}),
          ...(examinationFindings ? { examinationFindings } : {}),
          ...(treatmentPlan ? { treatmentPlan } : {}),
        },
        { scoped: true },
      );
      encounterId = created.id;
    } catch (err) {
      setBusy(false);
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
      return;
    }

    // The visit is saved at this point: anything below is best-effort so a closed
    // visit is never lost just because the appointment status machine said no.
    if (encounterId) {
      await api.post(`/encounters/${encounterId}/complete`, undefined, { scoped: true }).catch(() => undefined);
    }
    if (appointmentId) {
      // Completing the appointment is only legal from CHECKED_IN / IN_PROGRESS; the
      // API answers 400 INVALID_TRANSITION otherwise, and the appointment screen
      // still offers the button. Never treat that as a lost encounter.
      await api.post(`/appointments/${appointmentId}/complete`, undefined, { scoped: true }).catch(() => undefined);
    }
    setBusy(false);
    router.back();
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView showsVerticalScrollIndicator={false}>
          <Title>{t(locale, 'enc.title')}</Title>
          <Subtitle>{t(locale, 'common.medicalDisclaimer')}</Subtitle>
          <Card>
            <ErrorText message={error} />
            <Field label={t(locale, 'enc.complaint')} value={chiefComplaint} onChangeText={setChiefComplaint} multiline />
            <Field label={t(locale, 'enc.examination')} value={examinationFindings} onChangeText={setExaminationFindings} multiline />
            <Field label={t(locale, 'enc.plan')} value={treatmentPlan} onChangeText={setTreatmentPlan} multiline />
            <Button label={t(locale, 'enc.save')} onPress={() => void save()} loading={busy} />
          </Card>
          <Text style={{ color: colors.muted, fontSize: 12 }}>{t(locale, 'common.medicalDisclaimer')}</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}
