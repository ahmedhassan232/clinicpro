import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, Card, ErrorText, Loading, Screen, Subtitle, Title, colors } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { formatDateTime, t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import type { Encounter, PatientRecord } from '@/lib/types';

interface MedicalRecordsResponse {
  encounters: Encounter[];
  prescriptions: Array<{ id: string; createdAt: string; items: Array<{ medicationName: string; dosage: string | null }> }>;
}

/** Read-only medical record; every read is audited server-side. */
export default function PatientScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { locale } = useLocale();
  const [patient, setPatient] = useState<PatientRecord | null>(null);
  const [records, setRecords] = useState<MedicalRecordsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const [profile, medical] = await Promise.all([
        api.get<PatientRecord>(`/patients/${id}`, { scoped: true }),
        api.get<MedicalRecordsResponse>(`/patients/${id}/medical-records`, { scoped: true }),
      ]);
      setPatient(profile);
      setRecords(medical);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
    } finally {
      setLoading(false);
    }
  }, [id, locale]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Title>{patient?.fullName ?? ''}</Title>
        <Subtitle>{patient?.mrn ?? ''}</Subtitle>
        <ErrorText message={error} />

        <Card>
          <Row label={t(locale, 'record.allergies')} value={patient?.allergies ?? t(locale, 'record.none')} />
          <Row label={t(locale, 'record.chronic')} value={patient?.chronicConditions ?? t(locale, 'record.none')} />
          <Row label={t(locale, 'record.blood')} value={patient?.bloodType ?? '—'} />
          <Row label={locale === 'ar' ? 'الهاتف' : 'Phone'} value={patient?.phone ?? '—'} />
        </Card>

        <Text style={{ fontWeight: '700', color: colors.ink, marginBottom: 8 }}>{t(locale, 'record.encounters')}</Text>
        {(records?.encounters ?? []).length === 0 ? (
          <Text style={{ color: colors.muted, marginBottom: 12 }}>{t(locale, 'record.none')}</Text>
        ) : (
          (records?.encounters ?? []).map((encounter) => (
            <Card key={encounter.id}>
              <Text style={{ fontWeight: '600', color: colors.ink }}>{formatDateTime(locale, encounter.createdAt)}</Text>
              <Text style={{ color: colors.muted, marginTop: 2 }}>{encounter.chiefComplaint ?? '—'}</Text>
              {encounter.treatmentPlan ? <Text style={{ color: colors.muted, marginTop: 2 }}>{encounter.treatmentPlan}</Text> : null}
            </Card>
          ))
        )}

        <Button
          label={t(locale, 'enc.title')}
          onPress={() => router.push({ pathname: '/encounter/new', params: { patientId: id } })}
        />
        <Button
          label={t(locale, 'rx.title')}
          variant="secondary"
          onPress={() => router.push({ pathname: '/prescription/new', params: { patientId: id } })}
        />
      </ScrollView>
    </Screen>
  );
}

function Row({ label, value }: { label: string; value: string }): React.JSX.Element {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
      <Text style={{ color: colors.muted }}>{label}</Text>
      <Text style={{ color: colors.ink, fontWeight: '600', flexShrink: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );
}
