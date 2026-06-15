# CLAUDE.md — Contexto del proyecto Habita

> Este archivo es la fuente de verdad para el desarrollo.
> Leelo al iniciar cada sesión. Si una instrucción contradice algo de acá, avisá antes de continuar.

---

## 1. Propósito

**Habita** es una app móvil colaborativa para reportar y gestionar **fauna urbana** en Resistencia, Chaco. Un vecino reporta un animal silvestre con foto + GPS en menos de 1 minuto, y ese reporte se conecta en tiempo real con las autoridades.

**Tres perfiles:** ciudadano anónimo · ciudadano registrado · autoridad.

**Métrica de éxito MVP:** 60% completa un reporte en < 40 segundos sin ayuda.

**Alcance actual:** solo app mobile. La web viene después con el mismo backend.

---

## 2. Stack tecnológico

| Capa | Tecnología | Nota |
|---|---|---|
| App mobile | React Native + Expo (última SDK estable) | Requiere development build (EAS) |
| Routing | expo-router (file-based, typed routes) | |
| Backend | C# ASP.NET Core Web API | REST, agnóstico al cliente |
| ORM | Entity Framework Core | Code-first con migrations |
| Base de datos | PostgreSQL | Railway / Render / cualquier host |
| Auth | ASP.NET Core Identity + JWT | Roles: citizen / authority / anonymous |
| Tiempo real | SignalR (ASP.NET Core) | Mapa en vivo, estados de alerta |
| Push | Firebase Cloud Messaging (FCM) | Notificaciones push |
| Storage fotos | Firebase Storage | Fotos de alertas |
| Estado servidor | TanStack Query (@tanstack/react-query) | |
| Estado cliente | Zustand | Sesión/rol, filtros |
| Formularios | react-hook-form + zod | |
| Mapas | react-native-maps | |
| Push client | expo-notifications | |
| Estilos | ThemeProvider propio con tokens | Claro/oscuro por rol |

---

## 3. Decisiones de arquitectura (NO cambiar sin avisar)

1. **Backend agnóstico al cliente.** El API no sabe si lo llama la app o (en el futuro) la web. REST puro con DTOs.
2. **Reporte anónimo = guest JWT.** Al abrir sin cuenta el backend emite un JWT de invitado (rol anonymous). Al registrarse se convierte en permanente y sus reportes se vinculan.
3. **Roles en AspNetUserRoles.** El rol authority se asigna manualmente desde el servidor, nunca desde la app.
4. **Tema por rol:** ciudadano = claro, autoridad = oscuro. Se resuelve en ThemeProvider.
5. **Tiempo real con SignalR.** Hub AlertsHub emite eventos al cambiar estado de alerta o recibir validación.
6. **Fotos en Firebase Storage.** El backend genera un upload token (Firebase Admin SDK); el cliente sube directo a Firebase y manda la URL al backend.
7. **Push con FCM.** El backend guarda el FCM token y dispara notificaciones con Firebase Admin SDK para .NET.
8. **GPS en background** desde el primer tap; fallback a dirección manual. Nunca bloquea el envío.
9. **Offline-first razonable:** cache de TanStack Query + estados offline del §4.4 de la doc.
10. **El backend soporta la web desde el día uno** (mismo API, mismo auth, CORS configurado para cuando llegue).

---

## 4. Estructura de carpetas

### App (React Native)
```
app/
  _layout.tsx              # Root: providers, decide grupo por rol
  (auth)/                  # login, registro, recuperar
  (citizen)/(tabs)/        # mapa | alertas | perfil
  (citizen)/alert/[id].tsx
  (authority)/(tabs)/      # dashboard | alertas | mapa | stats
  (authority)/alert/[id].tsx
src/
  features/
    auth/       { hooks, services, components }
    alerts/     { hooks, services, components }
    map/        { hooks, components }
    profile/    { hooks, services, components }
    authority/  { hooks, services, components }
    notifications/
  components/              # biblioteca Design System
  theme/                   # tokens.ts, ThemeProvider, useTheme
  lib/                     # apiClient.ts, signalrClient.ts, firebaseClient.ts, queryClient.ts
  hooks/
  types/                   # DTOs tipados (espejo del backend)
  constants/               # enums, mapeo íconos, textos UI
```

### Backend (.NET)
```
Habita.API/
  Controllers/    # AlertsController, AuthController, UsersController, StatsController
  Hubs/           # AlertsHub.cs (SignalR)
  Services/       # AlertService, ReputationService, NotificationService, StorageService
  Models/         # Entidades EF Core
  DTOs/           # Request/Response separados de entidades
  Migrations/
  Program.cs
  appsettings.json
Habita.Tests/     # xUnit
```

