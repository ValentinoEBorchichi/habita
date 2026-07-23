import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AlertCard,
  Banner,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  FAB,
  FilterChip,
  Input,
  Modal,
  NavBar,
  NotificationItem,
  SearchBar,
  SeverityBadge,
  Skeleton,
  StatCard,
  StatusBadge,
  ToastView,
  Typography,
  useToast,
} from '@/components/ui';
import type { AlertStatusKey, SeverityLevel } from '@/constants/badges';
import { ThemeProvider, useTheme, type ThemeMode } from '@/theme/ThemeProvider';

const SEVERITIES: SeverityLevel[] = ['low', 'med', 'high'];
const STATUSES: AlertStatusKey[] = ['activa', 'verificada', 'en_camino', 'resuelta', 'falsa'];

const CITIZEN_TABS = [
  { key: 'map', label: 'Mapa', icon: 'map' as const },
  { key: 'alerts', label: 'Alertas', icon: 'alerts' as const, badge: 3 },
  { key: 'profile', label: 'Perfil', icon: 'profile' as const },
];

const AUTHORITY_TABS = [
  { key: 'dashboard', label: 'Panel', icon: 'dashboard' as const },
  { key: 'alerts', label: 'Alertas', icon: 'alerts' as const, badge: 12 },
  { key: 'map', label: 'Mapa', icon: 'map' as const },
  { key: 'stats', label: 'Stats', icon: 'stats' as const },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { spacing } = useTheme();
  return (
    <View style={{ gap: spacing.sm, marginBottom: spacing.lg }}>
      <Typography variant="h3" color="brand">
        {title}
      </Typography>
      {children}
    </View>
  );
}

interface ShowcaseProps {
  onOpenSheet: () => void;
  onOpenModal: () => void;
  onToast: () => void;
}

