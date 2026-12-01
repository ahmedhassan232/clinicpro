import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { Badge, Card, ErrorText, Loading, Screen, Title, colors } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { formatDateTime, formatMoney, t } from '@/lib/i18n';
import { useLocale } from '@/lib/locale';
import type { Invoice } from '@/lib/types';

const TONE: Record<string, 'info' | 'success' | 'warning' | 'danger'> = {
  PAID: 'success',
  PARTIALLY_PAID: 'warning',
  UNPAID: 'warning',
  ISSUED: 'info',
  CANCELLED: 'danger',
  REFUNDED: 'info',
};

export default function InvoicesScreen(): React.JSX.Element {
  const { locale } = useLocale();
  const [items, setItems] = useState<Invoice[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setItems(await api.get<Invoice[]>('/portal/invoices'));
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
      <Title>{t(locale, 'invoices.title')}</Title>
      <ErrorText message={error} />
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={{ textAlign: 'center', color: colors.muted, marginTop: 24 }}>{t(locale, 'invoices.empty')}</Text>}
        renderItem={({ item }) => (
          <Card>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 }}>
              <Text style={{ fontWeight: '700', color: colors.ink }}>{item.number}</Text>
              <Badge label={item.status} tone={TONE[item.status] ?? 'info'} />
            </View>
            <Text style={{ color: colors.muted, marginBottom: 6 }}>{formatDateTime(locale, item.issuedAt)}</Text>
            <Text style={{ color: colors.ink }}>{formatMoney(locale, item.total)}</Text>
            {Number(item.balance) > 0 ? (
              <Text style={{ color: colors.danger, marginTop: 2 }}>
                {t(locale, 'invoices.due')}: {formatMoney(locale, item.balance)}
              </Text>
            ) : null}
            {item.items.map((line) => (
              <Text key={line.id} style={{ color: colors.muted, marginTop: 4 }}>
                {line.description} × {line.quantity} — {formatMoney(locale, line.lineTotal)}
              </Text>
            ))}
          </Card>
        )}
      />
    </Screen>
  );
}
