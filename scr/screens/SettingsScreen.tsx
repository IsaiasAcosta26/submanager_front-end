import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { colors, radius, space } from '../ui/theme';
import { styles as base } from '../ui/components';
import { getServerIp, setServerIp, getAccountId, setAccountId, getBaseUrl, DASHBOARD_DEFAULTS } from '../ui/config';

export default function SettingsScreen() {
  const [ip, setIp] = useState('');
  const [accId, setAccId] = useState('');
  const [baseUrl, setBaseUrl] = useState('');

  useEffect(() => {
    (async () => {
      const curIp = await getServerIp();
      const curAcc = await getAccountId();
      const url = await getBaseUrl();
      setIp(curIp);
      setAccId(String(curAcc));
      setBaseUrl(url);
    })();
  }, []);

  const save = async () => {
    if (!ip.trim()) {
      Alert.alert('IP requerida', 'Ingresa la IP de tu PC (misma Wi-Fi que el teléfono).');
      return;
    }
    const num = Number(accId);
    if (!Number.isFinite(num) || num <= 0) {
      Alert.alert('Account ID inválido', 'Debe ser un número mayor que 0.');
      return;
    }
    await setServerIp(ip.trim());
    await setAccountId(num);
    const url = await getBaseUrl();
    setBaseUrl(url);
    Alert.alert('Guardado ✅', 'La configuración se aplicará en la próxima llamada.');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.select({ ios: 'padding', android: undefined })} style={base.screen}>
      <View style={{ padding: space.md, gap: space.md }}>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>Configuración</Text>

        <View style={{
          backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.md, gap: space.sm
        }}>
          <Text style={{ color: colors.muted }}>IP del servidor (PC)</Text>
          <TextInput
            placeholder="192.168.x.x"
            placeholderTextColor={colors.muted}
            value={ip}
            onChangeText={setIp}
            autoCapitalize="none"
            autoCorrect={false}
            style={{
              backgroundColor: '#0b1220',
              color: colors.text,
              borderRadius: radius.md,
              padding: 12,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          />

          <Text style={{ color: colors.muted, marginTop: space.sm }}>Account ID</Text>
          <TextInput
            placeholder="1"
            placeholderTextColor={colors.muted}
            keyboardType="number-pad"
            value={accId}
            onChangeText={setAccId}
            style={{
              backgroundColor: '#0b1220',
              color: colors.text,
              borderRadius: radius.md,
              padding: 12,
              borderWidth: 1,
              borderColor: colors.border,
            }}
          />

          <TouchableOpacity onPress={save} style={{
            backgroundColor: colors.accent, padding: 12, borderRadius: radius.md, alignItems: 'center', marginTop: space.md
          }}>
            <Text style={{ color: 'white', fontWeight: '700' }}>Guardar</Text>
          </TouchableOpacity>
        </View>

        <View style={{
          backgroundColor: colors.card, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.border, padding: space.md, gap: 6
        }}>
          <Text style={{ color: colors.muted }}>Base URL actual</Text>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{baseUrl}</Text>
          <Text style={{ color: colors.muted, marginTop: 8 }}>
            Parámetros por defecto del Dashboard: days={DASHBOARD_DEFAULTS.days}, notificationsLimit={DASHBOARD_DEFAULTS.notificationsLimit}, topCategories={DASHBOARD_DEFAULTS.topCategories}
          </Text>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
