import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Badge, Card, ErrorText, Loading, Screen, Title, colors } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { formatTime, t, todayIso } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import type { Appointment } from '@/lib/types';

/** Patients who arrived and are waiting to be seen today. */
export default function QueueScreen(): React.JSX.Element {
  const { locale } = useLocale();
  const [items, setItems] = useState<Appointment[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const date = todayIso();

  const load = useCallback(async () => {
    setError(null);
    try {
      const rows: Appointment[] = [];
      for (const status of ['CHECKED_IN', 'IN_PROGRESS']) {
        const params = new URLSearchParams({ from: `${date}T00:00:00`, to: `${date}T23:59:59`, status, pageSize: '100' });
        rows.push(...(await api.get<Appointment[]>(`/appointments?${params.toString()}`, { scoped: true })));
      }
      rows.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
      setItems(rows);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
    } finally {
      setLoading(false);
    }
  }, [date, locale]);

  useEffect(() => {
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
      <Title>{t(locale, 'tabs.queue')}</Title>
      <ErrorText message={error} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.muted, marginTop: 24 }}>{t(locale, 'queue.empty')}</Text>}
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/appointment/${item.id}`)}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{item.patient.fullName}</Text>
              <Badge label={item.status} tone={item.status === 'IN_PROGRESS' ? 'success' : 'info'} />
            </View>
            <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
              {formatTime(locale, item.startsAt)} · {item.patient.mrn}
            </Text>
          </Card>
        )}
      />
    </Screen>
  );
}
