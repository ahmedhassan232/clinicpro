import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { Badge, Button, Card, ErrorText, Loading, Screen, Subtitle, Title, colors } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { formatDateTime, t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import type { Appointment } from '@/lib/types';

/** Appointment details with the real status transitions supported by the API. */
export default function AppointmentScreen(): React.JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { locale } = useLocale();
  const navigation = useNavigation();
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setAppointment(await api.get<Appointment>(`/appointments/${id}`, { scoped: true }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
    } finally {
      setLoading(false);
    }
  }, [id, locale]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    navigation.setOptions({ title: t(locale, 'appt.patient') });
  }, [navigation, locale]);

  const run = async (path: string, key: string, body?: unknown): Promise<void> => {
    setBusyAction(key);
    setError(null);
    try {
      await api.post(path, body, { scoped: true });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
    } finally {
      setBusyAction(null);
    }
  };

  if (loading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }
  if (!appointment) {
    return (
      <Screen>
        <ErrorText message={error ?? t(locale, 'common.error')} />
      </Screen>
    );
  }

  const status = appointment.status;
  const canCheckIn = status === 'PENDING' || status === 'CONFIRMED';
  const canStart = status === 'CHECKED_IN';
  const canComplete = status === 'IN_PROGRESS';
  const canCancel = ['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(status);

  return (
    <Screen>
      <ScrollView showsVerticalScrollIndicator={false}>
        <Title>{appointment.patient.fullName}</Title>
        <Subtitle>
          {appointment.patient.mrn} · {formatDateTime(locale, appointment.startsAt)}
        </Subtitle>
        <Badge label={status} tone={status === 'COMPLETED' ? 'success' : status === 'CANCELLED' ? 'danger' : 'info'} />
        <ErrorText message={error} />

        {appointment.reason ? (
          <Card style={{ marginTop: 12 }}>
            <Text style={{ color: colors.muted, marginBottom: 4 }}>{t(locale, 'appt.reason')}</Text>
            <Text style={{ color: colors.ink }}>{appointment.reason}</Text>
          </Card>
        ) : null}

        <Card>
          <Button
            label={t(locale, 'appt.openRecord')}
            variant="secondary"
            onPress={() => router.push(`/patient/${appointment.patient.id}`)}
          />
          {canCheckIn ? (
            <Button
              label={t(locale, 'appt.checkIn')}
              onPress={() => void run(`/appointments/${appointment.id}/check-in`, 'check-in')}
              loading={busyAction === 'check-in'}
            />
          ) : null}
          {canStart ? (
            <Button
              label={t(locale, 'appt.startVisit')}
              onPress={() =>
                router.push({
                  pathname: '/encounter/new',
                  params: { patientId: appointment.patient.id, appointmentId: appointment.id },
                })
              }
            />
          ) : null}
          {canComplete ? (
            <Button
              label={t(locale, 'appt.complete')}
              onPress={() => void run(`/appointments/${appointment.id}/complete`, 'complete')}
              loading={busyAction === 'complete'}
            />
          ) : null}
          {canCancel ? (
            <Button
              label={t(locale, 'appt.cancel')}
              variant="danger"
              onPress={() => void run(`/appointments/${appointment.id}/cancel`, 'cancel', { notes: 'أُلغي من تطبيق الطبيب' })}
              loading={busyAction === 'cancel'}
            />
          ) : null}
        </Card>

        <Button
          label={t(locale, 'appt.newPrescription')}
          variant="secondary"
          onPress={() =>
            router.push({ pathname: '/prescription/new', params: { patientId: appointment.patient.id } })
          }
        />
      </ScrollView>
    </Screen>
  );
}
