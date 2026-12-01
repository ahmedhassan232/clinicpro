import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Button, Card, ErrorText, Field, Loading, Screen, Subtitle, Title, colors } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { formatDateTime, formatMoney, t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import { useAuth } from '@/lib/auth';
import type { Doctor, Slot } from '@/lib/types';

/** Books an appointment through the patient portal API (server enforces conflicts). */
export default function BookScreen(): React.JSX.Element {
  const { locale } = useLocale();
  const { profile } = useAuth();
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorId, setDoctorId] = useState<string | null>(null);
  const [date, setDate] = useState<string>(new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const loadDoctors = useCallback(async () => {
    if (!profile) return;
    try {
      const data = await api.get<Doctor[]>(`/portal/doctors?clinicId=${profile.clinicId}`);
      setDoctors(data);
      setDoctorId((current) => current ?? data[0]?.id ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
    } finally {
      setLoading(false);
    }
  }, [locale, profile]);

  useEffect(() => {
    void loadDoctors();
  }, [loadDoctors]);

  const loadSlots = useCallback(
    async (targetDoctorId: string, targetDate: string) => {
      setSlots([]);
      setSlot(null);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate)) {
        setError(locale === 'ar' ? 'صيغة التاريخ يجب أن تكون YYYY-MM-DD.' : 'Date must be in YYYY-MM-DD format.');
        return;
      }
      setError(null);
      try {
        const response = await api.get<{ slots: Slot[] }>(`/portal/availability?doctorId=${targetDoctorId}&date=${targetDate}`);
        setSlots(response.slots);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
      }
    },
    [locale],
  );

  useEffect(() => {
    if (doctorId) void loadSlots(doctorId, date);
  }, [doctorId, date, loadSlots]);

  const confirm = async (): Promise<void> => {
    if (!slot || !doctorId || !profile) return;
    setBusy(true);
    setError(null);
    try {
      await api.post('/portal/appointments', {
        clinicId: profile.clinicId,
        doctorId,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
      });
      router.replace('/(tabs)');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
    } finally {
      setBusy(false);
    }
  };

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
        <Title>{t(locale, 'book.title')}</Title>
        <Subtitle>
          {profile ? (locale === 'ar' ? profile.clinic.nameAr ?? profile.clinic.name : profile.clinic.name) : ''}
        </Subtitle>

        <ErrorText message={error} />

        <Card>
          <Text style={{ fontWeight: '700', color: colors.ink, marginBottom: 8 }}>{t(locale, 'book.doctor')}</Text>
          {doctors.length === 0 ? <Text style={{ color: colors.muted }}>—</Text> : null}
          {doctors.map((doctor) => (
            <Pressable
              key={doctor.id}
              onPress={() => setDoctorId(doctor.id)}
              style={{
                paddingVertical: 10,
                borderTopWidth: 1,
                borderTopColor: colors.border,
              }}
            >
              <Text style={{ color: doctorId === doctor.id ? colors.brand : colors.ink, fontWeight: '600' }}>
                {doctor.fullName}
              </Text>
              <Text style={{ color: colors.muted, fontSize: 12 }}>
                {doctor.specialties.map((entry) => entry.specialty.name).join(' · ')}
                {doctor.consultationFee ? ` — ${formatMoney(locale, doctor.consultationFee)}` : ''}
              </Text>
            </Pressable>
          ))}
        </Card>

        <Card>
          <Field label={t(locale, 'book.date')} value={date} onChangeText={setDate} placeholder="2026-12-01" />
          <Text style={{ fontWeight: '700', color: colors.ink, marginBottom: 8 }}>{t(locale, 'book.slot')}</Text>
          {slots.length === 0 ? <Text style={{ color: colors.muted }}>{t(locale, 'book.noSlots')}</Text> : null}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {slots.map((candidate) => {
              const selected = slot?.startsAt === candidate.startsAt;
              return (
                <Pressable
                  key={candidate.startsAt}
                  onPress={() => setSlot(candidate)}
                  style={{
                    borderWidth: 1,
                    borderColor: selected ? colors.brand : colors.border,
                    backgroundColor: selected ? colors.brandSoft : colors.surface,
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                  }}
                >
                  <Text style={{ color: selected ? colors.brand : colors.ink, fontSize: 13 }}>
                    {formatDateTime(locale, candidate.startsAt).split(/,|،/).pop()?.trim() ?? candidate.startsAt}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        <Button label={t(locale, 'book.confirm')} onPress={() => void confirm()} disabled={!slot} loading={busy} />
      </ScrollView>
    </Screen>
  );
}
