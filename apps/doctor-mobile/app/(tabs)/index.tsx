import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, Switch, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Badge, Card, ErrorText, Loading, Screen, Title, colors } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { formatTime, t, todayIso } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import { useAuth } from '@/lib/auth';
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

export default function TodayScreen(): React.JSX.Element {
  const { locale } = useLocale();
  const { me } = useAuth();
  const [items, setItems] = useState<Appointment[]>([]);
  const [onlyMine, setOnlyMine] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const date = todayIso();
  const doctorId = me?.doctor?.id ?? null;

  const load = useCallback(async () => {
    setError(null);
    try {
      const params = new URLSearchParams({ from: `${date}T00:00:00`, to: `${date}T23:59:59`, pageSize: '100' });
      if (onlyMine && doctorId) params.set('doctorId', doctorId);
      const envelope = await api.get<Appointment[]>(`/appointments?${params.toString()}`, { scoped: true });
      setItems(envelope);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [date, doctorId, locale, onlyMine]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (loading) {
    return (
      <Screen>
        <Loading />
      </Screen>
    );
  }

  return (
    <Screen>
      <Title>{t(locale, 'tabs.today')}</Title>
      {doctorId ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <Text style={{ color: colors.muted }}>{onlyMine ? t(locale, 'today.mine') : t(locale, 'today.all')}</Text>
          <Switch value={onlyMine} onValueChange={setOnlyMine} />
        </View>
      ) : null}

      <ErrorText message={error} />

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.muted, marginTop: 24 }}>{t(locale, 'today.empty')}</Text>}
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/appointment/${item.id}`)}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{formatTime(locale, item.startsAt)}</Text>
              <Badge label={item.status} tone={TONE[item.status] ?? 'info'} />
            </View>
            <Text style={{ color: colors.ink, marginTop: 4 }}>{item.patient.fullName}</Text>
            <Text style={{ color: colors.muted, fontSize: 12 }}>
              {item.patient.mrn}
              {item.reason ? ` · ${item.reason}` : ''}
            </Text>
          </Card>
        )}
      />
    </Screen>
  );
}