**Regla:** UI → hooks (React Query) → services → API. Nunca saltear capas.

---

## 5. Convenciones

**Cliente:** TypeScript estricto, sin any, componentes funcionales, lógica de datos solo en hooks/services. UI en voseo. Código en inglés.

**Backend:** Controllers delgados (solo reciben/delegan/responden). Toda lógica en Services. DTOs separados de entidades. Async/await en todo IO. Respuestas con ActionResult<T>. Nullable reference types habilitado.

**Ambos:** no introducir librerías sin justificar. Commits chicos por feature. Archivos < 200 líneas; si supera, dividir.

---

## 6. Sistema de diseño — tokens

**Color claro (ciudadano):**
```
primary: 50:#E8F3EE · 100:#D6EDE3 · 300:#5FA383 · 500:#1A6B47 · 700:#145439 · 900:#0D3826
secondary: #0E7C86 / secondary100: #D5EDEF
success:#117A41  warning:#E8920C  danger:#D62828  info:#2456C8
severity: low:#0B7A52 · med:#E8920C(texto oscuro) · high:#C42B2B
bg:#F7F9F8  surface:#FFFFFF  surfaceVar:#EEF2F0  border:#D9E2DD
text: primary:#1A2420 · secondary:#51635B · disabled:#9CA8A2
```
**Color oscuro (autoridad):**
```
bg:#0E1512  surface:#18211D  surfaceVar:#232E29  border:#2C3A33
primary:#4FB585  text: primary:#ECF2EF · secondary:#A8B5AF
```
**Tipografía:** Plus Jakarta Sans 400/500/600/700/800
```
H1 28·700·1.2 | H2 20·700·1.3 | H3 16·600·1.4
Body 14·400·1.5 | BodyMed 14·500·1.5 | Caption 12·400·1.4 | Label 10·700·1.2
```
**Espaciado 8px:** 4/8/16/24/32/48/64 · Radius: sm 8–10 · md 12 · lg 16 · xl 24 · full 999
**Íconos:** Lucide (lucide-react-native). Mapeo en constants/icons.ts.

---

## 7. Modelo de datos (PostgreSQL + EF Core)

**Enums:** FaunaCategory · DangerLevel · AlertStatus · UserRole · ValidationVote · NotificationType

**Entidades:**
- `User` (extiende IdentityUser): DisplayName, Zone, ReputationPoints, AvatarUrl, NotificationRadiusMeters, Role
- `Alert`: ReporterId, Category, DangerLevel, Status, Lat, Lng, Address, Description?, PhotoUrl?, ConfirmationsCount, FalseCount
- `AlertValidation`: AlertId, UserId, Vote — **UNIQUE(AlertId, UserId)**
- `AlertFollow`: AlertId, UserId
- `AlertStatusLog`: AlertId, AuthorityId, NewStatus, InternalNote?
- `Notification`: UserId, Type, AlertId, Read
- `PushToken`: UserId, FcmToken, Platform

**Reputación (ReputationService):** +10/+15/+5/−5/−3 según eventos.

**Umbrales automáticos:** Verificada si ConfirmationsCount ≥ 3 · Falsa si FalseCount ≥ 2 y ConfirmationsCount < 1.

---

## 8. Seguridad

- JWT: access token 15min + refresh 7 días. Guest token 24h.
- `[Authorize(Roles = "...")]` en cada endpoint.
- `POST /alerts` → cualquier token · `POST /alerts/{id}/validate` → solo Citizen · `PUT /alerts/{id}/status` → solo Authority.
- Firebase Admin private key solo en el servidor. Nunca en el cliente.
- Secretos en appsettings.Development.json (gitignored) o User Secrets en dev; env vars en prod.
- `.env` del cliente en `.gitignore`. Variables con prefijo EXPO_PUBLIC_.

---

## 9. Matriz de permisos

| Acción | Anónimo | Registrado | Autoridad |
|---|---|---|---|
| Ver mapa / alertas | ✅ | ✅ | ✅ |
| Crear alerta | ✅ | ✅ | — |
| Validar | ❌ | ✅ | — |
| Seguir / historial / reputación | ❌ | ✅ | — |
| Cambiar estado / nota | ❌ | ❌ | ✅ |
| Estadísticas / PDF | ❌ | ❌ | ✅ |

---

## 10. Pantallas y navegación

Splash · Onboarding · Auth (login, registro, recuperar) · Ciudadano (mapa, alertas, perfil, detalle) · Autoridad (dashboard, alertas, mapa, stats, detalle operativo). Implementar TODOS los estados de §4.4. Deep links: habita://alert/{id}, habita://authority/alert/{id}.

---

## 11. API — endpoints principales

