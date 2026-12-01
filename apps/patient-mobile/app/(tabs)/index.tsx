import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Badge, Button, Card, ErrorText, Loading, Screen, Title, colors } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { formatDateTime, t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import type { Appointment } from '@/lib/types';

const TONE: Record<string, 'info' | 'success' | 'warning' | 'danger'> = {
  PENDING: 'warning',
  CONFIRMED: 'info',
  CHECKED_IN: 'info',
  IN_PROGRESS: 'info',
  COMPLETED: 'success',
  CANCELLED: 'danger',
  NO_SHOW: 'danger',
};

const STATUS_LABEL: Record<string, { ar: string; en: string }> = {
  PENDING: { ar: 'قيد الانتظار', en: 'Pending' },
  CONFIRMED: { ar: 'مؤكد', en: 'Confirmed' },
  CHECKED_IN: { ar: 'تم تسجيل الحضور', en: 'Checked in' },
  IN_PROGRESS: { ar: 'جارٍ الكشف', en: 'In progress' },
  COMPLETED: { ar: 'مكتمل', en: 'Completed' },
  CANCELLED: { ar: 'ملغي', en: 'Cancelled' },
  NO_SHOW: { ar: 'لم يحضر', en: 'No show' },
};

export default function AppointmentsScreen(): React.JSX.Element {
  const { locale } = useLocale();
  const [scope, setScope] = useState<'upcoming' | 'past'>('upcoming');
  const [items, setItems] = useState<Appointment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (target: 'upcoming' | 'past') => {
      setError(null);
      try {
        const data = await api.get<Appointment[]>(`/portal/appointments?scope=${target}`);
        setItems(data);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [locale],
  );

  useEffect(() => {
    setLoading(true);
    void load(scope);
  }, [scope, load]);

  useFocusEffect(
    useCallback(() => {
      void load(scope);
    }, [load, scope]),
  );

  const cancel = async (id: string): Promise<void> => {
    try {
      await api.post(`/portal/appointments/${id}/cancel`, {});
      await load(scope);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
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
      <Title>{t(locale, 'appointments.title')}</Title>
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
        <Pressable onPress={() => setScope('upcoming')} style={{ flex: 1 }}>
          <Card style={{ marginBottom: 0, borderColor: scope === 'upcoming' ? colors.brand : colors.border }}>
            <Text style={{ textAlign: 'center', color: scope === 'upcoming' ? colors.brand : colors.muted, fontWeight: '600' }}>
              {t(locale, 'appointments.upcoming')}
            </Text>
          </Card>
        </Pressable>
        <Pressable onPress={() => setScope('past')} style={{ flex: 1 }}>
          <Card style={{ marginBottom: 0, borderColor: scope === 'past' ? colors.brand : colors.border }}>
            <Text style={{ textAlign: 'center', color: scope === 'past' ? colors.brand : colors.muted, fontWeight: '600' }}>
              {t(locale, 'appointments.past')}
            </Text>
          </Card>
        </Pressable>
      </View>

      <ErrorText message={error} />

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load(scope);
            }}
          />
        }
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.muted, marginTop: 24 }}>{t(locale, 'appointments.empty')}</Text>}
        renderItem={({ item }) => (
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>
                {locale === 'ar' ? item.clinic.nameAr ?? item.clinic.name : item.clinic.name}
              </Text>
              <Badge label={STATUS_LABEL[item.status]?.[locale] ?? item.status} tone={TONE[item.status] ?? 'info'} />
            </View>
            <Text style={{ color: colors.ink }}>{formatDateTime(locale, item.startsAt)}</Text>
            {item.doctor ? <Text style={{ color: colors.muted, marginTop: 2 }}>{item.doctor.fullName}</Text> : null}
            {item.reason ? <Text style={{ color: colors.muted, marginTop: 2 }}>{item.reason}</Text> : null}
            {scope === 'upcoming' && ['PENDING', 'CONFIRMED'].includes(item.status) ? (
              <Button label={t(locale, 'appointments.cancel')} variant="secondary" onPress={() => void cancel(item.id)} />
            ) : null}
          </Card>
        )}
      />

      <Button label={t(locale, 'appointments.book')} onPress={() => router.push('/book')} />
    </Screen>
  );
}