// Renderiza toda la librería; la pantalla la monta dos veces (claro + oscuro).
function Showcase({ onOpenSheet, onOpenModal, onToast }: ShowcaseProps) {
  const { colors, spacing, mode } = useTheme();
  const [tab, setTab] = useState('alerts');
  const [authTab, setAuthTab] = useState('dashboard');
  const [chip, setChip] = useState(true);

  return (
    <View style={{ backgroundColor: colors.bg, padding: spacing.md }}>
      <Typography variant="h1">Tema {mode === 'dark' ? 'oscuro (autoridad)' : 'claro (ciudadano)'}</Typography>
      <View style={{ height: spacing.md }} />

      <Section title="Typography">
        <Typography variant="h1">H1 · Heading</Typography>
        <Typography variant="h2">H2 · Heading</Typography>
        <Typography variant="h3">H3 · Heading</Typography>
        <Typography variant="body">Body · texto de párrafo (14/400)</Typography>
        <Typography variant="bodyMed">BodyMed · énfasis (14/500)</Typography>
        <Typography variant="caption" color="secondary">Caption · metadato (12/400)</Typography>
        <Typography variant="label" color="secondary">Label · tag</Typography>
      </Section>

      <Section title="Button">
        <Button title="Primary" variant="primary" />
        <Button title="Secondary" variant="secondary" />
        <Button title="Tertiary" variant="tertiary" />
        <Button title="Destructive" variant="destructive" />
        <Button title="Loading" loading />
        <Button title="Disabled" disabled />
        <View style={styles.row}>
          <Button variant="icon" icon="edit" accessibilityLabel="Editar" />
          <Button variant="icon" icon="share" accessibilityLabel="Compartir" />
          <Button title="Con ícono" variant="primary" iconLeft="report" />
        </View>
      </Section>

      <Section title="Input">
        <Input label="Texto" placeholder="Escribí algo…" />
        <Input label="Contraseña" type="password" placeholder="••••••••" />
        <Input label="Descripción" type="textarea" placeholder="Contanos qué viste…" />
        <Input label="Con error" placeholder="email@" error="Ingresá un email válido" />
        <Input label="Deshabilitado" placeholder="No editable" disabled />
      </Section>

      <Section title="SearchBar">
        <SearchBar placeholder="Buscar alertas…" onFilterPress={onOpenSheet} activeFilters={2} />
      </Section>

      <Section title="FilterChip">
        <View style={styles.wrap}>
          <FilterChip label="Yacaré" icon="turtle" selected={chip} onPress={() => setChip((v) => !v)} onClear={() => setChip(false)} />
          <FilterChip label="Alta" icon="warning" />
          <FilterChip label="Activa" />
        </View>
      </Section>

      <Section title="SeverityBadge (color + ícono + texto)">
        <View style={styles.wrap}>
          {SEVERITIES.map((s) => (
            <SeverityBadge key={s} level={s} />
          ))}
        </View>
      </Section>

      <Section title="StatusBadge">
        <View style={styles.wrap}>
          {STATUSES.map((s) => (
            <StatusBadge key={s} status={s} />
          ))}
        </View>
      </Section>

      <Section title="AlertCard">
        <AlertCard
          mode="citizen"
          category="Yacaré"
          categoryIconKey="turtle"
          level="high"
          status="activa"
          timeAgo="hace 5 min"
          distance="1,2 km"
          address="Av. Sarmiento 1200"
          confirmations={2}
          state="reciente"
          onPress={() => {}}
        />
        <AlertCard
          mode="citizen"
          category="Carpincho"
          categoryIconKey="rat"
          level="med"
          status="verificada"
          timeAgo="hace 1 h"
          distance="3,0 km"
          confirmations={4}
          state="propia"
          photoUrl="https://images.unsplash.com/photo-1591824438708-ce405f36ba3d?w=200"
          onPress={() => {}}
        />
        <AlertCard
          mode="authority"
          category="Serpiente"
          categoryIconKey="worm"
          level="high"
          status="en_camino"
          timeAgo="hace 12 min"
          address="Barrio Güemes"
          confirmations={5}
          onPress={() => {}}
        />
        <AlertCard
          mode="authority"
          category="Mono carayá"
          categoryIconKey="squirrel"
          level="low"
          status="resuelta"
          timeAgo="ayer"
          state="resuelta"
          onPress={() => {}}
        />
        <AlertCard mode="citizen" category="" level="low" status="activa" timeAgo="" state="skeleton" />
      </Section>

      <Section title="Card · StatCard">
        <Card>
          <Typography variant="bodyMed">Card genérica</Typography>
          <Typography variant="caption" color="secondary">Contenedor de superficie con elevación.</Typography>
        </Card>
        <View style={styles.row}>
          <View style={styles.flex}>
            <StatCard label="Alertas hoy" value={24} icon="alerts" trend="+12%" trendDirection="up" />
          </View>
          <View style={styles.flex}>
            <StatCard label="Resueltas" value={18} icon="resolved" trend="-3%" trendDirection="down" />
          </View>
        </View>
      </Section>

      <Section title="NotificationItem (3 tipos)">
        <NotificationItem kind="proximity" title="Alerta cercana" body="Nueva alerta a 800 m de tu zona." timeAgo="hace 2 min" />
        <NotificationItem kind="validation" title="Tu alerta fue confirmada" body="3 vecinos confirmaron tu reporte." timeAgo="hace 1 h" read />
        <NotificationItem kind="system" title="Estado actualizado" body="La autoridad marcó la alerta como en camino." timeAgo="hace 3 h" />
      </Section>

      <Section title="Banner">
        <Banner tone="info" title="Modo sin conexión" message="Mostrando datos guardados." />
        <Banner tone="warning" title="GPS no disponible" message="Podés ingresar la dirección manualmente." />
        <Banner tone="danger" title="No se pudo publicar" message="Reintentá en unos segundos." onClose={() => {}} />
        <Banner tone="success" title="Reporte enviado" />
      </Section>

      <Section title="Toast (preview)">
        <ToastView message="Alerta marcada como falsa" tone="warning" actionLabel="Deshacer" onAction={() => {}} />
        <Button title="Mostrar Toast real" variant="secondary" onPress={onToast} />
      </Section>

      <Section title="Skeleton (shimmer)">
        <Skeleton width="80%" height={16} />
        <Skeleton width="60%" height={16} />
        <Skeleton width={120} height={120} />
      </Section>

      <Section title="EmptyState">
        <Card padded={false}>
          <EmptyState
            icon="alerts"
            title="No hay reportes cerca"
            message="Cuando se haga un reporte en tu zona lo vas a ver acá."
            actionLabel="Actualizar"
            onAction={() => {}}
          />
        </Card>
      </Section>

      <Section title="BottomSheet · Modal">
        <View style={styles.row}>
          <Button title="Abrir Sheet" variant="secondary" onPress={onOpenSheet} />
          <Button title="Abrir Modal" variant="secondary" onPress={onOpenModal} />
        </View>
      </Section>

      <Section title="FAB (regular / extended / disabled)">
        <View style={[styles.fabRow, { height: 72 }]}>
          <FAB icon="report" position={{ position: 'relative', right: 0, bottom: 0 }} onPress={() => {}} />
          <FAB label="Reportar" position={{ position: 'relative', right: 0, bottom: 0 }} onPress={() => {}} />
          <FAB label="Reportar" disabled position={{ position: 'relative', right: 0, bottom: 0 }} />
        </View>
      </Section>

      <Section title="NavBar (3 tabs · ciudadano)">
        <Card padded={false} style={{ overflow: 'hidden' }}>
          <NavBar tabs={CITIZEN_TABS} activeKey={tab} onTabPress={setTab} />
        </Card>
      </Section>

      <Section title="NavBar (4 tabs · autoridad)">
        <Card padded={false} style={{ overflow: 'hidden' }}>
          <NavBar tabs={AUTHORITY_TABS} activeKey={authTab} onTabPress={setAuthTab} />
        </Card>
      </Section>
    </View>
  );
}