```
POST /api/auth/guest            → guest JWT
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/forgot-password
POST /api/auth/reset-password

GET  /api/alerts                → lista con filtros (lat/lng/radius/category/level/status)
POST /api/alerts                → crear
GET  /api/alerts/{id}
POST /api/alerts/{id}/validate
PUT  /api/alerts/{id}/status    → authority only
POST /api/alerts/{id}/follow
GET  /api/alerts/mine
GET  /api/alerts/followed

GET  /api/users/me
PUT  /api/users/me
POST /api/users/push-token

POST /api/storage/upload-token  → token Firebase para subir foto

GET  /api/stats/summary         → authority
GET  /api/stats/heatmap         → authority
GET  /api/stats/export          → PDF, authority

GET  /api/notifications
PUT  /api/notifications/{id}/read
```

---

## 12. Tiempo real (SignalR)

Hub: `AlertsHub`. Eventos: `AlertStatusChanged` · `AlertConfirmationsUpdated` · `NewAlertNearby`. Cliente conecta con JWT en el handshake. `signalrClient.ts` gestiona conexión y reconexión automática.

---

## 13. Cómo debe trabajar Claude

- Inicio de fase: proponer plan y esperar OK antes de codear.
- Backend: proponer DTO + validación + autorización de cada endpoint antes de implementar.
- Respetar tokens del Design System y estados de §4.4.
- No devolver entidades del backend directamente, siempre DTOs.
- Errores con ProblemDetails estándar.
- Al terminar fase: listar qué se hizo, qué quedó pendiente, cómo probarlo.

---

## 14. Variables de entorno

**Cliente (.env):**
```
EXPO_PUBLIC_API_URL=http://localhost:5000
EXPO_PUBLIC_SIGNALR_URL=http://localhost:5000/hubs/alerts
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
```

**Backend (appsettings.Development.json o User Secrets):**
```json
{
  "ConnectionStrings": { "Default": "Host=...;Database=habita;..." },
  "Jwt": { "Key": "...", "Issuer": "habita-api", "Audience": "habita-app" },
  "Firebase": { "ProjectId": "...", "CredentialPath": "firebase-admin.json" }
}
```
## 15. Catálogo obligatorio de pantallas y estados

Esta app tiene 51 frames definidos en el wireframe y el mockup. Al construir la UI 
(Fases 3–9), Claude DEBE cubrir TODAS las pantallas y estados de esta lista o su mayoria mientras la app tenga coherencia. 
Se trata de no omitir solo si es necesario. Si una no se puede hacer en su fase, se deja un placeholder.

ACCESO: Splash · Onboarding 1/3 · Onboarding 2/3 · Onboarding 3/3
AUTH: Login · Login error · Registro 1/2 · Registro 2/2 · Recuperar email · 
  Recuperar código · Recuperar nueva contraseña
CIUDADANO MAPA: Loading · Cargado · Sin alertas · Error conexión · Offline · 
  GPS no disponible · Filtros (sheet) · Alert Preview (sheet)
CREAR ALERTA: Selector origen foto · Paso 1 Foto · Paso 2 Tipo+Nivel · Paso 3 GPS · 
  GPS obteniendo · GPS fallido · Publicando · Modal éxito · Sugerencia registro · 
  Permiso rationale modal
DETALLE ALERTA: Anónimo (lectura) · Registrado (validar) · Ya validada · No disponible
ALERTAS TAB: Loading · Cercanas · Seguidas · Vacío
PERFIL: Principal · Editar · Historial · Configuración
AUTORIDAD DASHBOARD: Loading · Cargado · Sin alertas
AUTORIDAD ALERTAS: Lista por urgencia · Detalle operativo · Cambiar estado (sheet) · 
  Filtros autoridad (sheet)
AUTORIDAD MAPA: Mapa solo lectura
AUTORIDAD STATS: Cargado · Sin datos

Modales globales (sobre cualquier pantalla): CreateAlertBottomSheet · 
  AlertPreviewBottomSheet · FiltersBottomSheet · ChangeStatusBottomSheet · 
  SuccessModal · RegistrationSuggestionModal · PermissionRationaleModal

REGLA: cada pantalla implementa sus estados de §4.4 (loading/cargado/vacío/error/offline) siempre que sea necesario. 
Cada flujo respeta los user flows F1–F18 de la documentación. 
La documentación completa está Habita_Wireframe completo — leela antes de construir UI.

## 16. Logos
Se dejo en la carpeta logos-borrar, los logos que se pueden usar o se pueden cambiar el color, hay que acomodarlos y borrar esta carpeta y actualizar este context.

## 17. Codigo
Haz comentarios cortos cuando sea necesario que no parezca ia no agregues iconos de ia a los comentarios.