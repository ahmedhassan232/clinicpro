import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Badge, Card, ErrorText, Loading, Screen, Title, colors } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { formatDateTime, t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import type { Prescription } from '@/lib/types';

export default function PrescriptionsScreen(): React.JSX.Element {
  const { locale } = useLocale();
  const [items, setItems] = useState<Prescription[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setItems(await api.get<Prescription[]>('/portal/prescriptions'));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t(locale, 'common.error'));
    } finally {
      setLoading(false);
    }
  }, [locale]);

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
      <Title>{t(locale, 'prescriptions.title')}</Title>
      <ErrorText message={error} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.muted, marginTop: 24 }}>{t(locale, 'prescriptions.empty')}</Text>}
        renderItem={({ item }) => (
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{formatDateTime(locale, item.createdAt)}</Text>
              <Badge label={item.status} tone="info" />
            </View>
            {item.doctor ? <Text style={{ color: colors.muted, marginBottom: 6 }}>{item.doctor.fullName}</Text> : null}
            {item.items.map((line) => (
              <View key={line.id} style={{ borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 6, marginTop: 6 }}>
                <Text style={{ fontWeight: '600', color: colors.ink }}>{line.medicationName}</Text>
                <Text style={{ color: colors.muted }}>{line.dosage}</Text>
                {line.duration ? <Text style={{ color: colors.muted }}>{line.duration}</Text> : null}
                {line.instructions ? <Text style={{ color: colors.muted }}>{line.instructions}</Text> : null}
              </View>
            ))}
            {item.notes ? <Text style={{ color: colors.muted, marginTop: 8 }}>{item.notes}</Text> : null}
          </Card>
        )}
      />
    </Screen>
  );
}
