import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/lib/auth';
import { LocaleProvider } from '@/lib/locale';

export default function RootLayout(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <LocaleProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerTitleAlign: 'center' }}>
            <Stack.Screen name="index" options={{ headerShown: false }} />
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="login" options={{ title: 'ClinicPro' }} />
            <Stack.Screen name="register" options={{ title: 'ClinicPro' }} />
            <Stack.Screen name="link" options={{ title: 'ClinicPro' }} />
            <Stack.Screen name="book" options={{ title: 'ClinicPro' }} />
          </Stack>
        </AuthProvider>
      </LocaleProvider>
    </SafeAreaProvider>
  );
}