export default function KitchenSinkScreen() {
  const toast = useToast();
  const [sheet, setSheet] = useState(false);
  const [modal, setModal] = useState(false);

  // Vista de prueba del sistema de diseño: no debe ser alcanzable fuera de un build de dev
  // (ni por deep link ni tipeando la ruta a mano en una release). Va después de los hooks
  // para no romper las Rules of Hooks.
  if (!__DEV__) return <Redirect href="/onboarding" />;

  const openSheet = () => setSheet(true);
  const openModal = () => setModal(true);
  const showToast = () =>
    toast.show({ message: 'Acción realizada', tone: 'success', actionLabel: 'Deshacer', onAction: () => {} });

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <ScrollView contentContainerStyle={{ paddingBottom: 64 }}>
        <ThemeProvider mode={'light' as ThemeMode}>
          <Showcase onOpenSheet={openSheet} onOpenModal={openModal} onToast={showToast} />
        </ThemeProvider>
        <ThemeProvider mode={'dark' as ThemeMode}>
          <Showcase onOpenSheet={openSheet} onOpenModal={openModal} onToast={showToast} />
        </ThemeProvider>
      </ScrollView>

      <BottomSheet visible={sheet} onClose={() => setSheet(false)} title="Filtros" heightRatio={0.5}>
        <View style={{ gap: 12, paddingTop: 12 }}>
          <Typography variant="body" color="secondary">
            Ejemplo de contenido del Bottom Sheet (arrastrá hacia abajo o tocá el fondo para cerrar).
          </Typography>
          <SeverityBadge level="high" />
          <Button title="Aplicar" onPress={() => setSheet(false)} />
        </View>
      </BottomSheet>

      <Modal
        visible={modal}
        title="¿Marcar como falsa?"
        message="Esta acción notifica a la autoridad. Podés deshacerla desde el toast."
        primaryAction={{ label: 'Marcar falsa', variant: 'destructive', onPress: () => setModal(false) }}
        secondaryAction={{ label: 'Cancelar', onPress: () => setModal(false) }}
        onRequestClose={() => setModal(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center', flexWrap: 'wrap' },
  wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  flex: { flex: 1 },
  fabRow: { flexDirection: 'row', gap: 16, alignItems: 'center' },
});
