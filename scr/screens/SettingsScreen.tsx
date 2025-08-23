// src/screens/SettingsScreen.tsx
import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert, Linking } from 'react-native';
import { Card, styles } from '../ui/components';
import { colors, radius, space } from '../ui/theme';
import {
  getServerIp,
  setServerIp,
  getAccountId,
  setAccountId,
  getDashboardFilters,
  setDashboardFilters,
  DASHBOARD_DEFAULTS,
  type DashboardFilters,
} from '../ui/config';
// al inicio (importaciones)
import { dashboardApi, meApi, importApi } from '../api/client';
import type { DashboardDto } from '../api/models';
import { mapDashboardToUI, summarizeImportResult } from '../api/models'; // <= añade esto
import * as DocumentPicker from 'expo-document-picker';


export default function SettingsScreen() {
  const [ip, setIp] = useState('');
  const [account, setAccount] = useState('');
  const [saving, setSaving] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [lastPing, setLastPing] = useState<null | { ok: boolean; msg: string }>(null);
  const [filters, setFilters] = useState<DashboardFilters | null>(null);
  const [importing, setImporting] = useState(false);
  const [settingUp, setSettingUp] = useState(false);

  useEffect(() => {
    (async () => {
      const [curIp, curAccount, curFilters] = await Promise.all([
        getServerIp(),
        getAccountId(),
        getDashboardFilters(),
      ]);
      setIp(curIp);
      setAccount(String(curAccount));
      setFilters(curFilters);
    })();
  }, []);

  const onSave = async () => {
    const idNum = Number(account);
    if (!ip || Number.isNaN(idNum) || idNum < 1) {
      Alert.alert('Datos inválidos', 'Revisa la IP y el Account ID (>= 1).');
      return;
    }
    try {
      setSaving(true);
      await Promise.all([setServerIp(ip.trim()), setAccountId(idNum)]);
      Alert.alert('Guardado', 'Configuración actualizada.');
    } finally {
      setSaving(false);
    }
  };

  const onResetFilters = async () => {
    const merged = await setDashboardFilters(DASHBOARD_DEFAULTS);
    setFilters(merged);
    Alert.alert('Filtros restablecidos', `Días: ${merged.days}, Notifs: ${merged.notificationsLimit}, Top: ${merged.topCategories}`);
  };

  const onPing = async () => {
    try {
      setPinging(true);
      setLastPing(null);

      const id = Number(account || (await getAccountId()));
      const f = filters ?? (await getDashboardFilters());
      const res = await dashboardApi.get(id, { ...f, notificationsLimit: 1, topCategories: 1, days: Math.max(1, f.days) });
      mapDashboardToUI(res.data as DashboardDto);

      setLastPing({ ok: true, msg: 'Conexión OK 🎉' });
    } catch (e: any) {
      setLastPing({ ok: false, msg: e?.message ?? 'Fallo de conexión' });
    } finally {
      setPinging(false);
    }
  };

  const onSetupDemo = async () => {
    try {
      setSettingUp(true);
      const id = Number(account || (await getAccountId()));
      const f = filters ?? (await getDashboardFilters());
      await meApi.setup(id, f);
      Alert.alert('Listo', 'Datos de ejemplo creados para tu cuenta.');
    } catch (e: any) {
      Alert.alert('Error', e?.message ?? 'No se pudo crear la demo');
    } finally {
      setSettingUp(false);
    }
  };

  const onDownloadSample = async () => {
    const url = await importApi.sampleUrl();
    Linking.openURL(url);
  };

  // dentro del componente SettingsScreen: reemplaza esta función
const onImportCsv = async () => {
  try {
    setImporting(true);
    const pick = await DocumentPicker.getDocumentAsync({ type: 'text/csv' });
    if (pick.canceled) return;

    const f = pick.assets[0];
    const file: any = { uri: f.uri, name: f.name ?? 'subscriptions.csv', type: f.mimeType ?? 'text/csv' };
    const res = await importApi.upload(file, false);

    const s = summarizeImportResult(res.data);
    const errLines = (s.errors || [])
      .slice(0, 5)
      .map((e: any, i: number) => {
        const row = e?.row ?? e?.lineNumber ?? i + 1;
        return `• Fila ${row}: ${e?.message ?? 'Error'}`;
      })
      .join('\n');

    Alert.alert(
      'Importación completada',
      `Filas: ${s.totalRows}\nImportadas: ${s.imported}\nFallidas: ${s.failed}${
        s.failed > 0 ? `\n\nEjemplos de error:\n${errLines}` : ''
      }`
    );
  } catch (e: any) {
    Alert.alert('Error', e?.message ?? 'Fallo al importar');
  } finally {
    setImporting(false);
  }
};


  return (
    <View style={[styles.screen, { padding: 12, gap: 12 }]}>
      <Card>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 8 }}>Conexión al servidor</Text>

        <Text style={{ color: colors.muted, marginBottom: 6 }}>IP (PC que corre el backend)</Text>
        <TextInput
          value={ip}
          onChangeText={setIp}
          placeholder="192.168.1.5"
          placeholderTextColor={colors.muted}
          autoCapitalize="none"
          autoCorrect={false}
          style={{
            backgroundColor: '#0b1220',
            color: colors.text,
            borderRadius: radius.md,
            padding: 12,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 10,
          }}
        />

        <Text style={{ color: colors.muted, marginBottom: 6 }}>Account ID</Text>
        <TextInput
          value={account}
          onChangeText={setAccount}
          keyboardType="number-pad"
          placeholder="1"
          placeholderTextColor={colors.muted}
          style={{
            backgroundColor: '#0b1220',
            color: colors.text,
            borderRadius: radius.md,
            padding: 12,
            borderWidth: 1,
            borderColor: colors.border,
            marginBottom: 16,
          }}
        />

        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <TouchableOpacity
            onPress={onSave}
            disabled={saving}
            style={{
              backgroundColor: colors.accent,
              paddingVertical: 12,
              paddingHorizontal: 14,
              borderRadius: radius.md,
              opacity: saving ? 0.7 : 1,
            }}
          >
            {saving ? <ActivityIndicator color="white" /> : <Text style={{ color: 'white', fontWeight: '800' }}>Guardar</Text>}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onPing}
            disabled={pinging}
            style={{
              backgroundColor: colors.border,
              paddingVertical: 12,
              paddingHorizontal: 14,
              borderRadius: radius.md,
              opacity: pinging ? 0.7 : 1,
            }}
          >
            {pinging ? (
              <ActivityIndicator color={colors.text} />
            ) : (
              <Text style={{ color: colors.text, fontWeight: '800' }}>Probar conexión</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onSetupDemo}
            disabled={settingUp}
            style={{
              backgroundColor: '#374151',
              paddingVertical: 12,
              paddingHorizontal: 14,
              borderRadius: radius.md,
              opacity: settingUp ? 0.7 : 1,
            }}
          >
            {settingUp ? (
              <ActivityIndicator color={colors.text} />
            ) : (
              <Text style={{ color: colors.text, fontWeight: '800' }}>Cargar demo (setup)</Text>
            )}
          </TouchableOpacity>
        </View>
      </Card>

      <Card>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 8 }}>Importar suscripciones</Text>

        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <TouchableOpacity
            onPress={onDownloadSample}
            style={{
              backgroundColor: colors.border,
              paddingVertical: 12,
              paddingHorizontal: 14,
              borderRadius: radius.md,
            }}
          >
            <Text style={{ color: colors.text, fontWeight: '800' }}>Descargar CSV de ejemplo</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onImportCsv}
            disabled={importing}
            style={{
              backgroundColor: colors.accent,
              paddingVertical: 12,
              paddingHorizontal: 14,
              borderRadius: radius.md,
              opacity: importing ? 0.7 : 1,
            }}
          >
            {importing ? <ActivityIndicator color="white" /> : <Text style={{ color: 'white', fontWeight: '800' }}>Importar CSV</Text>}
          </TouchableOpacity>
        </View>
      </Card>

      <Card>
        <Text style={{ color: colors.text, fontSize: 18, fontWeight: '800', marginBottom: 8 }}>Filtros del Dashboard</Text>
        <Text style={{ color: colors.muted, marginBottom: 10 }}>
          Actual: {filters ? `Días ${filters.days} • Notifs ${filters.notificationsLimit} • Top ${filters.topCategories}` : 'Cargando…'}
        </Text>

        <TouchableOpacity
          onPress={onResetFilters}
          style={{
            alignSelf: 'flex-start',
            backgroundColor: '#374151',
            paddingVertical: 10,
            paddingHorizontal: 14,
            borderRadius: radius.md,
          }}
        >
          <Text style={{ color: colors.text, fontWeight: '800' }}>Restablecer a predeterminados</Text>
        </TouchableOpacity>
      </Card>

      <View style={{ height: space.lg }} />
    </View>
  );
}
