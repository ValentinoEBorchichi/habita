# agt.md — Contexto del proyecto Habita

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
| Storage fotos | Firebase Storage | Fotos de alertas (signed URL V4; el cliente sube con expo-file-system) |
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
  Controllers/    # ReportsController (ruta api/reports — Bloque C), AuthController, UsersController, StatsController
  Hubs/           # ReportsHub.cs (SignalR, ruta /hubs/reports — Bloque C)
  Services/       # ReportService, ReputationService, NotificationService, StorageService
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

**Enums (atados a lógica/permisos/colores — NO configurables, se guardan como string vía `HasConversion<string>()`):**
- `UserRole`: Anonymous · Citizen · Authority
- `Priority`: Low · Medium · High (ex-`DangerLevel`, renombrado en **Camino A**; mismo semáforo alta=rojo/media=ámbar/baja=verde)
- `ReportStatus` (ex-`AlertStatus`, renombrado en **Bloque A**; strings guardados intactos): Pending · Verified · False · InProgress · Resolved · Cancelled
- `ValidationVote`: Confirm · Reject
- `NotificationType` (renombrado en **Bloque C**; string en DB, filas viejas reescritas por migración): ReportStatusChanged · NewReportNearby · ReportConfirmed · ReportResolved · ReputationChanged
- `OrganizationType`: Municipality · Police · Zoonosis · FireDepartment · EnvironmentalAgency · Other

> ⚠️ **Las categorías son TABLA (`Category`, ex-`FaunaCategory` — renombrada física y lógicamente en Bloque A) y pertenecen a un `Module`.** Contenido editable: se leen desde `GET /api/categories`, el cliente NO las hardcodea; ABM authority-only (Fase 10). La etiqueta visible es "Animal/Categoría".

**Multi-tenancy (Bloque B):** cada `Tenant` es un municipio/cliente con aislamiento de datos real. Entidades **por-tenant** (columna `TenantId` + filtro global de EF): `Report`, `Category`, `Organization`, `User` (User con columna pero **sin** filtro global — rompería el login por email; su aislamiento se logra porque ningún endpoint lista usuarios). Hijas de `Report` (`ReportValidation`/`Follow`/`StatusLog`): filtradas **por navegación** (`x.Report.TenantId`), sin columna propia. **Globales** (sin TenantId): `Module` (catálogo de producto), `Notification` (ya caller-scoped), `PushToken`/`RefreshToken`/`VerificationCode` (per-user), Identity Roles. Detalle en `§18`.

**Entidades:**
- `Tenant` (TABLA, PK int, **Bloque B**): Slug (UNIQUE), Name, IsActive, CreatedAt. Seedeada con **Tenant #1 = Resistencia** (`Tenant.DefaultId = 1`). Raíz de la jerarquía; no lleva TenantId.
- `User` (extiende IdentityUser): DisplayName, Zone?, ReputationPoints, AvatarUrl?, NotificationRadiusMeters (def 3000), Role (UserRole, espejo denormalizado), **TenantId (Bloque B; sin filtro global, sin `ITenantOwned` — se estampa explícito)**, CreatedAt. **AspNetUserRoles sigue siendo la fuente de verdad** para `[Authorize(Roles)]`.
- `Module` (TABLA, PK int, **Bloque A**; segundo módulo real en **Bloque D**): Key (slug UNIQUE, ej. "fauna"/"baches"), Name, IsActive, DisplayOrder, CreatedAt. Seedeada con **Fauna** (`Module.FaunaId = 1`) y **Baches** (`Module.BachesId = 2`, "Baches y calzada"). **Global (Bloque B): catálogo de producto tenant-agnóstico.**
- `Category` (TABLA, PK int; ex-`FaunaCategory`, renombrada en **Bloque A**): **TenantId (FK→Tenant, Bloque B)**, **ModuleId (FK→Module, Restrict)**, Name, Slug, IconKey (ícono Lucide), DisplayOrder, IsActive, CreatedAt. **Slug UNIQUE por tenant: índice compuesto `(TenantId, Slug)`.** Seedeada con **23 categorías** del módulo Fauna (mascotas/granja/silvestres/otro; **Camino A**, ids 1-23) + **4 de Baches** (**Bloque D**, ids 101-104: bache pequeño/grande, hundimiento de calzada, otro) en el Tenant #1; ampliable sin tocar código. **DisplayOrder agrupa DENTRO de un módulo, no globalmente** — cada módulo arranca su propio rango 10/20/30/90.
- `Organization` (TABLA, PK int): **TenantId (FK→Tenant, Bloque B)**, Name, Type (OrganizationType), IsActive. Seedeada con 5 organismos del Tenant #1 (orientados a Fauna). Para derivación futura.
- `Report` (PK Guid; ex-`Alert`, renombrada en **Bloque A**): **TenantId (FK→Tenant, Bloque B; `ITenantOwned`, se estampa solo)**, ReporterId, AnonymousReporterId?, **CategoryId (FK→Category)**, **OrganizationId? (FK→Organization, nullable)**, Priority (ex-DangerLevel), Status (ReportStatus), Latitude, Longitude, Address, Description?, PhotoUrl?, **MetadataJson? (columna `Metadata` JSONB — string crudo; el wire es genérico desde Bloque D — `JsonElement?` en `CreateReportRequest`/`ReportDetailDto`, ver `ReportMetadataJson.Parse` —, el shape de cada módulo vive documentado en `FaunaReportMetadata`/`BachesReportMetadata`, nada de EAV)**, ConfirmationsCount, FalseCount, CreatedAt, UpdatedAt
- `ReportValidation` (ex-`AlertValidation`): ReportId, UserId, Vote — **UNIQUE(ReportId, UserId)**. Aislada por tenant vía navegación a `Report`.
- `ReportFollow` (ex-`AlertFollow`): ReportId, UserId — **UNIQUE(ReportId, UserId)**. Ídem.
- `ReportStatusLog` (ex-`AlertStatusLog`): ReportId, AuthorityId?, NewStatus, InternalNote?. Ídem.
- `Notification`: UserId, Type, ReportId? (**el DTO expone `reportId` desde Bloque C**; antes `alertId`, wire congelado), Title, Body, Read
- `PushToken`: UserId, FcmToken (UNIQUE), Platform
- `RefreshToken` (PK Guid, **agregada en Fase 2**): UserId (FK→User, Cascade), TokenHash (UNIQUE, se guarda el **hash** SHA-256, nunca el token crudo), ExpiresAtUtc, CreatedAtUtc, RevokedAtUtc?, ReplacedByTokenHash?. Habilita revocación y rotación del refresh (`§8`). Guest no recibe refresh token.

**Índices Report:** (Latitude, Longitude) · Status · CreatedAt · ReporterId · **TenantId** (+ FKs CategoryId/OrganizationId auto).
**DeleteBehavior:** Report→Reporter/Category = Restrict · Category→Module = Restrict · Report/Category/Organization/User→Tenant = Restrict · Report→Organization = SetNull · validaciones/follows/logs→Report = Cascade (→User = Restrict) · Notification/PushToken→User = Cascade · Notification→Report = SetNull.

**Reputación (ReputationService):** +10/+15/+5/−5/−3 según eventos.

**Umbrales automáticos:** Verificada si ConfirmationsCount ≥ 3 · Falsa si FalseCount ≥ 2 y ConfirmationsCount < 1.

**Validación:** una por usuario (UNIQUE `AlertId+UserId` → 409). **Nadie valida su propio reporte** — el reporter registrado (`ReporterId`) o el guest creador (`AnonymousReporterId`) reciben **403** (integridad de reputación; al no poder auto-confirmarse, una alerta intacta sigue siendo borrable).

---

## 8. Seguridad

- JWT: access token 15min + refresh 7 días. Guest token 24h.
- `[Authorize(Roles = "...")]` en cada endpoint.
- `POST /reports` → cualquier token · `POST /reports/{id}/validate` → solo Citizen · `PUT /reports/{id}/status` → solo Authority.
- **Rate limiting** (Fase 11): fixed window nativo de ASP.NET Core, **5 intentos / 5 min por IP**,
  sin cola (429 directo). Aplicado solo a `POST /auth/login`, `POST /auth/guest/request-code` y
  `POST /auth/register/request-code` (los que verifican contraseña o disparan SMS/email).
- Firebase Admin private key solo en el servidor. Nunca en el cliente.
- Geocoding: la key vive en `appsettings` (`Geocoding:Key`), **nunca en el cliente**. Llamada
  server-side vía proxy (`GET /api/geocode`) — distinta de la key de Google Maps del cliente.
- Validación antifraude de fotos (Fase 12): antes de descargar `PhotoUrl` para leer su EXIF, se
  valida que la URL empiece con el prefijo del bucket de Firebase configurado (guard SSRF —
  sin esto, un `PhotoUrl` arbitrario mandado por el cliente haría que el servidor emita
  requests HTTP salientes a donde sea).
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
POST /api/auth/guest            → guest JWT (24h, rol Anonymous, sin user) ✅ implementado
POST /api/auth/register         → crea Citizen, devuelve access + refresh ✅ implementado
POST /api/auth/login            → valida credenciales, rol desde AspNetUserRoles ✅ implementado
POST /api/auth/refresh          → rota el refresh token, nuevo access ✅ implementado
POST /api/auth/forgot-password  → email de reset (mock en dev: loguea token), 204 ✅ implementado
POST /api/auth/reset-password   → 204 ✅ implementado

GET    /api/categories            → categorías activas de todos los módulos, mezcladas (público) ✅ implementado
GET    /api/categories/all        → todas, incl. inactivas (authority only) ✅ implementado — Fase 10
POST   /api/categories            → crear (authority only, moduleId obligatorio desde Bloque D, 409 si el slug existe) ✅ implementado — Fase 10 / Bloque D
PUT    /api/categories/{id}       → editar (authority only, slug y módulo inmutables) ✅ implementado — Fase 10
DELETE /api/categories/{id}       → baja lógica IsActive=false (authority only) ✅ implementado — Fase 10

GET    /api/modules               → módulos activos, ordenados (público) ✅ implementado — Bloque D

# Rutas renombradas a /api/reports en Bloque C (antes /api/alerts, congeladas hasta ese bloque).
GET    /api/reports               → lista con filtros (lat/lng/radius/category/priority/status)
GET    /api/reports/paged         → paginado real server-side (usada por la lista de autoridad) ✅ implementado — Fase 10
POST   /api/reports               → crear (transacción: Report + ReportStatusLog inicial; si hay
                                     foto, valida GPS+frescura del EXIF antes de guardar — 422 si
                                     falla, "reason" en Extensions) ✅ implementado — Fase 12
GET    /api/reports/{id}
DELETE /api/reports/{id}          → cancelar (soft delete, dueño o authority) ✅ implementado — Fase 6.2
POST   /api/reports/{id}/validate
PUT    /api/reports/{id}/status   → authority only
POST   /api/reports/{id}/follow
DELETE /api/reports/{id}/follow   → dejar de seguir ✅ implementado
GET    /api/reports/mine
GET    /api/reports/followed

GET    /api/users/me              → perfil del token (guest = sintético) ✅ implementado
PUT    /api/users/me
POST   /api/users/push-token

POST   /api/storage/upload-token  → URL firmada V4 de Firebase Storage para subir foto ✅ implementado

GET    /api/stats/summary         → authority ✅ implementado — Fase 9
GET    /api/stats/heatmap         → authority ✅ implementado — Fase 9
GET    /api/stats/by-category     → authority ✅ implementado — Fase 9
GET    /api/stats/export          → PDF, authority ✅ implementado — Fase 9

GET    /api/geocode?query=...     → coordenadas para el buscador de zona/dirección; nunca falla
                                     fuerte (sin key o sin resultado → 204) ✅ implementado — Fase 11

GET  /api/notifications           → centro de notificaciones in-app del caller ✅ implementado — Fase 8
PUT  /api/notifications/{id}/read → marca como leída (404 si no es del caller) ✅ implementado — Fase 8
```

---

## 12. Tiempo real (SignalR)

Hub: `ReportsHub` (ex-`AlertsHub`). **Bloque C descongeló el contrato:** ruta **`/hubs/reports`** (antes `/hubs/alerts`), métodos **`SubscribeToReport`/`UnsubscribeFromReport`** (antes `…Alert`) + `SubscribeToArea`/`UnsubscribeFromArea` (sin cambios). Eventos: **`ReportStatusChanged`** · **`ReportConfirmationsUpdated`** · **`NewReportNearby`** (antes `Alert*`/`New Alert*`). Payloads `ReportRealtimeStatus`/`NotificationDto` exponen **`reportId`** (antes `alertId`). Cliente conecta con JWT en el handshake; `signalrClient.ts` gestiona conexión/reconexión (const `ReportHubEvents`).

---

## 13. Cómo trabajar en el proyecto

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
EXPO_PUBLIC_SIGNALR_URL=http://localhost:5000/hubs/reports
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
```

**Backend (appsettings.Development.json o User Secrets):**
```json
{
  "ConnectionStrings": { "Default": "Host=...;Database=habita;..." },
  "Jwt": { "Key": "...", "Issuer": "habita-api", "Audience": "habita-app" },
  "Firebase": {
    "ProjectId": "...",
    "CredentialPath": "firebase-admin.json",
    "StorageBucket": "<bucket>.firebasestorage.app",
    "UploadUrlExpiryMinutes": 15
  },
  "Smtp": {
    "Host": "smtp.gmail.com",
    "Port": 587,
    "Username": "tu-cuenta@gmail.com",
    "Password": "<app-password-de-gmail>",
    "FromEmail": "tu-cuenta@gmail.com",
    "FromName": "Habita"
  },
  "Geocoding": {
    "Key": "<tu-key-de-Google-Geocoding-API>"
  }
}
```

> **Smtp (envío real de email):** habilita el código de verificación del registro y los emails de
> reset. Campos **exactos** que bindea `SmtpOptions`: `Host`, `Port`, `Username`, `Password`,
> `FromEmail`, `FromName` (display name opcional). **`User`/`From` NO existen** — usar esos nombres
> deja `Username` vacío y el backend cae a mock. Con Gmail: activá verificación en 2 pasos y generá
> una **contraseña de aplicación** (no tu contraseña normal); `FromEmail` debe ser la misma cuenta
> que `Username`. **Si `Host` o `Username` están vacíos, cae a `MockEmailSender`** (loguea el código
> en consola) → no rompe dev. Al arrancar, el backend loguea `Email sender: SMTP (...)` o `Mock (...)`
> para confirmar cuál quedó activo. El SMS de teléfono es siempre mock por ahora (`// TODO(Twilio)`).
> ⚠️ **Chequeado en la auditoría de Fase 11: el `appsettings.Development.json` local tenía `User`/
> `From` en vez de `Username`/`FromEmail`** — cae a mock en silencio. No se corrigió (es config
> local, no código); revisar si el registro por email no está llegando de verdad.

> **Geocoding (buscador de zona/dirección del mapa, Fase 11):** key de **Google Geocoding API**,
> **distinta** de la de Google Maps del cliente (`mobile/app.json`, esa está restringida al paquete
> Android y no sirve para llamadas server-side) — restringila por IP. Bindea `GeocodingOptions`
> (`Geocoding:Key`). **No es fail-fast como Firebase**: si falta, `GeocodingService` devuelve
> `null` en cada búsqueda (el buscador de categoría sigue andando igual, la de lugar simplemente no
> encuentra nada) — nunca bloquea el arranque ni tira 500.

---

## 15. Estado del proyecto (bitácora para próximas sesiones)

> Actualizar al cerrar cada fase. La sesión nueva lee acá qué hay hecho.

### ✅ Fase 1 — Modelo de datos (completada · 2026-06-15)

**Qué se hizo:**
- 6 enums en `Models/Enums/` (UserRole, DangerLevel, AlertStatus, ValidationVote, NotificationType, OrganizationType), guardados como **string** en Postgres.
- Entidades en `Models/`: `User` (+ Role, CreatedAt), `FaunaCategory` (tabla), `Organization` (tabla), `Alert`, `AlertValidation`, `AlertFollow`, `AlertStatusLog`, `Notification`, `PushToken`.
- `AppDbContext`: DbSets + `ApplyConfigurationsFromAssembly`. Config Fluent API en clases `IEntityTypeConfiguration<T>` separadas en `Data/Configurations/` (índices, UNIQUE, conversiones enum→string, DeleteBehavior sin cascadas en ciclo).
- Migration **`InitialCreate`** creada y aplicada. `dotnet-ef` instalado como tool local (`backend/dotnet-tools.json`, v10.0.8).
- Seed de tablas lookup (FaunaCategories ×6, Organizations ×5) vía **HasData** en la migration.
- Seed de runtime (`Data/DbSeeder.cs`, solo Development desde `Program.cs`): roles Identity (Anonymous/Citizen/Authority), usuario **autoridad@habita.com / Admin1234!** (Authority) + ciudadano demo **vecino@habita.com / Vecino1234!** (reporter de las alertas), y 3 alertas en Resistencia.
- Endpoint **`GET /api/categories`** (público): `CategoriesController` → `ICategoryService`/`CategoryService` → `CategoryDto`. Registrado en DI.
- Verificado en Postgres: 16 tablas, índices y UNIQUE OK, datos correctos. Build y tests (1) en verde.

**Cómo correr / verificar:**
- API: `cd backend && dotnet run --project Habita.API` (en Development aplica migrations + seed automáticamente).
- Migrations: `dotnet tool run dotnet-ef migrations add <Nombre> --project Habita.API` · `... database update`.
- DB local: Postgres 18 (servicio `postgresql-x64-18`), `habita`, user/pass `postgres/postgres`. Cliente: `C:\Program Files\PostgreSQL\18\bin\psql.exe`.

**Pendiente / próximas fases:**
- AlertsController + AlertService, validación/reputación, SignalR events, storage token, push, stats.
- Revisar IconKeys de FaunaCategory contra los íconos reales de Lucide al armar `constants/icons.ts` en el cliente.

### ✅ Fase 2 — Auth end-to-end (completada · 2026-06-15)

**Qué se hizo — Backend:**
- `AuthController` (todos los endpoints de `§11`): `guest` (24h, rol Anonymous, sin user en DB, sin refresh), `register` (crea Citizen), `login` (rol detectado), `refresh` (rotación), `forgot-password`/`reset-password` (Identity token providers; email **mockeado** en dev = loguea el token).
- `UsersController` → `GET /api/users/me` (`[Authorize]`): perfil real para Citizen/Authority; **sintético desde claims** para guest (Anonymous, sin fila en DB).
- Servicios: `IAuthService`/`AuthService` (lógica), `ITokenService`/`TokenService` (JWT + refresh con hash SHA-256), `IEmailSender`/`MockEmailSender`. Controllers delgados.
- **Sincronía de roles (resuelto el pendiente de Fase 1):** en register, `User.Role` (espejo) y `AspNetUserRoles` (fuente de verdad) se escriben en **una misma transacción** (`CreateAsync` + `AddToRoleAsync`, rollback si falla). El rol del JWT se lee SIEMPRE de `AspNetUserRoles` (`UserManager.GetRolesAsync`), nunca de `User.Role`.
- DTOs separados en `DTOs/Auth/` con validación **DataAnnotations** (sin libs nuevas en backend).
- Errores como **ProblemDetails** (RFC 7807): `AddProblemDetails()` + `GlobalExceptionHandler : IExceptionHandler` + `app.UseExceptionHandler()`. `AuthException` mapea a su status (401 credenciales, 409 email duplicado, 400 reset).
- **Entidad nueva `RefreshToken`** + `RefreshTokenConfiguration` + migración **`AuthRefreshTokens`** (ver `§7`). Lifetimes configurables en `JwtOptions` (access 15min, refresh 7d, guest 24h).

**Qué se hizo — App:**
- `AuthProvider` + `useAuth`: expone `user`, `role`, `isAnonymous`, `isAuthenticated`, `isLoading`, `signInAsGuest`, `signIn`, `signUp`, `signOut`, `refreshToken`. Tokens en **SecureStore**. **Bootstrap automático**: sin sesión → `signInAsGuest()` (App task #2).
- `apiClient.ts`: interceptor de request (Bearer) + de response (**401 → refresh único con cola → reintento**; si el refresh falla → limpia tokens y cae a guest vía `onAuthFailure`).
- Pantallas `(auth)/`: `login` (con **bloqueo cliente tras 3 intentos, 5 min** vía `useLoginLockout`), `register` (**2 pasos**), `forgot-password` (**3 pasos**). Validación inline con **react-hook-form + zod** (`@hookform/resolvers`, dep nueva justificada).
- `_layout.tsx`: `RootNavigator` enruta a `(citizen)` o `(authority)` según rol cuando carga el perfil. Placeholders mínimos `(citizen)/index` y `(authority)/index` para cerrar el flujo. **`ThemeProvider` ahora resuelve tema por rol** (authority = oscuro) y expone tokens (`theme/tokens.ts`).

**Cómo correr / verificar:**
- Backend (con Postgres arriba): `cd backend && dotnet run --project Habita.API` → aplica la migración `AuthRefreshTokens` y seedea en Development.
- Probar caminos (ver README §Auth): guest (`POST /api/auth/guest` → `GET /api/users/me`), registro, login authority (`autoridad@habita.com / Admin1234!`), refresh, reset (el token sale en los **logs** del backend en dev).
- App: `cd mobile && npm install && npx expo start`. Al abrir sin sesión entra como invitado; login con la autoridad rutea al panel oscuro.

**Pendiente / próximas fases:**
- `PUT /api/users/me`, `POST /api/users/push-token`; AlertsController, validación/reputación, SignalR, storage, push, stats.
- Email real de reset (hoy `MockEmailSender` loguea el token).
- Pantallas reales de `(citizen)`/`(authority)` (hoy son placeholders); tabs del `§4`.

### ✅ Fase 3 — Biblioteca de UI / Design System (completada · 2026-06-16)

**Qué se hizo — App (`mobile/`):**
- **Tokens (`src/theme/tokens.ts`)** — set completo y tipado fuerte de `§6`:
  escala primary 50→900, secondary(+100), semánticos, **severity low/med/high**
  (med con texto oscuro), superficies, texto, foregrounds *on-color*; spacing
  4/8/16/24/32/48/64, radius, **typography** (H1…Label con line-height y tracking)
  y `MIN_TOUCH_TARGET = 48`.
- **`ThemeProvider` + `useTheme`** — tema por rol (autoridad = oscuro); ahora
  expone `typography` y un helper `font(variant)`. Acepta `mode` para **forzar**
  un tema (lo usa el kitchen sink para mostrar claro y oscuro juntos).
- **Fuentes (`src/theme/fonts.ts`)** — **Plus Jakarta Sans** 400/500/600/700/800
  vía `@expo-google-fonts/plus-jakarta-sans` (carga con `expo-font`). El root
  `_layout.tsx` retiene el splash hasta que cargan (`expo-splash-screen`).
- **Íconos (`src/constants/icons.ts`)** — registro Lucide completo de Foundations
  §7.5 + claves de fauna; helpers `getCategoryIcon`/`resolveCategoryIconKey`.
  **Verificado**: las 6 IconKeys del seed de `FaunaCategory`
  (`turtle`, `squirrel`, `rat`, `worm`, `bird`, `paw-print`) existen en
  `lucide-react-native@1.17.0`.
- **Componentes (`src/components/ui/`, barrel `index.ts`)** — 20 piezas:
  `Typography`, `Icon`, `Button` (primary/secondary/tertiary/destructive/icon +
  loading/disabled), `Input` (text/password/textarea + focus/error/disabled +
  validación inline), `ControlledTextField` (wrapper RHF sobre `Input`),
  `SearchBar`, `FilterChip`, `SeverityBadge` (color+ícono+texto), `StatusBadge`
  (activa/verificada/en_camino/resuelta/falsa), `AlertCard` (citizen/authority,
  level, withPhoto, estados skeleton/reciente/propia/resuelta), `Card`,
  `BottomSheet` (drag handle, swipe-to-close, máx 90%), `FAB` (regular/extended/
  disabled), `NavBar` (3 y 4 tabs, claro/oscuro), `NotificationItem` (3 tipos),
  `StatCard`, `EmptyState`, `Skeleton` (shimmer), `Banner`, `Toast`
  (`ToastProvider`/`useToast` + `ToastView`), `Modal`. Reglas aplicadas: tokens
  siempre, targets ≥48px, color nunca solo.
- **Logos** — `assets/images/logo/` (isotipo color/white, horizontal, vertical,
  adaptive-foreground), `assets/icon.png` (app icon 1024 opaco) y **splash** con
  el isotipo blanco sobre verde de marca (`app.json`). Carpeta `logos-borrar/`
  eliminada.
- **Kitchen sink (`app/kitchen-sink.tsx`)** — pantalla temporal que renderiza
  todos los componentes en **ambos temas**; link de acceso en los placeholders.
- Auth: `Button` viejo (variant `ghost`) y campos password migrados al nuevo
  contrato (`tertiary`, `type="password"`).

**Cómo correr / verificar:**
- `cd mobile && npm install && npx expo start`. En las pantallas de ciudadano o
  autoridad, tocar **"Ver biblioteca de UI"** (o ruta `/kitchen-sink`).
- Calidad: `npx tsc --noEmit` y `npx eslint app src` → en verde (solo 2 warnings
  preexistentes de `import/no-named-as-default-member` en `lib/`).

**Pendiente / próximas fases:**
- Quitar el kitchen sink (y su link) antes de release.
- Construir las pantallas reales sobre estos componentes; conectar AlertsController
  (validación/reputación), SignalR, storage, push, stats.

### ✅ Fase 4 — Pantallas + navegación conectadas al API (completada · 2026-06-16)

**Qué se hizo — App (`mobile/`):**
- **Routing (expo-router, file-based):** layouts de grupo `(citizen)` y
  `(authority)` (cada uno Stack), tabs anidados `(tabs)` con **NavBar de Fase 3**
  vía `tabBar` custom (`components/screens/RouterTabBar.tsx`, íconos Lucide §7.5,
  ruta activa resaltada): ciudadano 3 tabs (Mapa·Alertas·Perfil), autoridad 4
  (Panel·Alertas·Mapa·Stats). Detalle compartido (`§4.2`) en `(citizen)/alert/[id]`
  y operativo en `(authority)/authority/alert/[id]`. Se eliminaron los
  placeholders `(citizen)/index` y `(authority)/index`.
- **Deep links:** `habita://alert/{id}` → detalle ciudadano ·
  `habita://authority/alert/{id}` → detalle operativo. La ruta de autoridad usa
  segmento **literal** `authority/` para no colisionar con la de ciudadano
  (los grupos `()` son transparentes en la URL). Scheme `habita` en `app.json`.
- **Data layer (`UI → hooks (TanStack Query) → services → API`):**
  `features/alerts` (service+hooks+mappers+`components/AlertListItem`+
  `AlertDetailView`), `features/categories`, `features/authority` (stats),
  `features/profile`, `features/map/useUserLocation` (GPS real con
  `expo-location`). Tipos/DTOs y enums (`DangerLevel`/`AlertStatus`/`CategoryDto`/
  `AlertListItemDto`/`AlertDetailDto`/`StatsSummaryDto`) en `types/api.ts`.
- **Backend de alertas/stats pendiente → mock fallback:** los services pegan a
  los endpoints reales de `§11`; ante **404/501** (`lib/network.isNotImplemented`)
  caen a fixtures de dev (`features/alerts/mocks.ts`, marcados `TODO Fase 4+`).
  **Categorías y perfil usan datos reales.** Los **errores de red** propagan
  (no caen al mock) y disparan el estado offline.
- **Estados `§4.4` por pantalla** (`components/screens/states.tsx`:
  `QueryStates`/`ScreenError`/`OfflineNotice`/`GpsNotice`): loading (Skeleton),
  cargado, vacío, error (+Reintentar), offline (cache + "última actualización"),
  y GPS no disponible en el mapa de ciudadano.
- **Mapas = placeholder** (`components/screens/MapPlaceholder.tsx`, markers por
  severidad). El mapa interactivo y **crear alerta** quedan para **Fase 6**
  (el FAB existe y se deshabilita offline; tocar avisa "próxima fase").
- **Acceso inicial fiel al mockup (sección A):** **NO hay guest automático.**
  Splash → si hay sesión guardada se restaura y se rutea por rol (sin onboarding);
  si no hay sesión → Onboarding (`app/onboarding.tsx`, copy/íconos de A2/A3/A4,
  flag "visto" en `features/onboarding/storage.ts`: si ya se vio, abre directo en
  A4). En **A4 "Las autoridades responden"** el usuario decide con dos botones:
  **"Reportar sin cuenta"** → `signInAsGuest()` → Mapa (F1) · **"Crear cuenta"**
  → Registro (F5). "Saltar" solo en A2/A3 y salta a A4. `signOut`/refresh fallido
  → limpian sesión → vuelven a A4 (sin re-loguear como guest). El perfil anónimo
  solo muestra el CTA "Creá tu cuenta" (F4).

**Pantallas construidas (todas con sus estados):**
- Ciudadano: Onboarding · Mapa (loading/cargado/vacío/error/offline/GPS) ·
  Alertas (Cercanas/Seguidas) · Perfil (+ CTA registro para anónimo) ·
  Detalle de alerta (mode anon/registered) · Editar perfil · Mis reportes (historial).
- Autoridad: Dashboard · Alertas por urgencia (+filtros) · Mapa (read-only) ·
  Stats (período + heatmap/charts placeholder + exportar PDF) · Detalle operativo
  (cambiar estado + nota; bloqueado si resuelta/falsa).
- Auth (de Fase 2, integradas al flujo): login · registro · recuperar contraseña.

**Pendiente / próximas fases:**
- **Fase 6:** mapa interactivo (`react-native-maps`) + flujo de **crear alerta**
  (cámara/galería, GPS, subida de foto).
- **Backend (Fase 4+ real):** `AlertsController`/`StatsController` + DTOs;
  al llegar, **quitar el mock fallback** (`features/alerts/mocks.ts` y los
  `catch (isNotImplemented)`), `PUT /api/users/me` (hoy 404 → toast de error).
- SignalR (tiempo real en mapa/estados), push (FCM), storage token, reputación.
- Quitar kitchen sink antes de release.

### ✅ Fase 4.1 — Auditoría vs mockup + Reputación F14 (completada · 2026-06-17)

Auditoría pantalla por pantalla contra las 51 frames del mockup (A1–K2). Corregido:

**Reputación F14 (Parte 1):**
- `src/features/profile/reputation.ts`: 4 niveles por umbral —
  **Nuevo (0–30) · Vecino activo (31–80) · Confiable (81–150) · Referente (151+)** —
  con nivel actual, próximo nivel + umbral y progreso (%).
- Perfil G1: card con **badge de nivel** + "Próximo: <Nivel> (umbral)" + **barra de progreso**.
- Detalle E1/E2/I2: el reporter muestra el **nombre del nivel** ("Reputación: Confiable"),
  no los puntos crudos.

**Gaps cerrados (Parte 2):**
- **C8 Alert Preview sheet** (`features/alerts/components/AlertPreviewSheet.tsx`): tap en
  marker → preview (foto/tipo/nivel/tiempo) + "Ver más" → detalle. (Mapa autoridad J1 sigue
  yendo directo al detalle, como el mockup.)
- **G4 Configuración** como pantalla propia (`app/(citizen)/profile/settings.tsx`): **slider
  real 100m–5km** (`components/ui/Slider.tsx`, PanResponder, sin dep nueva) + toggles de fauna
  (`Switch`) + Privacidad. Se sacó radio/fauna de **Editar perfil** (G2), que ahora solo tiene
  avatar + "Cambiar foto" (subida real = Fase 6) + nombre + zona.
- **E3** "Ya confirmaste esta alerta" como estado propio (tarjeta + solo Compartir).
- **I3** nota interna **obligatoria** en "Resuelto" y motivo **obligatorio** en "Falsa"
  (validado en el form; "En camino" sigue con nota opcional).
- **B3** checklist de contraseña en vivo (✓ 8+ caracteres · ○ 1 número).
- UX/copys: E1 anónimo = solo "Compartir"; E2 prompt "¿Seguís viendo al animal?" + "Lo confirmé";
  "Compartir" como botón al pie; alerta propia con **borde izquierdo** (en vez de tag "Tuya");
  G1 filas "Mis reportes" + "Configuración"; I2 link "+ Agregar nota interna" + acciones al pie
  (sin scroll en pantallas normales); copys "Buscar zona o animal", "Hola, <organismo>",
  stat "Urgentes" (en rojo de severidad) en el dashboard.

**⚠️ Conocidos (dejados a propósito para fases futuras):**
- **B6/B7 — código de recuperación de 6 dígitos + timer "Reenviar"**: el backend emite un
  **token** de reset (no un código numérico), así que hoy se pega el token en un campo. Queda
  pendiente hasta alinear con backend (cambiar a código de 6 dígitos).
- **Stats — Exportar PDF y heatmap real**: dependen de `StatsController` (**Fase 9**). Hoy el
  heatmap es un placeholder por hora y "Exportar PDF" muestra toast de error/reintento.
- **A1 Splash 2s**: el redirect es inmediato al resolver sesión (sin espera de 2s). Decisión
  de producto: se deja así.
- **Mutaciones reales** (validar/seguir/cambiar estado/`PUT users/me`/guardar config y prefs de
  fauna): pegan a endpoints aún no implementados → hoy responden 404 y muestran toast de error.
  Las preferencias de fauna del G4 son **solo locales** hasta que exista el endpoint.
- **Subida de foto** (avatar "Cambiar foto" y foto de alerta): **Fase 6**.

### ✅ Camino A — Prioridad + categorías ampliadas (completada · 2026-06-21)

> Cambio de producto: la app ya no es solo fauna silvestre peligrosa; también cubre
> mascotas, perdidos, animales de ruta/granja. El eje "nivel de peligro" pasa a ser
> **"Prioridad"** (clasificador genérico) y se amplía la lista de categorías.

**Qué se hizo — Backend:**
- **Enum `DangerLevel` → `Priority`** (valores `Low/Medium/High` intactos, mismo semáforo).
  Renombrados: `Models/Enums/Priority.cs`, `Alert.Priority`, `AlertConfiguration` (sigue
  guardándose como string), `DbSeeder`.
- **Migración `CaminoA_PriorityAndCategories`** (creada, **no aplicada** todavía):
  `RenameColumn DangerLevel → Priority` en `Alerts` (**rename puro, sin pérdida de datos**:
  los strings `Low/Medium/High` se conservan) + `UpdateData`/`InsertData` de categorías. `Down`
  reversible.
- **Seed de `FaunaCategories` ampliado a 23** (HasData). Se **mantienen los ids 1–6** (las
  alertas demo referencian CategoryId 2/3/4); las nuevas van **desde el id 7**. Reasignados:
  Yacaré `turtle`→`fish` (libera turtle para Tortuga) y "Ave"→"Ave silvestre" `bird`→`feather`
  (libera bird para Pájaro doméstico). `DisplayOrder` agrupa: **mascotas 10s · granja/ruta 20s ·
  silvestres 30s–40s · otro 90**. Todas `IsActive`.
- **IconKeys** verificados contra `lucide-react-native@1.17.0`. Set de animales de Lucide es
  chico → varios usan **fallback genérico** (anotado en `FaunaCategoryConfiguration` con leyenda
  ✅ propio / ◑ aproximado / ⚠️ fallback). Fallbacks: Gallina=`egg`, Vaca=`milk`,
  Chancho=`piggy-bank`, Caballo/Cabra/Oveja/Lagarto/Zorro/Murciélago=`paw-print`, Yacaré=`fish`,
  Mono carayá=`squirrel`, Serpiente=`worm`, Comadreja=`mouse`, Alacrán=`bug`.
- **Nombre interno de la tabla:** se **deja `FaunaCategory`/`FaunaCategories`** (no es user-facing;
  el API ya expone `categories`/`CategoryDto`). Solo cambia la etiqueta visible a "Animal".

**Qué se hizo — App (`mobile/`):**
- Tipos espejo: `DangerLevel`→`Priority`, campo `dangerLevel`→`priority`, `AlertFilters.level`→
  `priority` (`types/api.ts`, `mappers.ts`, `mocks.ts`, `alertsService`, `AlertListItem`,
  `AlertPreviewSheet`, `AlertDetailView`, mapas/índice autoridad).
- **UI "Peligro/Nivel de peligro" → "Prioridad/Nivel de prioridad"** en filtros (C7 ciudadano,
  I4 autoridad) y a11y de `SeverityBadge`. El componente y `SeverityLevel` mantienen su **nombre
  interno**; **colores del semáforo sin cambios**.
- `constants/icons.ts`: registrados los IconKeys nuevos (`dog`, `cat`, `rabbit`, `egg`, `feather`,
  `milk`, `piggy-bank`, `mouse`, `bug`, `fish`); los no registrados caen a `paw-print`.
- **Selector/filtro de categorías agrupado** por DisplayOrder (`features/categories/groups.ts`:
  `groupCategories`/`filterCategories`) con **scroll** (BottomSheet no scrollea solo) y **búsqueda
  rápida**. Con ~23 ítems no rompe el layout.
- **Selector cerrado confirmado:** no existe `POST /api/categories` ni UI para crear categorías;
  todo sale de `GET /api/categories`. El texto libre de "Otro" (aclarar el animal) irá a
  `Description` y **no crea categoría** — se cablea en el flujo de **crear alerta (Fase 6)**.

**Cómo correr la migración (cuando tengas Postgres arriba):**
```
cd backend
dotnet tool restore                                   # asegura dotnet-ef local (v10.0.8)
dotnet tool run dotnet-ef database update --project Habita.API
```
En Development, `dotnet run --project Habita.API` también aplica migraciones + seed al arrancar.
Para revertir: `... database update AuthRefreshTokens`. La migración es `CaminoA_PriorityAndCategories`.

**Pendiente / futuro — Camino B (NO implementado):**
- Nuevo eje **"tipo de situación"** por alerta: silvestre / perdido / herido / suelto / muerto.
- Según el tipo, **derivación a `Organization`** (la FK `Alert.OrganizationId?` ya existe para esto).
- Implica: enum/tabla nueva + campo en `Alert` + DTO + selector en crear-alerta (paso nuevo) +
  filtros. Queda fuera de Camino A a propósito.
- Texto libre de "Otro": persistirlo en `Description` (o campo aparte) al construir crear-alerta (Fase 6).

### ✅ Fase 5 — API de alertas completo (backend) (completada · 2026-06-22)

> Cierra el backend de alertas/validación/reputación/storage. Con esto la app puede
> **apagar el mock fallback** de la Fase 4 y funcionar con datos reales (ver al final).

**Qué se hizo — Backend (`backend/`):**
- **`AlertsController`** (`§11`, controllers delgados): `GET /api/alerts` (filtros
  `lat/lng/radius/category/priority/status`), `POST /api/alerts`, `GET /api/alerts/{id}`,
  `POST /api/alerts/{id}/validate`, `PUT /api/alerts/{id}/status`,
  `POST`/`DELETE /api/alerts/{id}/follow`, `GET /api/alerts/mine`, `GET /api/alerts/followed`.
- **`UsersController`** completado: `PUT /api/users/me` (patch; rechaza guest) y
  `POST /api/users/push-token` (upsert por `FcmToken` UNIQUE; rechaza guest). `GET /me`
  movido a `IUserService` (sigue sintético para guest). **`StorageController`** →
  `POST /api/storage/upload-token`.
- **`AlertService`** (partial: `AlertService.cs` comandos + `AlertService.Queries.cs` lecturas,
  ambos < 200 líneas): crear (cualquier token; valida `CategoryId` activo y `OrganizationId?`;
  el texto de "Otro" va a `Description`), listado con **filtro por radio** (bounding-box en SQL
  vía índice `(Lat,Lng)` + Haversine exacto en memoria → `DistanceMeters`, orden nearest-first),
  validar (**solo Citizen**, una por usuario por UNIQUE → `409`; recomputa
  `ConfirmationsCount/FalseCount` y evalúa transición automática), cambiar estado (**solo
  Authority**; inserta `AlertStatusLog`; bloquea si ya está Resolved/False → `409`), seguir/dejar
  de seguir (idempotente). Helpers `GeoDistance` y `AlertMapper` separados.
- **Transición automática** (sólo desde `Pending`): **Verified** si `Confirmations ≥ 3` ·
  **False** si `Rejects ≥ 2` y `Confirmations < 1`. No escribe `AlertStatusLog` (las
  auto-transiciones no tienen autoridad).
- **`ReputationService`** (`§7`, valores fijos): **+15** Resolved (autoridad) · **+10** Verified
  (auto o autoridad) · **+5** emitir validación · **−3** False por comunidad · **−5** False por
  autoridad. Se acreditan **una vez** en la entrada al estado. **Reporter guest = no-op**
  (sin fila en DB); puntos **clamp a 0**. La autoridad no acumula.
- **`StorageService`**: `IStorageService` + **`FirebaseStorageStub`** (marcado `TODO`, devuelve
  URL/token placeholder; **no** es un grant real). Se cambia por Firebase Admin SDK sin tocar
  controller. Registrado en DI.
- **DTOs separados** (`DTOs/Alerts`, `DTOs/Users`, `DTOs/Storage`): request con DataAnnotations
  (incl. `ChangeStatusRequest : IValidatableObject` → nota interna obligatoria en **Resuelto** y
  motivo en **Falsa**). `AlertListItemDto`/`AlertDetailDto` **espejo exacto** de
  `mobile/src/types/api.ts` (categoría **aplanada** Id+Name+IconKey, `Priority`/`Status` string,
  `DistanceMeters`, `IsMine`/`IsFollowing`/`HasValidated`). Reporter guest → `"Vecino anónimo"`,
  reputación 0.
- **Autorización por rol** en cada endpoint (`§8`/`§9`): crear = `Anonymous,Citizen`
  (autoridad **no** crea) · validar/seguir/mine/followed = `Citizen` · cambiar estado =
  `Authority` · `PUT users/me` y `push-token` rechazan Anonymous · upload-token =
  `Anonymous,Citizen`.
- **Enums como string** en JSON (`JsonStringEnumConverter` global en `Program.cs`) para casar el
  contrato del cliente (`'High'`/`'Pending'`/`'Confirm'`). Errores con **ProblemDetails** vía
  `AppException` (nuevo, genérico) + `GlobalExceptionHandler`.
- **Modelo:** `Alert.ReporterId`/`Reporter` ahora **nullable** (guest sin fila en DB). Migración
  **`AlertReporterNullable`** (rename de columna a nullable, `Down` reversible, sin pérdida de
  datos). `ClaimsPrincipalExtensions` (`GetUserId`/`GetRole`/`IsAnonymous`).
- **Tests xUnit (13, en verde)** sobre **SQLite in-memory** (aplica UNIQUE; EF InMemory no →
  paquete `Microsoft.EntityFrameworkCore.Sqlite` agregado a `Habita.Tests`): doble validación
  bloqueada (`409` en servicio + `DbUpdateException` por el índice UNIQUE), umbrales
  (3 confirmaciones→Verified, 2 rechazos→False, 2 confirmaciones siguen Pending), reputación
  (+10/+15/+5/−3/−5 y clamp), reporter guest auto-verifica sin romper, cierre bloqueado.

**SignalR — DIFERIDO a Fase 7** (decisión de esta fase): **no** se emiten eventos todavía.
La lógica deja **puntos de enganche** marcados con `// hook(Fase 7): emit SignalR …` en
`AlertService` (crear → `NewAlertNearby`, validar → `AlertConfirmationsUpdated`/`AlertStatusChanged`,
cambiar estado → `AlertStatusChanged`). Inyectar `IHubContext<AlertsHub>` y emitir ahí.

**Cómo correr / verificar:**
- Migración (con Postgres arriba): `cd backend && dotnet tool restore && dotnet tool run dotnet-ef
  database update --project Habita.API` (aplica `CaminoA_PriorityAndCategories` + **`AlertReporterNullable`**).
  En Development, `dotnet run --project Habita.API` también migra + seedea al arrancar.
- Tests: `cd backend && dotnet test`. **Los 13 tests de `AlertService`/`ReputationService` corren
  sin Postgres** (SQLite in-memory). `HealthEndpointTests` (integración) **requiere Postgres**
  arriba: bootea la app real → `DbSeeder`; sin DB falla por conexión (no por esta fase).
- Probar API: login authority (`autoridad@habita.com / Admin1234!`) para `PUT status`; ciudadano
  (`vecino@habita.com / Vecino1234!`) para validar/seguir; guest para crear.

**⚠️ Conocidos:**
- `FirebaseStorageStub` devuelve placeholders (no sube nada). Reemplazar por Firebase Admin SDK
  (config `"Firebase"` de `§14`).
- Aviso NuGet **NU1903** (vulnerabilidad en `SQLitePCLRaw` transitivo de EF Sqlite) **solo en el
  proyecto de tests**; no afecta a la API ni a producción.
- `POST /alerts` con guest **no** vincula el reporte al registrarse (ReporterId queda null);
  el linking de `§3.2` queda para cuando se implemente la conversión guest→permanente.

**Pendiente / próximas fases:**
- **Fase 6:** mapa interactivo + crear alerta (cámara/galería, GPS, subida real con el
  upload-token). **Fase 7:** SignalR (enganchar los hooks). **Fase 9:** `StatsController`.
  Push real (FCM) con los `PushToken` guardados. Email real de reset.

### ✅ Fase 6 — Mapa interactivo + crear alerta (ciudadano) (completada · 2026-06-26)

> El corazón del flujo del ciudadano: abrir app → reportar animal → verlo en el mapa, de
> punta a punta. **Nota:** en esta fase la foto era STUB (FirebaseStorageStub de Fase 5); la
> **subida real a Firebase** y el botón de recentrar se hicieron en **Fase 6.1** (ver abajo).
> Una alerta sin foto sigue siendo válida.

**Qué se hizo — App (`mobile/`):**
- **Mapa interactivo real** (`features/map/components/AlertMapView.tsx`, reemplaza
  `MapPlaceholder` en `app/(citizen)/(tabs)/index.tsx`): `react-native-maps` con **markers por
  prioridad** (colores semáforo §6), **pulse en markers recientes (≤60s)**, **marker propio
  destacado** (borde primary + más grande) y **punto del usuario en secondary** (§6). Tap en
  marker → `AlertPreviewSheet` (C8, reusado) → "Ver más" → detalle. Filtros (sheet **inline**
  del índice, no había `FiltersBottomSheet`) y estados **§4.4** (loading/cargado/vacío/error/
  offline/GPS) conservados; el vacío se muestra **sobre** el mapa vivo.
- **Hooks nuevos** (UI → hooks → services → API): `useNearbyAlerts` (wrapper sobre `useAlerts`,
  **misma `queryKey`** → mapa y lista comparten cache; punto único para enganchar SignalR en
  Fase 7), `useAlertMap` (derivación **pura**: markers + región inicial; recencia vía
  `isWithinMs` en `mappers.ts` para no romper la regla de pureza del React Compiler),
  `useCreateAlert` (mutación central). `useCategories` ya existía → reusado.
- **Crear alerta** (`features/alerts/components/createAlert/`), abierto desde el FAB del mapa
  (remount por `key` → draft fresco cada vez). Estructura (todos < 200 líneas, §5):
  `CreateAlertBottomSheet.tsx` = **orquestador liviano** (pasos + submit + modales);
  **`useAlertComposer.ts`** = lógica device-facing (cámara/galería con `expo-image-picker`,
  GPS + reverse-geocode con `expo-location`, flujo de rationale de permisos);
  `CreateAlertFooter.tsx` = navegación por paso; sub-pasos `PhotoStep`/`CategoryPriorityStep`/
  `LocationStep`. **0 campos obligatorios salvo categoría** (métrica MVP <40s):
  - **Paso 1 Foto (opcional):** cámara/galería con `expo-image-picker`. Permiso cámara →
    `PermissionRationaleModal`. Sin foto se sigue igual.
  - **Paso 2 Categoría + prioridad:** selector **cerrado** desde `GET /api/categories`, agrupado
    por DisplayOrder (`groupCategories`/`filterCategories` de Camino A) + búsqueda. **"Otro"**
    habilita texto libre opcional → `Description`. Selector de prioridad (default Media).
  - **Paso 3 Ubicación:** GPS background desde el `initialCoords` del mapa + reverse-geocode;
    fallback a **dirección manual**; descripción opcional; toggle **"notificar vecinos"** (local).
    Permiso ubicación → `PermissionRationaleModal`.
- **Optimistic UI** (`useCreateAlert.onMutate` inserta en los caches `list`), **modal de éxito**
  con auto-cierre 2s (`CreateAlertSuccessModal`), y si el reporter es **anónimo** →
  `RegistrationSuggestionModal` (→ F5). En error: rollback del optimistic + toast, **el draft no
  se pierde** (el sheet no se cierra hasta el éxito).
- **Tras crear:** `onSettled` invalida `alertKeys.all` → la alerta nueva aparece en mapa, lista,
  mine y followed (tarea 4). `alertsService.create` → `POST /api/alerts` (Fase 5).
- **Foto = stub (reemplazado en Fase 6.1):** en esta fase `storageService.uploadPhoto` pedía
  `POST /api/storage/upload-token` y usaba el `uploadUrl` placeholder como `PhotoUrl`, **sin** PUT
  binario. La foto nunca bloquea el envío (si falla, sigue sin foto). Subida real → Fase 6.1.
- **Config (`app.json`):** plugin **`expo-image-picker`** (permisos cámara/fotos) y placeholder
  **`android.config.googleMaps.apiKey`**.
- **Tipos espejo** (`types/api.ts`): `CreateAlertRequest`, `UploadTokenRequest/Response`.

**⚠️ GOOGLE MAPS KEY (Android) — leer antes de probar en Android:**
`react-native-maps` usa **Google Maps en Android**, que necesita una **API key real** en
`app.json` (`android.config.googleMaps.apiKey`). **SIN la key el mapa sale GRIS / en blanco en
Android (emulador incluido).** La **key real ya está puesta** en `app.json` (Fase 6.1).
**iOS usa Apple Maps y no necesita key** → ahí el mapa renderiza igual. (También documentado en
un comentario en `AlertMapView.tsx`.)

**Cómo correr / verificar:**
- `cd mobile && npm install && npx expo start` (requiere **development build**, no Expo Go, por
  `react-native-maps` + permisos nativos). Backend de Fase 5 arriba para datos reales.
- Flujo: abrir como invitado → Mapa → FAB → 3 pasos → Publicar → modal de éxito → la alerta
  aparece en el mapa. Sin foto y sin GPS también funciona (dirección manual).
- Calidad: `npx tsc --noEmit` ✅ y `npx eslint app src` ✅ (solo 3 **warnings preexistentes**:
  RHF `watch` en `register.tsx` y 2 de `axios` en `lib/`).

**Pendiente / próximas fases:**
- ✅ **Foto real con Firebase** — hecho en **Fase 6.1** (ver abajo).
- ✅ **Google Maps API key (Android)** — key real puesta en **Fase 6.1**.
- **Toggle "notificar vecinos" → backend:** hoy es **solo local** (el DTO `CreateAlertRequest`
  no tiene el campo). Cablearlo cuando exista el fan-out **`NewAlertNearby`** (Fase 7/8, SignalR).
- **SignalR (Fase 7):** mapa/estados en vivo. Enganche centralizado en `useNearbyAlerts` +
  hooks marcados en `AlertService` (backend).
- **Linking guest→permanente:** la alerta creada como guest queda con `ReporterId` null y no se
  vincula al registrarse (pendiente de §3.2, ya anotado en Fase 5).
- **Mapa de autoridad (J1)** sigue siendo `MapPlaceholder` (read-only, fuera del alcance de esta
  fase, centrada en el ciudadano).

### ✅ Fase 6.1 — Firebase Storage real + Google Maps + fixes de prueba en celular (completada · 2026-06-27)

> Se prendió la subida de fotos de verdad (se apagó el stub), se puso la API key real de Google
> Maps, y probando en un celular real se cazaron y arreglaron 3 cosas de la Fase 6.

**Qué se hizo — Backend (`backend/`):**
- **Firebase Storage real** (reemplaza `FirebaseStorageStub`): `FirebaseStorageService` firma una
  **URL V4 (signed URL)** con `Google.Cloud.Storage.V1` `UrlSigner` desde el service-account
  (`firebase-admin.json`, gitignored) — la private key **nunca** sale del server (§8). El cliente
  hace el PUT directo a esa URL. `POST /api/storage/upload-token` devuelve `uploadUrl` (PUT
  firmado, corto) + `publicUrl` (permanente, endpoint `firebasestorage.googleapis.com/.../o/…?alt=media`,
  gobernado por las Storage Rules) + `objectPath` + `expiresAtUtc`. El `publicUrl` se guarda como
  `Alert.PhotoUrl`.
- **`FirebaseOptions`** (`Configuration/`): `ProjectId`, `CredentialPath`, `StorageBucket`,
  `UploadUrlExpiryMinutes` (def 15). Fail-fast al arrancar si falta algo o no existe el credencial
  (§14). `TestAppFactory` inyecta config dummy para los tests de integración.
- **Bug "Seguidas" (HTTP 500 → "No pudimos cargar la información"):** `AlertService.Queries.FollowedAsync`
  hacía `.Select(f => f.Alert).Include(a => a.Category)` — **EF Core ignora un `Include` después de
  un `Select`**, así que `Category` llegaba `null` y el mapper reventaba con NRE. Arreglado: se
  incluye `Alert.Category` por la navegación del follow **antes** de proyectar y el mapeo corre en
  memoria (se preserva el orden por fecha de seguimiento). Test de regresión agregado
  (`Followed_returns_the_alert_with_its_category_loaded`; **15 tests en verde**).

**Qué se hizo — App (`mobile/`):**
- **Bug "la foto no aparece":** la alerta se publicaba bien pero la foto nunca se veía. El mapeo de
  `photoUrl` estaba **correcto de punta a punta**; el problema era la subida: `storageService`
  usaba `fetch(uri).blob()` + `PUT blob`, patrón que en Android sube seguido un **body vacío (HTTP
  200 pero objeto de 0 bytes)**. Cambiado a **`expo-file-system/legacy` `uploadAsync` con
  `BINARY_CONTENT`**, que stremea los bytes reales nativamente; se valida `status` 2xx. Ver
  **§17 (gotchas)**. `expo-file-system (~56.0.8)` ya venía con `expo` → sin rebuild nativo.
- **Botón "volver a mi ubicación" en el mapa:** botón flotante (ícono Lucide `locate`) en la
  esquina inferior derecha, **encima del FAB**, que hace `animateToRegion` a la ubicación del
  usuario. Aparece solo con GPS disponible. `AlertMapView` ahora tiene `ref` al `MapView`; ícono
  `locate` (`LocateFixed`) registrado en `constants/icons.ts`.
- **Google Maps API key real** puesta en `app.json` (Android ya no sale gris).

**Cómo correr / verificar:**
- Backend: configurar la sección `"Firebase"` (§14) + `firebase-admin.json` en la raíz de
  `Habita.API`. `dotnet test` → 15/15.
- App: `cd mobile && npm install && npx expo run:android` (development build). Sacar foto real →
  publicar → la foto se ve en lista y detalle. En el mapa, alejarse y tocar el botón de recentrar.
- Calidad: `npx tsc --noEmit` ✅ · `npx eslint` (archivos tocados) ✅ · backend build ✅.

**Pendiente / próximas fases:**
- Si una foto **subió pero no se ve**, revisar las **Storage Rules** (lectura pública de objetos
  subidos por signed URL, que **no** llevan download token de Firebase) — ver §17.
- **Avatar / foto de perfil:** cuando se implemente, reusar el mismo patrón de subida (§17).
- SignalR (Fase 7), StatsController + PDF (Fase 9), push real (FCM), linking guest→permanente.

### ✅ Fase 6.2 — Buscador del mapa + eliminar alerta (soft delete) (completada · 2026-06-28)

> Dos mejoras de producto del flujo ciudadano: buscar alertas por animal en el mapa, y poder
> eliminar (cancelar) un reporte propio recién creado.

> ⚠️ **MIGRACIÓN PENDIENTE DE APLICAR:** `AlertCancellation` (agrega `Alert.AnonymousReporterId`).
> Aplicar con `cd backend && dotnet tool run dotnet-ef database update --project Habita.API`
> (o `dotnet run` en Development la aplica al arrancar). Reversible (`Down` dropea la columna).

**Qué se hizo — App (`mobile/`): buscador del mapa**
- `SearchBar` del mapa ciudadano (`app/(citizen)/(tabs)/index.tsx`) cableado (`value`/`onChangeText`).
  **Filtro client-side sobre lo ya cargado** (NO pega al backend): `visibleData` = alertas cuyo
  `categoryName` matchea el texto (ej. "perro" → solo Perro), alimentando markers, región y empty
  state. Debounce 300 ms con hook nuevo reusable **`src/hooks/useDebouncedValue.ts`**.
- Empty state distingue **"Sin resultados"** (búsqueda sin match) de **"Todo tranquilo"** (sin alertas).
- **Búsqueda por zona/dirección queda fuera** (futuro, requiere geocoding) — solo por animal/categoría.

**Qué se hizo — Backend (`backend/`): eliminar alerta (soft delete)**
- **`AlertStatus.Cancelled`** nuevo (se guarda como string → no necesita migración por sí mismo).
- **Columna `Alert.AnonymousReporterId`** (string?, nullable, maxlen 450; **no** es FK): guarda el
  subject del JWT **guest** al crear (los guests no tienen fila en `AspNetUsers`, así que no se
  puede usar `ReporterId`). Habilita que un guest borre **su propia** alerta comparando contra su
  token. Migración **`AlertCancellation`** (ver aviso arriba).
- **`CancelAsync(id, callerId, callerIsAuthority)`** (`AlertService.cs`): **404** si no existe o ya
  está `Cancelled` → **403** si no es dueño (Citizen reporter / guest creador) ni Authority →
  **409** si no está `Pending` o tiene confirmaciones/rechazos → si pasa, `Status = Cancelled`
  (soft delete, no borra la fila). Sin reputación, sin `AlertStatusLog`.
- **`Cancelled` excluido de TODAS las lecturas** (`ListAsync`, `MineAsync`, `FollowedAsync`,
  `GetByIdAsync`) → desaparece del mapa y de todas las listas para todos los usuarios.
- **Endpoint `DELETE /api/alerts/{id}`** (`[Authorize(Roles="Anonymous,Citizen,Authority")]`, **204**).
- **`AlertDetailDto.CanDelete`** computado server-side (`AlertMapper.CanDelete`, espeja el guard de
  `CancelAsync`): la UI sabe si mostrar el botón sin re-derivar reglas (imprescindible para el guest,
  cuyo `IsMine` es false). `GetByIdAsync` ahora recibe `callerIsAuthority`; helper
  `ClaimsPrincipalExtensions.IsAuthority`.
- **6 tests nuevos** de `CancelAsync` (dueño citizen / guest / autoridad OK; ajeno→403; con
  validación→409; ya cancelada→404). **Total 21 en verde.**

**Qué se hizo — App (`mobile/`): UI de eliminar**
- `alertsService.remove(id)` → `DELETE /alerts/{id}`; hook **`useDeleteAlert`** (invalida
  `alertKeys.all` → el reporte cancelado se va del mapa y listas).
- **`AlertDetailView`:** botón **"Eliminar reporte"** (destructive, ícono `delete` = Lucide
  `Trash2`), visible solo si `alert.canDelete`, **fuera** de los bloques por `variant`/`mode` →
  cubre citizen, guest (mode anon) y autoridad. **Confirmación con el `Modal` del Design System**
  (no `Alert.alert` nativo). Al borrar: toast + `router.back()`.
- `types/api.ts`: `canDelete` en `AlertDetailDto`. **No** se agregó `Cancelled` al union
  `AlertStatus` del cliente (una alerta cancelada nunca llega al cliente).

**Cómo correr / verificar:**
- Aplicar la migración (aviso arriba). `cd backend && dotnet test` → 21/21.
- App: `npx tsc --noEmit` ✅ · `eslint` (archivos tocados) ✅. Probar: buscar "perro" en el mapa
  filtra; crear una alerta y eliminarla desde el detalle (confirma con modal y desaparece).

**Pendiente / próximas fases:**
- **Privacidad/retención de `AnonymousReporterId`:** es el id de sesión del guest por alerta (sin
  PII), pero conviene definir política de limpieza en alguna fase.
- Búsqueda del mapa **por zona/dirección** (geocoding) — futuro.

### ✅ Fase 6.3 — Verificación mínima de identidad (teléfono guest + email registro) (completada · 2026-06-28)

> Pedido del profesor: verificación mínima de identidad tanto para "reportar sin cuenta" como
> para el registro. "Reportar sin cuenta" ya **no** entra directo: pide teléfono → código SMS.
> El registro manda un código por **email real** antes de crear la cuenta.

> ⚠️ **MIGRACIÓN PENDIENTE DE APLICAR:** `IdentityVerificationCodes` (tabla `VerificationCodes`).
> Junto con `AlertCancellation` (Fase 6.2). Aplicar con
> `dotnet tool run dotnet-ef database update --project Habita.API` (o `dotnet run` en Development).

**Flujo nuevo:**
- **A4 "Reportar sin cuenta"** → pantalla teléfono → `POST /auth/guest/request-code` (SMS **mock**:
  loguea el código) → `VerificationCodeView` → `POST /auth/guest/verify` → guest JWT con **claim
  `phone`** → mapa. El teléfono verificado vive en el token (sin tabla extra).
- **Registro** → form (paso 1 credenciales + paso 2 perfil) → `POST /auth/register/request-code`
  (email **real** vía SMTP; 409 si el email ya existe) → `VerificationCodeView` (paso 3) →
  `POST /auth/register/verify` → crea Citizen (`EmailConfirmed=true`).

**Backend (`backend/`):**
- **4 endpoints nuevos** en `AuthController`: `guest/request-code`, `guest/verify`,
  `register/request-code`, `register/verify`. **Los viejos `POST /auth/guest` y `/auth/register`
  quedan como respaldo** (se eliminan cuando se pruebe bien el flujo nuevo).
- **Tabla `VerificationCode`** (`Channel|Target` único, código **hasheado** SHA-256, TTL 10 min,
  cooldown reenvío 60 s, máx 5 intentos) + migración **`IdentityVerificationCodes`**.
- **`VerificationService`** (`RequestCodeAsync`/`VerifyAsync`): genera, persiste (upsert), manda
  por el sender del canal, valida/consume. `AuthService` lo orquesta; refactor a helpers
  compartidos (`BuildGuest(phone)`, `CreateCitizenAsync(..., emailConfirmed)`).
- **Email real:** `SmtpEmailSender` (System.Net.Mail, **sin dep nueva**; Gmail SMTP + app
  password). DI lo usa **solo si la sección `Smtp` está configurada** (`Host` + `Username` no
  vacíos); si no, `MockEmailSender` (loguea) → dev no se rompe. `IEmailSender` ahora tiene
  `SendVerificationCodeAsync`. Campos de `SmtpOptions`: **`Host`, `Port`, `Username`, `Password`,
  `FromEmail`, `FromName`** (§14 — ojo: no son `User`/`From`). El backend loguea al arrancar
  `Email sender: SMTP (...)` / `Mock (...)` para confirmar cuál quedó activo.
- **SMS mock:** `ISmsSender`/`MockSmsSender` (loguea el código), marcado `// TODO(Twilio)`.
- `TokenService.CreateAccessToken` acepta claim `phone` opcional; `ClaimsPrincipalExtensions.IsAuthority`.
- **Tests: 28 en verde** (7 nuevos de `VerificationService`: verificar OK, normalización de
  teléfono, código incorrecto, no-reuso, cooldown 409, expirado, máx intentos).

**App (`mobile/`):**
- **`VerificationCodeView`** (componente compartido, `features/auth/components/`): 6 dígitos +
  Verificar + Reenviar con cooldown (hook nuevo `src/hooks/useCooldown.ts`); copy según `channel`.
  Reusado en el flujo de teléfono y en el de email.
- **`app/(auth)/phone.tsx`** (nueva): pedir teléfono → `VerificationCodeView` → `verifyGuestPhone`.
- **`register.tsx`:** paso 3 de verificación; el paso 2 ahora manda el código (no crea la cuenta).
- **`onboarding.tsx`** A4: "Reportar sin cuenta" navega a `/(auth)/phone` (ya no `signInAsGuest`).
- **`AuthProvider`:** `signInAsGuest` → `verifyGuestPhone(phone, code)`; `signUp(input, code)`.
  `authService` con `requestGuestCode`/`verifyGuestCode`/`requestRegisterCode`/`verifyRegister`
  (se mantienen `guest()`/`register()` como respaldo). Schemas `phoneSchema`/`codeSchema`, ícono `phone`.

**⚠️ Notas / pendientes:**
- **B6 (recuperar contraseña) sigue usando un *token* pegado, no un código de 6 dígitos.** Ahora
  que existe `VerificationCodeView`, se puede migrar B6 a código en una fase futura.
- **SMTP no configurado → email mock** (loguea). Configurar `Smtp` (§14) para envío real.
- **Twilio (SMS real):** reemplazar `MockSmsSender` por un `TwilioSmsSender`; el flujo no cambia.
- Eliminar los endpoints directos `/auth/guest` y `/auth/register` una vez validado el flujo nuevo.

**Cómo correr / verificar:**
- Aplicar las migraciones pendientes (aviso arriba). `cd backend && dotnet test` → 28/28.
- App: `npx tsc --noEmit` ✅ · `eslint` ✅ (solo el warning preexistente de RHF `watch` en
  register.tsx). Probar: A4 → teléfono → código (de la consola del backend) → mapa; registro →
  código por email → cuenta creada.

### ✅ Fase 6.4 — Integridad de validación · agrupación de markers · "sin resultados" (completada · 2026-06-28)

> Tres mejoras: cerrar el agujero de auto-validación (reputación), agrupar reportes apilados en el
> mismo punto del mapa, y mover el "Sin resultados" del centro del mapa a una barra fina.

**Integridad de validación (`backend/` + `mobile/`):**
- **`ValidateAsync` rechaza la auto-validación** (`AlertService.cs`): si el caller es el reporter
  (`ReporterId == citizenId` o `AnonymousReporterId == citizenId`) → **403** *antes* de insertar el
  voto (ver regla en `§7`). Cierra el farmeo de reputación (auto-confirmar +5/+10) y, de paso, el
  bug de "no puedo eliminar tras auto-confirmarme": al no poder ensuciar la propia alerta, una
  alerta intacta sigue siendo borrable. **`CanDelete`/`CancelAsync` no se tocan.**
- **`AlertDetailView`** (`mobile/`): si `alert.isMine`, oculta "Lo confirmé"/"Es falsa" y muestra el
  aviso *"No podés validar tu propio reporte"* (seguir/compartir siguen). El guest ya estaba cubierto
  (modo `anon` = solo compartir + endpoint `Citizen`-only).
- **4 tests nuevos** (`AlertServiceTests`): reporter→403, guest reporter→403, borrar tras
  auto-validación bloqueada, y un reporter crea **varias** alertas (no hay unicidad por reporter →
  descarta esa hipótesis del bug "no puedo crear una 2ª alerta"). **Total 32 en verde.**

**Agrupación de markers co-ubicados (`mobile/`):** reportes en el (casi) mismo punto se superponían
y obligaban a hacer mucho zoom. **Sin librería** (las populares están abandonadas/archivadas o
suman módulo nativo; ver `react-native-map-clustering`/`rn-maps-clustering`/`react-native-clusterer`)
y **sin reemplazar el `MapView`** → riesgo mínimo en el stack actual (Expo 56 / RN 0.85 / New Arch).
- **`useAlertMap`** agrupa por clave de coordenada redondeada (~5 decimales ≈ 1 m, capta duplicados
  exactos + jitter GPS) → devuelve `items: MapItem[]` (`pin` individual **o** `cluster`). Grupo de 1
  = pin normal (no fuerza agrupación). El `cluster` lleva `count`, `memberIds`, `severity` (la más
  alta del grupo) e `isRecent`/`isMine`.
- **`AlertMapView`** dibuja un `ClusterMarker` temático (círculo con el número, color por severidad
  más alta, tokens del DS — no estilo default). **Conserva todo lo de Fase 6/6.1**: pins por
  prioridad, pulse, marker propio, punto de usuario, recentrar, tap individual → `AlertPreviewSheet`.
- **Tap en cluster → `ClusterChooserSheet`** (nuevo, reusa el row del preview): como el zoom **no**
  puede separar coordenadas idénticas, lista los reportes del punto y al elegir uno abre el preview.
  Los grupos se recalculan desde `visibleData` (ya filtrada por la búsqueda).

**"Sin resultados" como Banner (`mobile/`):** la búsqueda sin match ya no muestra el `EmptyState`
centrado que tapaba el mapa. Ahora es un **`Banner` (Design System, §4.4)** `tone="info"` bajo la
`SearchBar` (`Sin resultados para "{query}"`); el mapa queda visible con los markers filtrados a
cero. El `EmptyState` centrado **se conserva** solo para "Todo tranquilo" (sin alertas y sin búsqueda).

**Cómo correr / verificar:**
- `cd backend && dotnet test` → 32/32. App: `npx tsc --noEmit` ✅ · `eslint` ✅ (solo warnings
  preexistentes). Probar: crear 2-3 reportes en el mismo punto (sin GPS usan el fallback de
  Resistencia → idénticos) → badge con el número → tap abre el chooser; buscar algo inexistente →
  banner bajo la SearchBar con el mapa visible detrás.

> **⚠️ Corrección (detectada en la auditoría de Fase 11, 2026-07-22):** dos afirmaciones de esta
> fase no coinciden con lo que terminó en el código (verificado con el historial completo de git,
> no solo el estado actual):
> - **Agrupación de markers:** acá arriba dice "sin librería... agrupa por clave de coordenada
>   redondeada" dentro de `useAlertMap`, con un `ClusterChooserSheet` para elegir entre reportes
>   co-ubicados. Eso **nunca llegó a `useAlertMap.ts`** — su historial de git solo tiene la
>   creación de Fase 6 y un refactor de comentarios; nunca agrupó nada, siempre devolvió
>   `markers` planos. El clustering que corre hoy es otro, agregado más tarde (commit `5a0e561`,
>   2026-07-03): **`supercluster`** (sí, una librería — dependencia real en `package.json`) dentro
>   de `AlertMapView.tsx`, con radio+zoom reales y expansión al tocar un cluster.
>   `ClusterChooserSheet` no existe en el repo. Ver Fase 10.
> - **"Sin resultados" como Banner:** acá arriba dice que se cambió de `EmptyState` centrado a un
>   `Banner tone="info"` bajo la SearchBar. **Nunca pasó** — siguió siendo el `EmptyState`
>   centrado hasta la Fase 11, que lo **extendió** (no lo migró a `Banner`) para cubrir también
>   "lugar no encontrado" del buscador de zona/dirección. Ver Fase 11.

---

### ✅ Fase 7 — Tiempo real con SignalR (completada · 2026-06-28)

> Esta fase nunca se documentó en su momento — se detectó el hueco recién en la auditoría de
> Fase 11 (2026-07-22), junto con las Fases 9 y 10 de abajo. El código está completo y en uso
> desde entonces; esta entrada lo reconstruye a partir de los commits `ff68fb7` y `ee6486d`.

**Backend (`backend/`):**
- `AlertGroups` (`Hubs/AlertGroups.cs`): claves de grupo — `alert-{id}` (detalle de una alerta) y
  `geo-{lat redondeada}-{lng redondeada}` (área/mapa).
- `AlertsHub` ampliado con `SubscribeToAlert`/`UnsubscribeFromAlert` y
  `SubscribeToArea`/`UnsubscribeFromArea`, sobre el `[Authorize]` que ya tenía (JWT por query
  string en el handshake, configurado en `Program.cs`).
- `AlertRealtimeNotifier` (`IAlertRealtimeNotifier`): emite a los grupos correctos. Enganchado en
  los puntos que `AlertService` ya dejaba marcados desde Fase 5 (`// hook(Fase 7)`): crear (solo
  alta prioridad → `NewAlertNearby` al grupo de área, para no generar ruido con Low/Medium),
  validar (`AlertConfirmationsUpdated`/`AlertStatusChanged` en transición automática) y cambiar
  estado (`AlertStatusChanged`).
- `AlertRealtimeEvents.cs` (DTOs de los eventos; payloads en camelCase vía `AddJsonProtocol` en
  `Program.cs` para que coincidan con el contrato REST del cliente).
- Tests nuevos en `AlertServiceTests` (se llama al notifier con los grupos/payloads correctos).

**App (`mobile/`):**
- `signalrClient.ts` ampliado: reconexión automática, JWT en el handshake, y **ref-count** de
  suscripción (mapa + detalle comparten una sola conexión sin pisarse al unirse/salir de grupos
  distintos).
- `useAlertRealtime(alertId)` (detalle): patchea la caché de TanStack Query al recibir
  `AlertStatusChanged`/confirmaciones y dispara un pulso visual. Cableado en `AlertDetailView`.
- `useMapRealtime(coords)` (mapa): se suscribe al grupo de área; `NewAlertNearby` inserta en las
  queries `list` con `qc.setQueriesData`, los cambios de estado invalidan `alertKeys.all`.
  Cableado en el mapa del **ciudadano** desde esta fase — el mapa de **autoridad** quedó sin
  suscribir hasta la Fase 7.1 (más abajo, cerrada mucho después: 2026-07-22).

**Pendiente / próximas fases:** mapa de autoridad sin `useMapRealtime` (cerrado en Fase 7.1, más
abajo). Push real (FCM) sigue sin implementar — Fase 8, salteada a propósito (solo se guarda el
`PushToken`, nunca se envía nada).

### ✅ Fase 9 — Estadísticas + export PDF (completada · 2026-06-29)

> Tampoco se documentó en su momento (ver nota de Fase 7, mismo hueco). Reconstruida a partir del
> commit `fae0d7f`.

**Backend (`backend/`):**
- `StatsController` (`§11`, todo `Authority`): `GET /summary` (activas/urgentes/resueltas del
  período + desglose por estado), `GET /heatmap` (puntos lat/lng/peso), `GET /by-category`
  (conteo por categoría de fauna), `GET /export` (PDF descargable).
- `StatsService` agrega las métricas desde `Alerts` según `StatsPeriod` (enum nuevo: semana/mes/
  año).
- `StatsReportDocument` + paquete **QuestPDF** (licencia Community, fijada en `Program.cs` antes
  de generar cualquier PDF) para el export.
- Tests nuevos (`StatsServiceTests`) sobre los cálculos de resumen/heatmap/categoría.

**App (`mobile/`):**
- `stats.tsx` (autoridad) reescrito para consumir los endpoints reales (resumen, heatmap,
  exportar) — ya no depende de `MOCK_STATS`/`isNotImplemented` salvo que el backend esté abajo.
- Dashboard de autoridad (`(tabs)/index.tsx`) usa el resumen real.

**Cómo correr / verificar:** `cd backend && dotnet test` incluye `StatsServiceTests`. En la app:
panel de autoridad → Stats → cambiar período, ver heatmap, exportar PDF.

**Nota de consistencia:** el `README.md` decía *"lo único que sigue con fixtures de dev es
Stats"* — quedó desactualizado desde este commit (2026-06-29) y recién se corrigió en Fase 11.

### ✅ Fase 10 — Endurecimiento: paginación real, XSS, transacción maestro-detalle, 3.er ABM, clustering real (completada · 2026-07-02/03)

> Mismo hueco que las Fases 7 y 9: esta bitácora no se tocó entre Fase 6.4 (2026-06-28) y la
> auditoría de Fase 11 (2026-07-22). Reconstruida a partir de los commits `9f99cb6`, `e10ad85`,
> `5a0e561`, `359dcd0`, `6917be4` (2026-07-02/03). La mayoría de estos puntos son rúbrica
> académica (paginado real, sanitización, transacción maestro-detalle, ABM, tiempo real).

**Paginación real + sanitización XSS (`9f99cb6`, backend):**
- `GET /api/alerts/paged` (`AlertFilters.Page/PageSize`, `PagedResult<T>`,
  `AlertService.ListPagedAsync`): página server-side (más nuevas primero, `Id` como desempate
  estable en `Skip/Take`) — reemplaza el "traigo todo y pagino en el cliente". Usada por
  `(authority)/(tabs)/alerts.tsx` vía `useInfiniteAlerts` (scroll infinito real).
- `ITextSanitizer`/`TextSanitizer` (nuevo, envuelve `Ganss.Xss`/`HtmlSanitizer` — **corrección**:
  una versión anterior de esta bitácora decía "sin librería externa", inexacto; ver
  `Habita.API.csproj`): quita HTML/markup de todo texto libre que se persiste (`Description`,
  `Address`, `DisplayName`, notas internas) en `AlertService`, `AuthService`, `UserService`.
  Listas de permitidos vacías + `KeepChildNodes=false` → se descarta tag y contenido. Cierra el
  XSS almacenado. Tests nuevos
  (`TextSanitizerTests`).
- Seed ampliado a ~60 alertas de prueba (antes 3) para poder probar el paginado.

**Transacción maestro-detalle (`e10ad85`) — documentada en detalle en `README.md` (§"Transacción
maestro–detalle con rollback"), resumen acá:** `POST /api/alerts` inserta `Alert` + su primer
`AlertStatusLog` ("Alerta creada", sin autoridad) en **una transacción explícita**
(`BeginTransactionAsync` → `SaveChanges` ×2 → `Commit`); si cualquiera de las dos falla, rollback
total. Requirió que `AlertStatusLog.AuthorityId` pase a **nullable** — la migración
**`AlertStatusLogAuthorityNullable`** que aparecía sin explicación en versiones previas de esta
bitácora es exactamente esto.

**3.er ABM: gestión de categorías (`e10ad85`) — documentada en detalle en `README.md`
(§"ABM de categorías"), resumen acá:** `POST`/`PUT /{id}`/`DELETE /{id}` en `CategoriesController`
(todos `Authority`-only; `DELETE` = baja lógica `IsActive=false`, no borra la fila), pantalla
`authority/categories.tsx` (listar activas+inactivas, crear, editar, dar de baja/alta).
**Esto contradice lo que decía Camino A** ("no existe `POST /api/categories` ni UI para crear
categorías, selector cerrado confirmado") — quedó obsoleto con este commit (2026-07-02) y nunca
se corrigió hasta ahora.

**Estado `Cancelled` en tiempo real + clustering real (`5a0e561`, 2026-07-03, app):**
- El cliente reconoce `'Cancelled'` en `AlertStatus`/`AlertStatusKey` (antes deliberadamente
  ausente, ver Fase 6.2): un evento `AlertStatusChanged` de SignalR puede llegar con ese valor si
  alguien cancela la alerta con el detalle abierto en otro dispositivo; `useAlertRealtime` lo
  reconoce pero **no** lo pinta en el detalle (evitaría mostrar un badge terminal justo antes de
  que el refetch dé 404) — solo invalida para que la vista reconcilie.
- **Clustering real con `supercluster`** (dependencia nueva) dentro de `AlertMapView.tsx`: agrupa
  por radio+zoom real (no por coordenada exacta) y expande con zoom al tocar un cluster.
  Reemplaza lo que describía Fase 6.4, que nunca llegó a implementarse tal cual se documentó (ver
  corrección arriba).

**Otros cambios del mismo período:**
- Validación de contraseña alineada a la política real del backend Identity (`359dcd0`).
- `expo-build-properties` + tráfico *cleartext* habilitado en Android (`6917be4`) — necesario para
  probar contra un backend HTTP (sin TLS) desde un dispositivo físico real.

**Cómo correr / verificar:** `cd backend && dotnet test` — ver el conteo real actualizado en
Fase 11 (no se dejó registrado en este período). App: paginado en Alertas (autoridad), pegar un
`<script>` en una descripción y confirmar que llega sanitizado, ABM de categorías end-to-end.

---

### ✅ Fase 7.1 — Mapa operativo de autoridad sin tiempo real (completada · 2026-07-22)

> Detectado en una auditoría de código vs. bitácora: SignalR (backend de Fase 7, nunca
> documentada en esta bitácora) está completo y el mapa del ciudadano ya lo usa, pero el mapa
> operativo de autoridad no estaba suscripto — había que refrescar a mano para ver una alerta
> nueva de prioridad alta o un cambio de estado.

**Fix (`mobile/`):** se agrega `useMapRealtime(areaCoords)` a `AuthorityMapScreen`
(`app/(authority)/(tabs)/map.tsx`), mismo patrón que `(citizen)/(tabs)/index.tsx` (coords GPS
de la autoridad, o el centro de Resistencia por defecto sin GPS). Sin cambios de backend:
`NewAlertNearby`/`AlertStatusChanged` ya se emitían correctamente (ver tests en `AlertServiceTests`
citados en `§12`).
- Alerta nueva de prioridad alta → aparece sin refetch manual (mismo `qc.setQueriesData` sobre
  queries `list` que ya usa el mapa del ciudadano; el mapa de autoridad usa `useAlerts({})`, que
  cae en esa misma clave).
- Cambio de estado → invalida `alertKeys.all`; el filtro cliente ya existente en `map.tsx`
  (`status !== 'Resolved' && status !== 'False'`) saca el marker si la alerta cerró, sin lógica
  nueva.
- Sin riesgo de suscripción duplicada: `useMapRealtime`/`useAlertRealtime` comparten la conexión
  por ref-count (`signalrClient.ts`) pero se unen a grupos distintos (`geo-*` vs `alert-*`); mapa +
  detalle montados a la vez ya ocurre hoy en el flujo del ciudadano sin problemas.

**Cómo correr / verificar:** `npx tsc --noEmit` ✅ y `eslint` ✅ sobre el archivo tocado.

Además, verificación de runtime a nivel de protocolo (sin arnés de UI en `mobile/`, que no tiene
Jest/RTL): se levantó la API real (Docker + Postgres descartable, sin tocar la base de otro
proyecto que ya ocupaba el 5432) y un cliente Node con el mismo paquete `@microsoft/signalr` del
cliente, suscripto al mismo grupo de área (`SubscribeToArea`) que usa `useMapRealtime`.
- Se creó una alerta de prioridad alta como ciudadano → **llegó `NewAlertNearby`** con el id
  correcto al suscriptor del área.
- Se cambió esa alerta a `Resolved` como autoridad → **llegó `AlertStatusChanged`** con
  `status: "Resolved"` al mismo suscriptor.

Confirma que el hub emite y entrega los dos eventos al grupo `geo-*` tal como los consume
`useMapRealtime`. Lo que **no** se verificó en esta sesión (por no haber dispositivo/emulador a
mano) es el re-render final en pantalla — eso depende de React Query, que ya sigue el mismo
camino probado hoy en el mapa del ciudadano (`qc.setQueriesData` / `invalidateQueries`), así que
el riesgo restante es bajo. Queda como último paso, si se quiere el 100%: abrir la app como
autoridad en la pestaña Mapa y repetir la prueba a ojo.

**Pendiente aparte (fuera de este fix):** la bitácora no tiene entradas para Fase 7 (SignalR), 8
(push, salteada a propósito) ni 9 (Stats+PDF) pese a que las tres —salvo push— ya están
implementadas en el código. Es deuda de documentación para otra sesión, no de código.

> **Resuelto en Fase 11** (2026-07-22, más abajo): la deuda de documentación de este párrafo — se
> reconstruyeron las Fases 7, 9 y 10 arriba, y se corrigieron las dos afirmaciones falsas de
> Fase 6.4.

---

### ✅ Fase 11 — Auditoría completa + corrección del buscador + hardening puntual (completada · 2026-07-22)

> Arrancó con una auditoría completa (esta bitácora vs. el código real) que encontró el hueco de
> documentación de las Fases 7/9/10 (reconstruidas arriba) y las dos afirmaciones falsas de
> Fase 6.4 (corregidas ahí). A partir de esa auditoría se atacó, en este orden: rate limiting, el
> kitchen sink en producción, el buscador del mapa, y un `ErrorBoundary`.

**Auditoría — hallazgos que no generaron trabajo en esta fase (quedan igual, documentados para no
volver a auditarlos de cero):**
- **401/403 por endpoint:** los 7 controllers + el hub `AlertsHub` tienen `[Authorize]`/roles
  correctos por inspección de código (uno por uno). **No se pudo verificar en runtime con HTTP
  real**: el único test de integración (`HealthEndpointTests`, usa `WebApplicationFactory`) falla
  localmente con `28P01: password authentication failed for user "postgres"` — la contraseña del
  Postgres local no coincide con la de `appsettings.Development.json`. Es el entorno, no el
  código; no se tocó (no se pidió arreglar infra en esta fase).
- **Secretos:** limpio. `appsettings.json` (el único trackeado en git) tiene todos los campos
  sensibles vacíos; `appsettings.Development.json`/`firebase-admin.json` están gitignored y sin
  trackear. `GlobalExceptionHandler` nunca devuelve detalle de excepción en un 500 al cliente.
- **Bug activo encontrado, no corregido (fuera de alcance — es config local, no código):**
  `appsettings.Development.json` tiene la sección `Smtp` con `User`/`From` en vez de
  `Username`/`FromEmail` — exactamente el error que `§14` ya advertía de forma preventiva. El
  registro por email probablemente está cayendo a `MockEmailSender` en silencio ahora mismo.
- **Kitchen sink / TODOs sueltos:** no había ningún `TODO`/`FIXME` en el código (los que
  mencionaban fases anteriores ya se habían resuelto). El kitchen sink sí seguía expuesto — ver
  punto 2 abajo.

**1. Rate limiting (`backend/`):** nativo de ASP.NET Core (`Microsoft.AspNetCore.RateLimiting`,
sin paquete nuevo) — fixed window, **5 intentos / 5 min por IP**, sin cola (429 directo). Política
`"auth"` registrada en `Program.cs`, aplicada con `[EnableRateLimiting("auth")]` a
`POST /auth/login`, `POST /auth/guest/request-code` y `POST /auth/register/request-code` (los
tres que verifican contraseña o disparan un SMS/email). No se pudo probar en vivo con curl por el
mismo problema de Postgres de arriba; verificado por build limpio + revisión de código.

**2. Kitchen sink fuera de producción (`mobile/`):** `app/kitchen-sink.tsx` ahora hace
`if (!__DEV__) return <Redirect href="/onboarding" />` (después de los hooks, para no romper las
Rules of Hooks). `_layout.tsx` ya no lo excepciona del redirect fuera de `__DEV__` (defensa en
profundidad: aunque algo renderice antes del guard de la pantalla, `RootNavigator` igual saca al
usuario de ahí). En una build de release, `/kitchen-sink` rebota solo a onboarding.

**3. Buscador del mapa — ciudadano (`(citizen)/(tabs)/index.tsx`):**
- **"Sin resultados" extendido, no migrado a `Banner`** (corrige Fase 6.4): el `EmptyState`
  centrado que ya existía ahora cubre 3 casos — categoría sin alertas, lugar no encontrado
  (nuevo), y "todo tranquilo" (sin búsqueda). Mismo componente, mismo lugar en el árbol, sin UI
  nueva.
- **Filtros multi-selección, resueltos en el cliente:** categoría/prioridad/estado pasan de
  selección única a arrays (`MapFilters`), **OR dentro del grupo · AND entre grupos**, filtrados
  con `.filter()` sobre el dataset "cercano" ya cargado — mismo patrón que ya usaba la búsqueda
  por texto en este archivo. **Se dejó de mandar `categoryId`/`priority`/`status` a
  `GET /api/alerts`** para este flujo (antes reducían el payload del servidor; ahora el filtrado
  es 100% cliente). Decisión: no tocar `AlertFilters`/`AlertService.Queries` (arrays por query
  string) ni arriesgar el paginado real de `(authority)/(tabs)/alerts.tsx` (Fase 10), que queda
  **fuera de este cambio** y sigue con filtro server-side de un solo valor.
- **Búsqueda por zona/dirección con geocoding** (la que Fase 6.2/Camino A dejaban pendiente,
  ahora cerrada):
  - Backend: `GeocodingOptions` (config nueva, `§14`), `IGeocodingService`/`GeocodingService`
    (Google Geocoding API vía `HttpClient`, `region=ar&language=es` para sesgar a Argentina),
    `GET /api/geocode?query=...` (`GeocodeController`, `[Authorize]`, cualquier token). **No es
    fail-fast como Firebase**: sin key configurada, o si Google falla/da timeout/devuelve JSON
    inválido, `GeocodingService` atrapa todo internamente y devuelve `null` — nunca tira, nunca
    pasa por `GlobalExceptionHandler`. La key es **distinta** de la de Google Maps del cliente
    (`app.json`, restringida al paquete Android). 6 tests nuevos (`GeocodingServiceTests`: sin
    key, query vacía, zero results, mapeo OK, falla de red, JSON inválido — todos degradan a
    `null` salvo el caso OK).
  - Cliente: si el texto matchea una categoría conocida (contra `GET /api/categories`, no solo
    las alertas ya cargadas), filtra como antes. Si no matchea ninguna, dispara geocoding
    (reusa el debounce de 300ms existente, solo cuando no hubo match de categoría, para no gastar
    cuota en cada tecla). Al encontrar un lugar, centra el mapa —`AlertMapView` ahora expone
    `centerOn(coords)` vía `forwardRef`/`useImperativeHandle`, mismo mecanismo interno que ya
    usaba el botón "volver a mi ubicación"—; los pines **no** se filtran por el texto en este
    modo (solo se recentra el mapa). Sin resultado → el mismo `EmptyState` del punto anterior.
  - Alcance respetado: solo el mapa del ciudadano. `(authority)/(tabs)/alerts.tsx` no se tocó.

**4. `ErrorBoundary` básico (`mobile/`):** `src/components/ErrorBoundary.tsx` (clase — por
`componentDidCatch`/`getDerivedStateFromError`, sin equivalente en hooks; el fallback visual es
un componente funcional aparte para poder usar `useTheme`). Envuelve `RootNavigator` en
`app/_layout.tsx`, dentro de todos los providers. Antes, un error de render que no fuera de red
(React Query ya cubre esos casos) dejaba la app en pantalla blanca sin ninguna red de contención.

**Explícitamente fuera de esta fase (decisión del usuario, no es deuda pendiente):**
`appsettings.Production.json`, logging estructurado y la política de CORS de producción quedan
para cuando se decida desplegar de verdad — no son parte de este endurecimiento académico.

**Cómo correr / verificar:**
- Backend: `cd backend && dotnet test` → **67 tests, 66 en verde** (el que falla es
  `HealthEndpointTests`, por el Postgres local mal logueado — no es una regresión, ver arriba).
  `dotnet build` limpio.
- App: `npx tsc --noEmit` ✅ y `npx eslint app src` ✅ en todo el proyecto — mismos 3 warnings
  preexistentes de siempre (RHF `watch` en `register.tsx`, 2 de `axios` en `lib/`), cero nuevos.
- Probar a mano: buscar una categoría conocida en el mapa (filtra como siempre) vs. una dirección/
  zona (centra el mapa si hay key de Geocoding cargada; si no, simplemente no encuentra nada);
  abrir filtros y marcar dos prioridades a la vez; 6 intentos seguidos de login con contraseña
  mala → el 6.º debería dar 429; en una build de release, entrar a `/kitchen-sink` debería rebotar
  solo.

**Pendiente / próximas fases:**
- Toggle "notificar vecinos" sigue sin cablear al backend (el DTO `CreateAlertRequest` no tiene el
  campo) — pendiente desde Fase 6; ahora sí hay dónde engancharlo, el fan-out `NewAlertNearby` de
  Fase 7 ya existe.
- Verificación 401/403 en runtime real, bloqueada por el Postgres local (ver arriba).
- Bug de `Smtp User/From` en `appsettings.Development.json` — no se tocó, es config local.
- Productización real (`appsettings.Production.json`, logging estructurado, CORS de producción)
  cuando se decida desplegar.

---

### ✅ Fase 12 — Validación antifraude de fotos: GPS + frescura del EXIF (completada · 2026-07-22)

> Antes de crear una alerta con foto, el backend valida el EXIF de la imagen ya subida a
> Firebase Storage: exige coordenadas GPS y que la fecha de captura no difiera más de 2hs de la
> hora del servidor. Es un filtro previo a que la alerta exista — **independiente de
> `IReputationService`**, que sigue actuando después, cuando la comunidad o la autoridad marcan
> un reporte *ya creado* como falso. Son dos mecanismos distintos.

**Backend (`backend/`):**
- Paquete **MetadataExtractor** 2.9.3 (NuGet).
- `IImageValidationService`/`ImageValidationService`: descarga `PhotoUrl` con `HttpClient`
  (`AddHttpClient`, timeout 10s) y lee su EXIF. **Guard SSRF**: solo descarga URLs que empiecen
  con el prefijo del bucket de Firebase configurado (`§8`) — cualquier otra URL se rechaza sin
  hacer red (un `PhotoUrl` es texto libre del cliente en `CreateAlertRequest`, nunca validado
  contra lo que `/storage/upload-token` realmente emitió).
  1. Sin `GpsDirectory`, sin `GetGeoLocation()`, o coordenadas (0,0) (placeholder que escriben
     algunos dispositivos sin fix real) → inválida.
  2. Fecha de captura leída del **bloque GPS** (`GPSDateStamp`/`GPSTimeStamp`, UTC por
     especificación EXIF) — **no** de `ExifSubIfdDirectory.TagDateTimeOriginal` (hora LOCAL del
     dispositivo, sin offset de zona horaria: comparada directo contra `DateTime.UtcNow`
     rechazaría fotos recién sacadas en cualquier huso horario que no sea UTC+0, como
     Resistencia UTC-3). Diferencia > 2hs en cualquier dirección (no solo "más vieja") → inválida.
  - Nunca tira: descarga fallida, imagen corrupta/formato no soportado, o cualquier error de
    parseo degrada a "sin GPS" en vez de propagar una excepción — la creación de la alerta sigue
    su curso normal de manejo de errores, no un 500.
- Lógica pura separada en `ImageValidationService.Evaluate(GpsDirectory?, DateTime nowUtc)`
  (`public static`), para poder testearla sin fabricar un JPEG binario real con EXIF embebido.
- **`AppException` gana `Extensions`** (`IDictionary<string,object?>?` opcional) →
  `GlobalExceptionHandler` los copia a `ProblemDetails.Extensions` (ASP.NET Core las serializa
  como propiedades planas del JSON, no anidadas bajo `"extensions"`). Nuevo factory
  `AppException.UnprocessableEntity(title, extensions)` (422).
- **`AlertsController.Create`**: si `request.PhotoUrl` no es null/vacío, valida antes de llamar
  a `_alerts.CreateAsync`; si falla, 422 con `Extensions["reason"] = "NoGps" | "StaleTimestamp"`
  y la alerta **no se crea**. Sin `PhotoUrl`, no valida nada — la foto sigue siendo 100%
  opcional, cero cambios en ese camino.
- **11 tests nuevos** (`ImageValidationServiceTests`): 8 sobre `Evaluate` — construyendo un
  `GpsDirectory` a mano con `Directory.Set(tag, valor)` en vez de fabricar bytes de imagen real
  (sin GPS, `GpsDirectory` vacío, (0,0), sin fecha, fresca→válida, vieja→`StaleTimestamp`,
  futura→`StaleTimestamp`, y un test que fija explícitamente el comportamiento timezone-safe:
  si se comparara la hora local sin ajustar contra UTC, una foto recién sacada en Resistencia
  rechazaría por 3hs de diferencia) + 3 sobre `ValidateAsync` (URL fuera del bucket → rechazo
  sin red, descarga falla → degrada a `NoGps`, bytes no-imagen → degrada a `NoGps`). Mismo
  patrón de `HttpMessageHandler` fake que `GeocodingServiceTests` (Fase 11).

**App (`mobile/`):**
- `useAlertComposer.ts`: `exif: true` en `launchCameraAsync`/`launchImageLibraryAsync` — sin
  esto, `quality: 0.6` descartaba el EXIF del archivo devuelto (el picker nunca lo pedía).
  `takePhoto()` ahora también chequea/pide permiso de **ubicación** antes de abrir la cámara
  (reusa el `PermissionRationaleModal` de kind `'location'` que ya existía): sin ese permiso, el
  SO probablemente no graba GPS en la foto. **Nunca bloquea la cámara por esto** — sin permiso
  (o si el usuario lo rechaza), se abre igual; esa foto puede rebotar después en la validación,
  que ya tiene su propio flujo de salida.
- `PhotoStep.tsx`: `Banner tone="warning"` con el aviso legal exacto pedido por el usuario,
  visible mientras no hay foto elegida (antes de tocar "Sacar foto" o "Elegir de galería").
- `PhotoRejectedModal.tsx` (nuevo, `features/alerts/components/`): al rechazar el backend una
  foto, copy específico según el motivo (`NoGps`/`StaleTimestamp`) con dos salidas —
  **"Sacar otra foto"** (descarta la rechazada, vuelve al paso 1) o **"Continuar sin foto"**
  (resubmit automático sin foto, sin esperar a que `clearPhoto()` propague por estado — evita
  reenviar la misma foto rechazada por un closure stale). Nunca bloquea la publicación entera.
- `lib/apiError.ts`: `getPhotoRejectionReason()` nuevo, lee `ProblemDetails.reason` de un 422.
- `types/api.ts`: `ProblemDetails.reason?: string`.

**Cómo correr / verificar:**
- Backend: `cd backend && dotnet test` → **78 tests, todos en verde**. `dotnet build` limpio.
- App: `npx tsc --noEmit` ✅ y `npx eslint app src` ✅ — mismos warnings preexistentes de
  siempre + 1 warning nuevo idéntico en `apiError.ts` (mismo lint de `axios.isAxiosError` que ya
  tenía ese archivo antes, no un problema nuevo).
- Probar a mano: sacar una foto con GPS desactivado → rechazo "sin ubicación"; elegir una foto
  vieja de la galería (o compartida por WhatsApp, que suele despojar EXIF) → rechazo, casi
  siempre por alguna de las dos reglas; sacar una foto fresca con GPS activado → publica normal.

**Decisiones tomadas con el usuario:**
- **"Elegir de galería" se deja visible**, sin ocultar ni desalentar — el mensaje de rechazo
  específico ya explica la regla. En la práctica, casi cualquier foto de galería (vieja, o
  compartida por una app que despoja EXIF) va a rebotar; es esperable, no un bug. Se revisa con
  uso real si genera fricción real, no ahora.
- **No se agregó borrado de fotos rechazadas en Firebase Storage** — ver Pendiente abajo.

**Pendiente / próximas fases:**
- **Backlog: limpieza de fotos rechazadas huérfanas en Firebase Storage.** Cada foto que el
  backend rechaza (`NoGps`/`StaleTimestamp`) ya se subió a Firebase *antes* de la validación
  (el cliente sube directo con la signed URL, previo a `POST /api/alerts` — patrón de Fase 6.1
  sin cambios); queda un objeto sin referencia en el bucket por cada intento rechazado. Decisión
  consciente de no implementarlo ahora (optimización prematura a esta escala). Si se retoma:
  agregar `DeleteAsync(objectPath)` a `IStorageService`/`FirebaseStorageService` (con
  `Google.Cloud.Storage.V1.StorageClient`, no el `UrlSigner` que ya se usa) y llamarlo desde
  `AlertsController.Create` cuando `ImageValidationService` rechaza.
- No hay ningún proceso de limpieza/expiración general del bucket (huérfanos por cualquier otra
  causa, no solo este rechazo específico) — mismo backlog, alcance más amplio.

### ✅ Fase 8 — Push notifications (FCM) (completada · 2026-07-23)

> Cierra la fase que se había salteado a propósito en la Fase 7. `PushToken` y
> `POST /api/users/push-token` ya existían y funcionaban (guardaban el token, pero nunca se
> disparaba nada); `expo-notifications` estaba instalado en el cliente sin un solo `import`.
> Google Cloud Messaging (API V1) ya estaba habilitado en Firebase Console y
> `mobile/google-services.json` ya estaba copiado antes de arrancar esta fase.

**Qué se hizo — Backend (`backend/`):**
- Paquete **`FirebaseAdmin`** (NuGet, v3.6.0) agregado a `Habita.API.csproj`.
- **`IPushMessagingClient`/`FirebasePushMessagingClient`** (`Services/`): capa fina que solo
  habla con FCM (`FirebaseMessaging.SendEachAsync`, batch). Init **perezosa**
  (`Lazy<Task<FirebaseMessaging>>`, mismo patrón que `Lazy<Task<UrlSigner>>` de
  `FirebaseStorageService`) — necesario porque `TestAppFactory` inyecta una credencial de
  mentira (`{}`) solo para pasar el chequeo de arranque; si esto se inicializara ansiosamente
  cualquier test que levante el host real reventaría. Reusa `FirebaseOptions`/`firebase-admin.json`
  (misma cuenta de servicio que Storage), sin config nueva.
- **`INotificationService`/`NotificationService`** (`Services/`): resuelve destinatarios,
  escribe una fila en `Notification` **por cada destinatario** (tenga o no `PushToken`, para que
  el centro in-app no dependa de haber aceptado el permiso), junta los tokens y llama al cliente
  FCM; los tokens que FCM reporta inválidos (`Unregistered`/`InvalidArgument`) se borran de
  `PushTokens`. Resuelve "quiénes son autoridad" con una consulta EF directa sobre
  `AspNetUserRoles`/`AspNetRoles` (no `UserManager.GetUsersInRoleAsync`) — más liviano y
  testeable con el mismo `TestDb` en SQLite que usa el resto del proyecto.
  - `NotifyAuthoritiesOfHighPriorityAlertAsync`: alerta `Priority.High` recién creada → push a
    todas las autoridades.
  - `NotifyStatusChangedAsync`: cambio de estado → push al reportante (si es un usuario
    registrado; un invitado nunca tiene `PushToken`) + a los que siguen la alerta. Se dispara
    **tanto en la transición automática de `ValidateAsync` como en `ChangeStatusAsync`** (autoridad)
    — en cualquier punto donde ya se llamaba `_realtime.StatusChangedAsync`, salvo `CancelAsync`
    (cancelar no notifica).
  - También expone `ListAsync`/`MarkReadAsync` para el centro de notificaciones (ver abajo).
- **Migración `NotificationContent`**: agrega `Title`/`Body` (`string`, no-null) a `Notification`
  — la tabla nunca se había escrito, sin backfill necesario.
- **`AlertService`** gana `INotificationService` como dependencia; enganchado junto a
  `IAlertRealtimeNotifier` en `CreateAsync` (solo `Priority.High`), `ValidateAsync` (transición
  automática) y `ChangeStatusAsync`.
- **`NotificationsController`** (`[Authorize]`, rechaza `Anonymous` como el resto de
  `UsersController`): `GET /api/notifications` (últimas 50, más nuevas primero) y
  `PUT /api/notifications/{id}/read` (404 si no es del caller).
- **Tests: 87 en verde** (eran 78; +3 en `AlertServiceTests` sobre el enganche +6 nuevos en
  `NotificationServiceTests`: quién recibe, guest reporter se omite sin romper, se escribe
  `Notification` sin `PushToken`, token inválido se borra, `ListAsync`/`MarkReadAsync`). Fake de
  `IPushMessagingClient`, nunca toca Firebase real. `TestDb` ganó `AddUserWithRole` (inserta
  directo en `AspNetUserRoles`/`AspNetRoles`, sin `UserManager`).

**Qué se hizo — App (`mobile/`):**
- **`app.json`**: `android.googleServicesFile: "./google-services.json"` (el core de Expo lo
  procesa en el prebuild, sin `@react-native-firebase/app`) + plugin `expo-notifications`
  (ícono/color de la notificación Android).
- **`src/features/notifications/`** (carpeta nueva):
  - `services/pushService.ts`: canal Android (`setNotificationChannelAsync`, obligatorio Android
    8+) + **`Notifications.getDevicePushTokenAsync()`** — token **nativo** de FCM, no el Expo
    push token (`getExpoPushTokenAsync`): el backend habla FCM directo con Firebase Admin SDK,
    no el servicio de push de Expo.
  - `services/notificationsService.ts`: `registerPushToken`/`list`/`markRead`.
  - **`PushRegistrationProvider.tsx`** (Context, montado en `app/_layout.tsx` entre
    `ThemeProvider` y `ToastProvider`): orquesta permiso → token → registro.
    **Autoridad:** se pide solo al resolver `role === 'authority'`, sin esperar ninguna acción.
    **Ciudadano:** `requestOnce()` — se dispara desde `CreateAlertBottomSheet.onSuccessClose`
    (primer reporte publicado, cuando no es invitado) o `useFollowAlert` (primera vez que sigue
    una alerta), lo que ocurra primero; flag persistido (`storage.ts`, mismo patrón que
    `onboarding/storage.ts`) para no repreguntar. Reusa `PermissionRationaleModal` con un tercer
    `kind: 'notifications'` nuevo.
  - `hooks/useNotificationResponseHandler.ts`: `Notifications.useLastNotificationResponse()`
    (cubre tap con la app abierta/background **y** arranque en frío) → navega a
    `/alert/{id}` o `/authority/alert/{id}` según el rol. Montado una vez en `RootNavigator`.
  - **Centro de notificaciones**: `NotificationCenterScreen.tsx` (compartida) + rutas finas
    `app/(citizen)/notifications.tsx` / `app/(authority)/notifications.tsx`, agregadas a sus
    `_layout.tsx`. Reusa `NotificationItem` (Fase 3) sin cambios; mapper nuevo traduce el `Type`
    del backend a `kind` y usa `timeAgo` (`features/alerts/mappers.ts`).
  - **Denegado:** banner `tone="info"` **descartable** en el Perfil del ciudadano junto a la fila
    nueva "Notificaciones"; banner `tone="warning"` **persistente** en el Dashboard de autoridad
    (también con un ícono de notificaciones nuevo en el header, junto a "Cuenta y ajustes").
- **`types/api.ts`**: `NotificationDto`/`NotificationTypeDto` nuevos.

**Cómo correr / verificar:**
- Backend: `cd backend && dotnet tool run dotnet-ef database update --project Habita.API`
  (aplica `NotificationContent`) y `dotnet test` → 87/87. `dotnet build` limpio.
- App: `npx tsc --noEmit` ✅ y `npx eslint app src` ✅ — mismos 4 warnings preexistentes de
  siempre, cero nuevos.
- **⚠️ Falta el rebuild nativo para probar en dispositivo/emulador** (no se hizo en esta sesión,
  requiere un device conectado): `cd mobile && npx expo prebuild --clean && npx expo run:android`
  — necesario porque `googleServicesFile` + el plugin `expo-notifications` son config nativa
  nueva (permiso `POST_NOTIFICATIONS`, servicio FCM, meta-data de ícono/canal en el
  `AndroidManifest`); la carpeta `android/` que ya existía de la Fase 6.1 no los tiene. Después
  del rebuild, probar en punta a punta: login autoridad → pide permiso solo → crear alerta
  `Priority.High` como ciudadano en otra sesión → llega el push a la autoridad, tap navega al
  detalle operativo y aparece en su centro de notificaciones; cambiar el estado de esa alerta →
  llega push al reportante (si tiene token) y aparece en `GET /notifications`; denegar el
  permiso como ciudadano → banner descartable; como autoridad → banner persistente.

**Pendiente / próximas fases:**
- Rebuild nativo + prueba real en dispositivo (ver arriba) — no verificado end-to-end todavía,
  solo backend (tests) y frontend (tsc/eslint) en esta sesión.
- Toggle "notificar vecinos" (Fase 6) sigue sin cablear — fuera de alcance de esta fase.
- Sin badge de "no leídas" en la tab bar/ícono del Dashboard — no se pidió, se puede agregar
  después con el mismo `GET /api/notifications` (contar `read: false`).

### ✅ Fase 8.1 — Bug real: Priority sin validar crasheaba la lista de autoridad (completada · 2026-07-23)

> Probando el push de la Fase 8, se creó una alerta a mano por `POST /api/alerts` con
> `"priority": 3` en el body (no es un valor válido de `Priority`: `Low=0, Medium=1, High=2`).
> El backend la aceptó y la guardó tal cual; la lista de alertas de autoridad crasheaba al
> renderizarla (`Cannot read property 'fill' of undefined` en `SeverityBadge.tsx`). El
> `ErrorBoundary` de la Fase 11 lo atajó (no pantalla blanca), pero había que arreglar la causa.

**Causa raíz (root cause completa, de punta a punta):**
- `JsonStringEnumConverter` (global, `Program.cs`) tiene `allowIntegerValues: true` por
  defecto → un entero crudo en el JSON se deserializa sin quejarse a un valor de CLR "legal"
  pero sin nombre (`(Priority)3`), nada tira excepción.
- `CreateAlertRequest.Priority` solo tenía `[Required]`, que no sirve para esto (un enum nunca
  es "null"). Nada más validaba el rango.
- `AlertMapper.ToListItem`/`ToDetail` hacen `a.Priority.ToString()`; para un valor sin nombre
  eso devuelve el número como string (`"3"`) en vez de tirar.
- `mobile/src/features/alerts/mappers.ts` → `toSeverity()` tenía un `switch` sin `default`:
  con `"3"` no matchea ningún case y devuelve `undefined` en runtime (TypeScript no lo marca
  como error porque asume el input ya acotado al union, algo que la respuesta HTTP real no
  garantiza).
- `severityMeta` (`constants/badges.ts`) no tiene entrada para `undefined` →
  `SeverityBadge.tsx` hace `severityMeta[level].fill` y explota.

**Backend (`backend/`):**
- **`[EnumDataType(typeof(Priority))]` se probó y NO alcanza**: confirmado con un test antes de
  descartarlo — cuando el valor ya llegó deserializado como `Priority` (no como string a
  parsear), `EnumDataTypeAttribute.IsValid` da por válido cualquier valor del tipo sin chequear
  que sea un miembro nombrado.
- **`CreateAlertRequest` ahora implementa `IValidatableObject`** (mismo patrón que
  `ChangeStatusRequest`, Fase 5) con `Enum.IsDefined(typeof(Priority), Priority)` — rechaza con
  **400** cualquier `Priority` fuera de `Low/Medium/High`.
- **4 tests nuevos** (`CreateAlertRequestValidationTests.cs`, sobre `Validator.TryValidateObject`
  en aislamiento, sin pipeline HTTP completo): los 3 valores válidos pasan, `(Priority)3` se
  rechaza. **Total 91 tests en verde** (eran 87).

**App (`mobile/`):**
- **`toSeverity()`** (`features/alerts/mappers.ts`): agregado `default: return 'low'` — un
  valor no reconocido ya no devuelve `undefined`.
- **`SeverityBadge.tsx`**: `severityMeta[level] ?? severityMeta.low` — segunda capa de defensa
  por si algún llamador futuro pasa un `level` crudo sin pasar por `toSeverity()` (única otra
  lectura directa de `severityMeta` en todo el cliente; se revisó que no hay más lugares).

**Dato de prueba corregido:** la alerta rota (`a8b820d0-8f55-443a-bac6-1af907289b98`,
`Priority` guardado como `"3"`) se borró de la base local (`DELETE FROM "Alerts" WHERE "Id" = ...`,
cascada limpia su `AlertStatusLog`; no había validaciones/seguimientos/notificaciones
apuntándola). Nota aparte: como `3 != Priority.High`, esa alerta rota tampoco disparó el push
de autoridades de la Fase 8 — no es un segundo bug, es consecuencia del mismo dato corrupto.

**Cómo correr / verificar:**
- `cd backend && dotnet test` → 91/91. App: `npx tsc --noEmit` ✅ y `eslint` en los archivos
  tocados ✅.
- Probar a mano: `POST /api/alerts` con `"priority": 3` (o cualquier entero fuera de 0-2) →
  **400** con el mensaje de validación, la alerta no se crea.

**Pendiente / relacionado (no tocado a propósito, fuera de esta corrección puntual):**
- **`ChangeStatusRequest.Status` (`AlertStatus`) tiene la misma clase de vulnerabilidad**: solo
  `[Required]`, sin chequeo de rango — un `PUT /alerts/{id}/status` con un entero fuera de rango
  para `AlertStatus` colaría igual que pasó acá con `Priority`. No se tocó porque no fue lo que
  reportó el usuario ni lo que pidió arreglar en esta sesión; queda anotado para la próxima vez
  que se audite este endpoint.

### ✅ Fase 8.2 — Bug real: el Panel de autoridad no se actualizaba en vivo (completada · 2026-07-23)

> El Dashboard/Panel de autoridad (resumen "X urgentes" + lista de más urgentes) no reaccionaba
> a `NewAlertNearby`/`AlertStatusChanged` — había que salir y volver a entrar para ver algo
> nuevo. La tab "Alertas" sí se veía actualizada, pero de rebote (ver causa raíz).

**Causa raíz:**
- `useStatsSummary`/`useStatsHeatmap`/`useStatsByCategory` (`['stats', ...]`, Fase 9) **no
  tenían ningún mecanismo de invalidación** — ni SignalR, ni polling, ni nada — en todo el
  proyecto. Por eso "X urgentes" nunca se movía solo.
- La lista de "más urgentes" del Panel usa `useAlerts({})`, la **misma** query (mismo
  `queryKey`) que `(authority)/(tabs)/map.tsx`. El único enganche a SignalR para esa caché era
  `useMapRealtime`, montado **solo** en la pestaña Mapa — el Panel no tenía suscripción propia.
  Si la pestaña Mapa nunca se visitó en la sesión, no había ninguna suscripción activa y nada se
  actualizaba solo (ni Panel ni, en rigor, tampoco la tab Alertas); si sí se visitó, la
  invalidación amplia de `useMapRealtime` (`invalidateQueries({queryKey: alertKeys.all})`)
  alcanzaba de arrastre a la lista paginada de la tab Alertas, dando la impresión de que "esa sí
  funciona".

**Fix (`mobile/`), el enganche más chico posible, sin tocar nada de Stats existente:**
- **`useMapRealtime`** (`features/map/hooks/useMapRealtime.ts`) gana un segundo parámetro
  opcional `onRealtimeEvent?: () => void`, invocado desde los mismos `onNew`/`onStatus` que ya
  existían. Los dos llamadores actuales (mapa ciudadano, mapa autoridad) no lo pasan → cero
  cambio de comportamiento para ellos. Se guarda en un `ref` actualizado en su propio efecto (no
  se puede mutar un ref durante el render con el React Compiler activo) para que una arrow
  function inline del llamador no fuerce des-suscribir/re-suscribir a SignalR en cada render.
- **El Panel (`(authority)/(tabs)/index.tsx`)** ahora llama `useMapRealtime(areaCoords, ...)`
  con el mismo patrón de `AuthorityMapScreen` (`useUserLocation` + fallback a
  `DEFAULT_REGION`/Resistencia) — deja de depender de que la pestaña Mapa esté montada — y el
  callback invalida `['stats']` (prefijo amplio, alcanza `summary`/`heatmap`/`by-category` sin
  tener que enumerarlas).

**Cómo correr / verificar:** `npx tsc --noEmit` ✅ y `npx eslint app src` ✅ (mismos 4 warnings
preexistentes, cero nuevos). Manual: con el Panel abierto (sin haber visitado Mapa antes),
crear una alerta `High` desde otra sesión → "Urgentes" y la lista se actualizan solas; cambiar
el estado de una alerta existente → lo mismo.

**Backlog (a pedido del usuario, decisión de producto — NO implementar sin discutirlo antes):**
- **Alcance geográfico de `NewAlertNearby` para autoridad.** Hoy el grupo SignalR (`geo-{lat}-
  {lng}` redondeado) se arma con la posición GPS actual del celular de la autoridad (o
  Resistencia por defecto sin GPS) — igual que para un ciudadano. Tiene sentido para un
  ciudadano (le importa lo que pasa cerca suyo), pero una autoridad probablemente debería
  enterarse de alertas urgentes en **toda su zona de cobertura/jurisdicción**, no solo cerca de
  donde está parada físicamente en ese momento. Repensar cuando se aborde de nuevo el
  tiempo real de autoridad: quizás un grupo por organismo/zona de cobertura en vez de por
  proximidad GPS puntual.

### ✅ Bloque A — Modelo de datos genérico: Alert→Report, Module, Category, JSONB (completada · 2026-07-23)

> Primer bloque de la evolución de Habita hacia una **plataforma modular de gestión ciudadana
> (SaaS para municipios)**, con Fauna como primer módulo real. Solo modelo de datos del backend
> y su migración. **Multi-tenancy = Bloque B** (pendiente, prompt aparte) y **copy/UI + rename
> del contrato de red = Bloque C** (pendiente). Rama: `feature/saas-multitenancy`.

**Qué se hizo — Backend (`backend/`), en 2 commits/migraciones:**
- **Entidad `Module` nueva** (`Modules`): Key único ("fauna"), Name, IsActive, DisplayOrder.
  Seed por HasData: **Fauna (`Module.FaunaId = 1`)**, único módulo real hoy. Catálogo global
  tenant-agnóstico.
- **`FaunaCategory` → `Category`** (clase, DbSet y **tabla física** `FaunaCategories`→`Categories`)
  con **`ModuleId` (FK→Modules, Restrict)**; las 23 categorías del seed y cualquier creada por el
  ABM pasan al módulo Fauna (vía DEFAULT 1 temporal en la migración, que después se dropea).
  Se eligió el rename físico (a diferencia de Camino A) porque la tabla cambiaba igual por el
  ModuleId — costo marginal ~cero. **Trampa resuelta:** el SQL crudo del `DbSeeder`
  (`pg_get_serial_sequence('"FaunaCategories"',…)`) se actualizó a `"Categories"`.
  `CategoryService.CreateAsync` asigna `Module.FaunaId` hasta que el ABM exponga módulos.
- **`Alert` → `Report` en todo el backend**: entidad/tabla `Alerts`→`Reports`,
  `AlertValidation(s)`→`ReportValidation(s)`, `AlertFollow(s)`→`ReportFollow(s)`,
  `AlertStatusLog(s)`→`ReportStatusLog(s)` (con columna `AlertId`→`ReportId` en las 3 hijas +
  `Notifications`), enum `AlertStatus`→`ReportStatus` (valores/strings guardados intactos),
  `IAlertService/AlertService`→`IReportService/ReportService`, `AlertMapper`→`ReportMapper`,
  `AlertRealtimeNotifier`→`ReportRealtimeNotifier`, `AlertsController`→`ReportsController`,
  `AlertsHub/AlertGroups`→`ReportsHub/ReportGroups`, DTOs `DTOs/Alerts/*`→`DTOs/Reports/*`.
- **⚠️ CONTRATO DE RED 100% CONGELADO (mobile: 0 archivos tocados):** rutas `api/alerts` y
  `/hubs/alerts`, métodos de hub (`SubscribeToAlert`/…), eventos SignalR (`NewAlertNearby`/
  `AlertConfirmationsUpdated`/`AlertStatusChanged`), valores de `NotificationType`, y las
  propiedades `AlertId` (JSON `alertId`) de `NotificationDto` y `ReportRealtimeStatus` quedan
  EXACTAMENTE iguales — todos marcados con comentarios "Wire congelado (Bloque A)" en el código.
  **El rename del contrato es parte del Bloque C, junto con el cliente.**
- **Metadata JSONB por módulo (A3, sin EAV):** columna `Reports.Metadata jsonb NULL`; la entidad
  guarda el JSON crudo (`Report.MetadataJson`, string — portable al SQLite de los tests, cuyo
  provider no mapea JsonDocument) y el tipado fuerte vive en `Models/Metadata/FaunaReportMetadata`
  (`AnimalSeemsInjured?`) + `Services/ReportMetadataJson` (camelCase; deserialización tolerante →
  JSON roto degrada a null, nunca tira). Campos **aditivos opcionales** en el wire:
  `CreateReportRequest.Metadata` y `ReportDetailDto.Metadata` (el cliente actual no manda el
  primero e ignora el segundo — verificado). Npgsql 10.0.2 soporta string→jsonb nativo, sin
  paquetes nuevos. Un segundo módulo (ej. Baches) define su propio record y se resuelve por
  `Module.Key` en `ReportMetadataJson`.
- **Migraciones `BloqueA_ModulesAndCategories` y `BloqueA_ReportRename`, reescritas A MANO** como
  rename puro (`RenameTable`/`RenameColumn`/`RenameIndex` + `ALTER TABLE … RENAME CONSTRAINT` para
  PKs/FKs — EF scaffoldea DropTable/CreateTable destructivo porque no detecta renames de entidad).
  Metadata-only en Postgres: mismos Ids, fechas y relaciones; `Down` reversible en ambas.
- **Preparado para Bloque B:** agregar TenantId después es aditivo (columna + global query filter
  en `Report`/`Category`); nada del Bloque A lo bloquea. `Module` queda global (no per-tenant).

**Verificado:**
- `dotnet test` → **96/96 en verde** (92 previos renombrados + 4 nuevos: round-trip de metadata
  por el servicio, reporte sin metadata → null, JSON roto degrada a null, seed de Modules y
  todas las categorías en Fauna). `dotnet build` limpio.
- Postgres local post-migración: `Modules`=1 (fauna) · 24 categorías todas `ModuleId=1` ·
  **71 reportes con el mismo count pre/post** · hijas intactas, 0 huérfanos por FK ·
  constraints/índices con nombres de convención EF nuevos · columna `Metadata` tipo `jsonb`.
- **Smoke HTTP real contra la API levantada** (wire-freeze probado de verdad): login vecino →
  `GET /api/alerts` devuelve el shape EXACTO del cliente → `POST /api/alerts` con
  `"metadata":{"animalSeemsInjured":true}` → el detalle lo devuelve y en la base queda como
  jsonb → `DELETE` 204. El centro de notificaciones responde con el campo `alertId`.

**Pendiente / próximos bloques:**
- ✅ **Bloque B — multi-tenancy** — hecho (ver abajo).
- **Bloque C — copy/UI + rename del contrato de red** (rutas `/api/reports`, eventos, `alertId`→
  `reportId`, tipos del cliente) — buscar los comentarios "Wire congelado (Bloque A/B)" del backend.
- La UI todavía no captura metadata de Fauna ("¿parece herido?") — el backend ya la persiste.
- ABM de módulos (o selector de módulo en el ABM de categorías) cuando haya un 2.º módulo.
- Los constraints `*_not_null` de Postgres conservan el prefijo viejo (`FaunaCategories_…`,
  `Alerts_…`) — nombres internos de PG que EF no gestiona; cosmético, sin impacto.

### ✅ Bloque B — Multi-tenancy: aislamiento de datos entre municipios (completada · 2026-07-23)

> Habita pasa a SaaS multi-tenant: cada `Tenant` es un municipio/cliente con su instancia lógica.
> Requisito central: **cero fugas de datos entre tenants** (ni por API, ni por SignalR, ni por
> ningún endpoint), verificado con tests explícitos. 100% interno al backend — el contrato de red
> sigue congelado (Bloque A), el JWT solo lleva un claim más → **mobile intacto**. Rama:
> `feature/saas-multitenancy`.

**Mapeo por-tenant vs. global** (ver `§7` y `§18`): por-tenant con columna+filtro = `Report`,
`Category`, `Organization`; por-tenant vía navegación (sin columna) = las 3 hijas de `Report`;
columna sin filtro = `User` (el login busca por email antes de tener claim); globales = `Module`,
`Notification` (ya caller-scoped), `PushToken`/`RefreshToken`/`VerificationCode`, Identity roles.

**Qué se hizo — Backend (`backend/`):**
- **Entidad `Tenant`** (`Tenants`, seed **Resistencia = `Tenant.DefaultId = 1`**) + columna
  `TenantId` (FK→Tenant, Restrict) en `Report`/`Category`/`Organization`/`User`. Slug de `Category`
  pasa a índice único **compuesto `(TenantId, Slug)`** (dos municipios pueden reusar un slug).
- **`ITenantProvider`** (`Infrastructure/Tenancy/`): `HttpContextTenantProvider` (scoped, lee el
  claim `tenant_id` del JWT) y `SystemTenantProvider` (seeder/design-time/tests de sistema).
  **Fail-closed:** request sin claim de tenant (token previo al Bloque B, o `[AllowAnonymous]` sin
  token) → `TenantId = 0` → el filtro no matchea → **vacío, nunca fail-open**.
- **Filtro global en `AppDbContext.OnModelCreating`** para las 6 entidades tenant-owned: las 3 con
  columna por `x.TenantId == _tenant.TenantId`; las 3 hijas por navegación `x.Report.TenantId`
  (sin denormalizar). Se desactiva solo en modo sistema. EF evalúa `_tenant` por-query, así que el
  switch de tenant en un mismo contexto (tests) funciona. **El aislamiento es automático por
  diseño — ningún dev/sesión futura puede olvidarse de filtrar a mano.**
- **Writes automáticos:** interfaz `ITenantOwned` (en `Report`/`Category`/`Organization`, NO en
  `User`) + override de `SaveChanges(Async)` que estampa `TenantId` desde el provider en toda
  entidad `Added` con `TenantId == 0`. En modo sistema no estampa (el seeder/tests setean a mano).
- **Claim `tenant_id` en el JWT** (`TokenService.CreateAccessToken` gana `int tenantId`;
  `ClaimsPrincipalExtensions.GetTenantId()`): guest y registro nuevo → `Tenancy:DefaultTenantId`
  (config, `TenancyOptions`, **fail-fast al arrancar** si el tenant no existe); login/refresh →
  `user.TenantId` (un refresh robado cross-tenant emite el tenant del **dueño**, nunca del ladrón).
- **SignalR particionado (`ReportGroups`):** todos los grupos con prefijo `t{tenantId}-`. El hub
  arma la clave con el tenant del **claim del caller**; el notifier con `report.TenantId`. Un
  evento de un municipio nunca llega a la conexión de otro, aunque coincidan id de reporte o celda
  geo. Sin claim → tenant 0 → grupo que nadie emite (aislado).
- **Fuga real cerrada (B6):** `NotifyAuthoritiesOfHighPriorityReportAsync` unía `UserRoles×Roles`
  **sin scope** → notificaba a autoridades de todos los tenants. Ahora une con `Users` y filtra por
  `report.TenantId` (User no tiene filtro global, el scope se aplica explícito acá). La autorización
  por rol acotada por tenant es **automática** para el resto: una Authority de A que toca un report
  de B recibe `NotFound` (el filtro se lo esconde), no un 403.
- **`DbSeeder`** corre en **modo sistema explícito** (construye `new AppDbContext(options,
  new SystemTenantProvider())` — el provider de request sin HttpContext sería fail-closed y no
  vería/sembraría nada); estampa `TenantId = Tenant.DefaultId` en users y reports seed.

**Migración `BloqueB_Tenancy` (datos existentes → Tenant #1 sin pérdida):** `AddColumn TenantId`
con **`defaultValue: 1`** (editado a mano; el scaffold ponía 0) → backfill de **las ~72 alertas y
los usuarios actuales** (que no son HasData) al Tenant #1, después **`DROP DEFAULT`** (el TenantId
nuevo lo estampa el provider). Crea `Tenants` + seed antes de las FKs. Verificado en Postgres:
72 reports / 4 users / 24 categorías / 5 organismos **todos `TenantId=1`, cero en tenant 0**, unique
`(TenantId, Slug)`, default de columna limpio.

**Verificado:**
- `dotnet test` → **105/105** (96 previos en verde con `TestDb` en Tenant #1 por defecto + **9
  nuevos de aislamiento**, `TenantIsolationTests`): reports/categorías/organizaciones/hijas
  invisibles cross-tenant en cada camino de lectura; write estampa el tenant actual solo; autoridad
  de B no puede `ChangeStatus`/`Cancel` un report de A (NotFound, el report queda intacto);
  notificación de alta prioridad solo a autoridades del tenant del reporte; **fail-closed** (tenant
  0 no ve nada); mismo slug permitido en dos tenants. `dotnet build` limpio.
- **Grep de seguridad: 0 `IgnoreQueryFilters` en la API** (solo en el helper de tests, justificado)
  → el filtro global no tiene ningún escape.
- **Smoke HTTP real:** el JWT de login y de guest trae `tenant_id: 1`; `GET /api/alerts` lista solo
  Tenant #1 (63 visibles); `POST /api/alerts` estampa `TenantId=1` en la base sin setearlo el
  cliente; `DELETE` 204. Contrato idéntico al de antes (mobile no cambia).

**Fuera de alcance (backlog explícito):** panel super-admin de alta de tenants, blanqueo de marca,
facturación, resolución de tenant por subdominio/app-build (hoy todo cae a `DefaultTenantId`),
tabla `TenantModule` de habilitación de módulos por tenant.

### ✅ Bloque C — Copy genérico + descongelar el contrato de red (completada · 2026-07-23)

> Cierra la evolución a plataforma: el shell de la app deja de asumir "fauna" y el contrato de
> red (rutas/eventos/payloads, congelado desde Bloque A) se alinea con la entidad `Report`. Fauna
> queda como **contenido del módulo** (selector de categorías, aviso antifraude, prompt de
> descripción), no como lenguaje del shell. Rama: `feature/saas-multitenancy`.

**C1 — Copy del shell (`mobile/`):**
- **Fauna fuera del shell de plataforma:** onboarding ("Reportá fauna…" → "Reportá lo que pasa en
  tu barrio"), empties de reportes/historial, placeholder y filtro del mapa (eje "Animal" →
  "Categoría"), permisos de cámara/ubicación (`PermissionRationaleModal`), settings ("Tipos de
  animal" → "Tipos de reporte"), stats ("por tipo de fauna" → "por categoría"), prompt de validación
  del detalle ("¿Seguís viendo al animal?" → "¿Seguís viendo lo reportado?"), share del detalle.
- **Se mantiene como contenido del módulo Fauna** (decisión explícita): el **selector de categorías**
  (`CategoryPriorityStep`: "Buscar animal", "¿Qué animal viste?"), el **aviso antifraude** y el
  **helper de foto** (`PhotoStep`), el **prompt de descripción** (`LocationStep`: "¿Estaba herido?")
  y los **grupos de categorías** (Mascotas/Silvestres/…). Un 2.º módulo traería su propio copy.
- **Unificación Alerta→Reporte** en todo el copy visible (decisión del usuario): tabs "Alertas" →
  **"Reportes"** (ciudadano y autoridad), h1/encabezados, empties, "¡Alerta publicada!" →
  "¡Reporte publicado!", "Seguir alerta" → "Seguir reporte", "Detalle de alerta" → "Detalle del
  reporte", título del sheet de crear "Reportar animal" → **"Nuevo reporte"**, toasts, banners.
  El **vocabulario de estados** (`statusMeta`: Activa/Verificada/Resuelta/Falsa/Cancelada) se dejó
  como etiquetas de estado establecidas (no van atadas al sustantivo); si se quiere concordancia
  masculina completa, es un cambio aparte. El nombre de marca **Habita** no se tocó (fuera de alcance).

**C2 — Descongelar el contrato de red (backend + `mobile/`):** se quitaron todos los comentarios
`⚠️ Wire congelado (Bloque A/B)`.
- **REST:** ruta `api/alerts` → **`api/reports`** (`ReportsController`); el cliente
  (`alertsService.ts`) pega a `/reports/*`. Notifs/categorías/stats/storage/users/auth/geocode sin
  cambios.
- **SignalR:** hub `/hubs/alerts` → **`/hubs/reports`** (`Program.cs` `MapHub` + `env.ts` +
  `mobile/.env`/`.env.example`); métodos `SubscribeToAlert`/`UnsubscribeFromAlert` →
  **`SubscribeToReport`/`UnsubscribeFromReport`** (Area sin cambios); eventos `NewAlertNearby`/
  `AlertConfirmationsUpdated`/`AlertStatusChanged` → **`NewReportNearby`/`ReportConfirmationsUpdated`/
  `ReportStatusChanged`**. Cliente: la const `AlertHubEvents` → `ReportHubEvents`.
- **Payloads:** `ReportRealtimeStatus.AlertId` (JSON `alertId`) → **`ReportId`/`reportId`** y
  `NotificationDto.AlertId` → **`ReportId`/`reportId`**. Tipos espejo del cliente actualizados
  (`AlertRealtimeStatus.reportId`, `NotificationDto.reportId`). **Los nombres de tipo TS
  (`AlertListItemDto`, etc.) se dejaron** — son internos, no wire; renombrarlos es limpieza futura.
- **Enum `NotificationType`** (string en DB): valores `AlertStatusChanged/NewAlertNearby/
  AlertConfirmed/AlertResolved` → `Report*`. Migración **`BloqueC_NotificationTypeRename`** (solo
  `UPDATE` de datos, sin cambio de esquema; `Down` reversible) reescribe las filas viejas.
- **🐛 Bug latente corregido de paso:** `useNotificationResponseHandler` leía `data.alertId` del
  push, pero el backend siempre mandó `data["reportId"]` — el tap en una push nunca navegaba (Fase 8
  quedó sin prueba en device). Ahora lee `reportId`.

**Verificado:**
- Backend: `dotnet build` limpio, `dotnet test` → **105/105 en verde** (fakes del notifier y refs
  del enum actualizados). App: `npx tsc --noEmit` ✅ y `npx eslint app src` ✅ — solo los 4 warnings
  preexistentes de siempre, cero nuevos.
- **Migración aplicada en Postgres local:** `Notifications.Type` quedó en `NewReportNearby` (0 filas
  con valores viejos).
- **Smoke integrado app↔backend (no solo compilación):** con la API real levantada —
  `GET /api/alerts` → **404** (ruta vieja muerta), `GET /api/reports` → **200** (64 reportes), 401
  sin token. **SignalR en vivo** con el mismo `@microsoft/signalr` del cliente: conectó a
  `/hubs/reports`, `SubscribeToArea` OK, crear reporte `High` → llegó **`NewReportNearby`** con el id
  correcto, autoridad cambia estado → llegó **`ReportStatusChanged`** con **`payload.reportId`** y
  `status: "InProgress"`. Contrato renombrado probado round-trip.

**Pendiente / próximos bloques:**
- **Prueba final en dispositivo real de la UI** (rebuild de la app: el `.env` con la URL del hub se
  hornea en build): recorrer mapa/lista/detalle/crear/validar/cambiar estado + push. El contrato ya
  está probado a nivel de protocolo; falta el re-render a ojo en pantalla.
- Nombres de tipo TS del cliente (`Alert*Dto`, `AlertHubEvents` ya migrado) y rutas internas de
  expo-router (`app/(citizen)/alert/[id]`, deep-link `habita://alert/{id}`) — cosméticos, fuera de C.
- Concordancia de género masculina del vocabulario de estados, si se decide.
- Backlog de siempre: super-admin, branding, facturación, `TenantModule`, metadata de Fauna en la UI.

### ✅ Bloque D — Segundo módulo real: Baches (completada · 2026-07-24)

> Prueba de fuego de la arquitectura modular diseñada en A-C: agregar un segundo módulo real
> (Baches y calzada) sin tocar el comportamiento existente de Fauna. Rama: `feature/modulo-baches`
> (creada desde `main`, que ya tenía A+B+C mergeados).

**Auditoría previa — supuestos ocultos de "un solo módulo" encontrados (antes de codear):**
- **CRÍTICO: la metadata JSONB NO era genérica.** `CreateReportRequest.Metadata`/
  `ReportDetailDto.Metadata` estaban tipados directo a `FaunaReportMetadata?` y `ReportMapper`
  llamaba incondicionalmente a `TryDeserializeFauna` — un reporte de un segundo módulo habría
  perdido su metadata en silencio (bindeada al shape de Fauna). El comentario decía "se resuelve
  por Module.Key"; ese resolver nunca se escribió. Corregido (ver D2).
- **`GET /api/categories` mezclaba categorías de todos los módulos** y `CategoryDto` no exponía
  `ModuleId` — el cliente no podía saber a qué módulo pertenecía una categoría. Corregido (D1).
- **El selector de categorías del cliente (`groups.ts`) agrupa por rangos de `DisplayOrder` con
  la taxonomía dura de Fauna** ("mascotas 10-19 · granja 20-29 · silvestres 30-89 · otro 90+"),
  usado en crear-reporte y en el filtro del mapa. Categorías de otro módulo con su propio
  DisplayOrder 10/20/30 se habrían agrupado bajo esas mismas etiquetas de Fauna. Documentado como
  contenido propio de Fauna (no generalizado); el nuevo selector de módulo filtra por módulo
  ANTES de agrupar, y solo aplica esta agrupación cuando el módulo elegido es Fauna.
- **`CategoryService.CreateAsync` (ABM) hardcodeaba `ModuleId = Module.FaunaId`** — confirmado en
  código, no solo en el comentario. Corregido (D1): `ModuleId` ahora obligatorio y elegido por la
  autoridad en el ABM.
- **`LocationStep.tsx` (paso 3, compartido por todos los módulos) tenía hardcodeado** el
  placeholder "¿Cómo era el animal? ¿Estaba herido?" sin importar la categoría. Corregido (D3):
  copy resuelto por módulo (`features/categories/moduleCopy.ts`).
- **`DbSeeder.TopUpReportsAsync`** (relleno automático a 60 reportes) elegía categoría al azar
  entre TODAS las activas y siempre escribía "Avistamiento reportado por un vecino de la zona" —
  sin sentido para un bache. Acotado a categorías de Fauna (D4); Baches tiene su propio seed fijo.
- Lo que SÍ generalizó bien, sin tocar nada: el modelo de datos de fondo (`Module`/`Category` +
  FK, `Report.MetadataJson` como string crudo), `Priority` (reusable tal cual), la convención del
  cliente `displayOrder ≥ 90 → "Otro" con texto libre` (funciona para Baches sin cambiar código),
  el aislamiento multi-tenant (Bloque B), y toda la lógica de negocio de `ReportService` (crear,
  validar, cambiar estado, reputación) — no le importa el módulo de la categoría en ningún punto.

**D1 — Módulo Baches + categorías (`backend/`):**
- `Module.BachesId = 2`, Key `"baches"`, Name `"Baches y calzada"`, DisplayOrder 20 (HasData).
- 4 categorías nuevas (Tenant #1): **Bache pequeño** (`cone`, orden 10), **Bache grande**
  (`construction`, orden 20), **Hundimiento de calzada** (`road`, orden 30), **Otro**
  (slug `otro-baches` — el slug `otro` de Fauna ya estaba tomado por el índice único
  `(TenantId, Slug)` —, orden 90, ícono `warning`). **IDs desde 101** (no 24, el siguiente
  correlativo): un ID bajo colisionó con una categoría creada ad-hoc en una sesión anterior de
  este mismo entorno de dev (`PK_Categories` duplicada al aplicar la migración) — reservar un
  bloque alto por módulo evita ese choque en cualquier entorno.
- **Fix del hardcode:** `CreateCategoryRequest`/`CategoryService.CreateAsync` ganan `ModuleId`
  (validado contra `Modules` activos, 400 si no existe) — ya no se fuerza a Fauna. `CategoryDto`/
  `CategoryAdminDto` ganan `moduleId` (aditivo).
- **Nuevo `GET /api/modules`** (público, activos, ordenados) → `ModuleDto(Id, Key, Name,
  DisplayOrder)` + `IModuleService`/`ModuleService`. Necesario para que el cliente arme el
  selector de módulo con nombres reales.
- Migración `BloqueD_BachesModule`: INSERT puro vía `HasData` (a diferencia de las migraciones a
  mano de Bloque A, acá EF scaffoldea sola sin rename — solo son filas nuevas). `Down` reversible.
- **App:** nuevos IconKeys `cone`/`construction`/`road` en `constants/icons.ts`. ABM de categorías
  (`categories.tsx`) gana selector de módulo (chips, solo al crear — el módulo es inmutable, como
  el slug) vía `useModules()`; la lista se ordena por `(moduleId, displayOrder)` y muestra el
  nombre del módulo en cada fila (antes se habrían intercalado categorías de distintos módulos
  con el mismo rango de DisplayOrder). `FALLBACK_CATEGORY_ICON` sigue siendo `'paw-print'` — se
  detectó como otro rastro de "genérico = Fauna" pero se dejó sin tocar a propósito (nunca se
  dispara con datos reales de ningún módulo hoy); backlog si se quiere un fallback neutral.

**D2 — Metadata genuinamente genérica (`backend/`):**
- `CreateReportRequest.Metadata`/`ReportDetailDto.Metadata`: `FaunaReportMetadata?` →
  **`JsonElement?`** (System.Text.Json nativo, sin librerías nuevas). El servicio guarda
  `request.Metadata?.GetRawText()` directo — **simplifica** el camino de escritura (la entidad
  siempre guardó el JSON crudo como string; el paso de (de)serialización tipada era innecesario).
  `ReportMapper` ya no fuerza nada a Fauna: `ReportMetadataJson.Parse(string?)` devuelve
  `JsonElement?` genérico, tolerante (JSON roto → null, igual que antes).
  `FaunaReportMetadata`/`BachesReportMetadata` quedan como *shape documentado* de cada módulo
  (tipado interno de referencia), ya no son el tipo del wire — nadie fuerza el shape del cliente
  al servidor.
- **`BachesReportMetadata`** (nuevo, simple, sin validación de forma — igual que Fauna hoy):
  `BlocksLane?` (¿corta el carril?), `EstimatedSizeCm?` (tamaño aproximado), `IsMainRoad?`
  (¿arteria principal?).
- **Decisión con el usuario:** la captura de esta metadata en la UI queda **backend-only** en
  este bloque (igual que Fauna hoy, que tampoco la captura en pantalla) — el objetivo era probar
  que el mecanismo es genérico (wire + tests), no construir UI nueva que ni Fauna tiene todavía.
- Tests: `ReportMetadataTests.cs` reescrito — un test de Fauna y uno de **Baches** pasan por el
  *mismo* `CreateAsync`/`ReportMapper` sin ningún `if` por módulo, probando la genericidad real.

**D3 — Selector de módulo en crear-reporte (`mobile/`):**
- **Sin paso nuevo** (se mantiene "Paso X de 3", cero fricción extra): el selector de módulo es
  una fila de chips al principio del Paso 2 (`CategoryPriorityStep`), que ahora recibe **todas**
  las categorías y las filtra por `selectedModuleId` antes de agrupar/mostrar.
  **Default: el módulo de menor DisplayOrder (Fauna)** — derivado en el propio render
  (`effectiveModuleId = moduleId ?? modules[0]?.id`, sin `useEffect`+`setState`, que el React
  Compiler rechaza como regla de lint) — un ciudadano reportando fauna no nota ningún cambio de
  flujo ni de taps respecto a antes de este bloque (D5).
- Copy dependiente del módulo (`features/categories/moduleCopy.ts`): tabla chica
  `{searchPlaceholder, otherLabel, otherPlaceholder, descriptionPlaceholder}` por `moduleKey`,
  Fauna con el texto idéntico al de siempre, Baches con el suyo. `CategoryPriorityStep`/
  `LocationStep` reciben el copy ya resuelto por prop, no lo derivan.
- El filtro del mapa (`FiltersSheet`, ciudadano) gana la misma fila de chips de módulo
  ("Todos" + cada módulo). Sin selección → categorías de todos los módulos mezcladas, lista
  plana sin agrupar. Con Fauna elegido → mantiene su agrupación de siempre. Con Baches → lista
  plana (4 categorías no necesitan sub-grupos).
- **Mapa de fondo sin cambios:** sigue mostrando reportes de todos los módulos mezclados por
  defecto — el ícono de categoría ya distingue visualmente (cono/construcción vs. perro/pájaro),
  no hace falta una insignia de módulo aparte. Autoridad (`alerts.tsx`, filtros server-side de
  Fase 10) no se tocó, mismo límite que dejó Bloque C.
- `useModules()` (nuevo hook, `GET /api/modules`, mismo patrón/cache que `useCategories`).

**D4 — Seed de prueba (`backend/`):**
- 6 reportes fijos de Baches en Resistencia (`DbSeeder.SeedBachesReportsAsync`), descripciones
  propias del dominio, estados/prioridades variados, la mayoría con metadata poblada (uno a
  propósito sin metadata, para probar que `null` también anda con el módulo nuevo).
- `TopUpReportsAsync` acotado a categorías de Fauna explícitamente (antes elegía de todas) — el
  relleno aleatorio sigue teniendo sentido ("Avistamiento reportado…"), Baches no participa de él.

**D5 — Verificado que Fauna sigue intacto:**
- `dotnet test` → **108/108 en verde** (previos + `CategoryServiceTests` extendido con el fix del
  hardcode + `ReportMetadataTests` reescrito con Fauna y Baches). `dotnet build` limpio.
  `HealthEndpointTests` (el único que venía fallando por Postgres local mal logueado) pasó esta
  vez — parece resuelto, no investigado a fondo (no era el foco de este bloque).
- App: `npx tsc --noEmit` ✅ y `npx eslint app src` ✅ — 0 errores (un error real de
  `react-hooks/set-state-in-effect` apareció y se corrigió en el camino, ver D3) y los mismos 4
  warnings preexistentes de siempre, cero nuevos.
- **Smoke HTTP real contra la API levantada:** `GET /api/modules` (Fauna+Baches) y
  `GET /api/categories` (27 = 23+4, todas con `moduleId`) ✅. `POST /api/reports` con categoría de
  Baches + metadata Baches (`{"blocksLane":true,...}`) → el detalle la devuelve intacta, en la
  base queda como jsonb (probado round-trip real, no solo en tests). ABM: crear categoría con
  `moduleId` de Baches → respeta el módulo pedido (ya no hardcodea Fauna); `moduleId` inexistente
  → 400. **Fauna sin metadata (mimetizando exactamente al cliente real de hoy) → sigue
  funcionando idéntico**, `detail.metadata` es `null` como siempre. `GET /api/reports` devuelve
  ambos módulos mezclados sin ningún cambio de código en el servicio.
- Datos de seed verificados en Postgres: `Modules` = 2 (fauna, baches) · Categories = 27 (23+4) ·
  6 reportes de Baches con metadata coherente · total de reportes sin perder los de Fauna.
- Probado a mano en dispositivo real: crear reporte sin tocar el selector (default Fauna) → mismo
  flujo/copy de siempre; cambiar a Baches → categorías/copy propios, publicar, se ve en
  mapa/detalle/lista de autoridad.

**Pendiente / backlog:**
- Captura de metadata en la UI (Fauna y Baches) — diferido a propósito, ver D2.
- `FALLBACK_CATEGORY_ICON = 'paw-print'` sigue siendo el fallback global de íconos — cosmético,
  nunca se dispara con datos reales hoy.
- Filtros de autoridad (`alerts.tsx`) sin selector de módulo — mismo límite que Bloque C.
- `TenantModule` (habilitar módulos por tenant) sigue en backlog — hoy Fauna y Baches están
  disponibles para todos los tenants existentes, a propósito (no era parte de este bloque).

---

## 16. Cómo apagar el mock fallback de la app (post-Fase 5)

Con el backend de alertas ya en pie, pasar la app a **datos reales**:

1. **`mobile/src/features/alerts/services/alertsService.ts`** — sacar los fallbacks:
   - Borrar los `try { … } catch (error) { if (isNotImplemented(error)) … }` de `list`,
     `followed`, `mine` y `getById`; dejar solo la llamada real (`const { data } = await
     apiClient.get(...); return data;`).
   - Borrar la función helper `filterMock`.
   - Quitar los imports `import { isNotImplemented } from '@/lib/network';` y
     `import { mockAlertDetail, MOCK_ALERTS } from '../mocks';`.
   - (Opcional) agregar `unfollow(id)` → `apiClient.delete(\`/alerts/${id}/follow\`)` para usar el
     `DELETE` nuevo. Las mutaciones `validate`/`follow`/`setStatus` ya pegan al endpoint real.
2. **`mobile/src/features/alerts/mocks.ts`** — borrar `MOCK_ALERTS` y `mockAlertDetail`
   (fixtures de alertas). `MOCK_STATS` ya no existe (Fase 9 lo sacó junto con el fallback de
   `statsService` — ver abajo); queda solo `MOCK_CATEGORIES` (red de seguridad de categorías;
   opcional).
3. **`mobile/src/lib/network.ts`** — **no** borrar `isNotImplemented`: lo sigue usando
   `useCategories` a propósito. `statsService` (Fase 9) ya no lo usa, pega directo al endpoint
   real sin fallback.
4. **`profileService.update` (`PUT /users/me`)** ya funciona (antes 404 → toast). Sin cambios de
   código; verificar que Editar perfil (G2) y Configuración (G4 radio) persisten.
5. **Verificación:** `cd mobile && npx tsc --noEmit` (el contrato ya coincide con los DTOs del
   backend) y probar Mapa/Alertas/Detalle/Mis reportes/Seguidas contra el API real.

---

## 17. Gotchas técnicos (trampas conocidas — leer antes de tocar lo relacionado)

> Cosas que ya nos mordieron una vez. Si vas a subir archivos binarios, hacer queries con EF, o
> servir imágenes de Firebase, leé esto primero.

1. **Subida de binarios en RN/Expo → usar `expo-file-system`, NO `fetch().blob()`.**
   Para subir un archivo (foto de alerta, y a futuro foto de perfil) a una **signed URL** de
   Firebase/GCS/S3, usar `expo-file-system/legacy` `FileSystem.uploadAsync(url, fileUri, { httpMethod:
   'PUT', uploadType: FileSystemUploadType.BINARY_CONTENT, headers })`. **NO** usar
   `await fetch(localUri).blob()` + `fetch(url, { method:'PUT', body: blob })`.
   - **Por qué:** en Android el camino del blob sube seguido un **body vacío** — el PUT da **HTTP
     200 pero el objeto queda en 0 bytes**, así que el archivo "sube" pero después no se ve. Fue
     la causa raíz del bug de la foto de alerta en Fase 6.1 (el mapeo de `photoUrl` estaba bien;
     el problema era la subida). `uploadAsync` stremea los bytes reales de forma nativa.
   - **Cómo aplicar:** chequear `result.status` 2xx; no tragarse el error en silencio. Ref:
     `mobile/src/features/alerts/services/storageService.ts`.

2. **EF Core: `.Include()` va ANTES de `.Select()`, nunca después.**
   Un `Include` después de una proyección `Select` se **ignora** silenciosamente → la navegación
   llega `null` → NRE al mapear. Fue la causa del bug de la pestaña "Seguidas" (HTTP 500). Si
   necesitás ordenar por una entidad y devolver otra, incluí la navegación **antes** de proyectar
   (o no proyectes en la query y mapeá en memoria). Ref: `AlertService.Queries.FollowedAsync`.

3. **URLs públicas de Firebase Storage para objetos subidos por signed URL.**
   Los objetos subidos con una signed URL (GCS) **no** llevan el `firebaseStorageDownloadTokens`
   que genera el SDK de Firebase, así que la `publicUrl`
   (`firebasestorage.googleapis.com/.../o/…?alt=media`) **solo es legible si las Storage Rules
   permiten lectura pública** (`allow read`). Si una foto "subió 200" pero no renderiza, este es
   el primer sospechoso después de descartar la subida (gotcha #1).

4. **Google Maps en Android necesita API key sí o sí.**
   `react-native-maps` usa Google Maps en Android: **sin** `android.config.googleMaps.apiKey` en
   `app.json` el mapa sale **gris/en blanco** (emulador incluido). iOS usa Apple Maps y no necesita
   key. (Ver también el comentario en `AlertMapView.tsx`.)

5. **Mapas y permisos nativos requieren development build, no Expo Go.**
   `react-native-maps`, `expo-image-picker`, `expo-location` y `expo-file-system` necesitan
   `npx expo run:android` / `run:ios`. Expo Go no alcanza.

6. **Multi-tenancy: el filtro global es automático — NO lo evites (Bloque B).**
   Toda query sobre `Report`/`Category`/`Organization` (y las hijas de Report) ya está acotada al
   tenant del caller por el `HasQueryFilter` de `AppDbContext`. **Nunca uses `IgnoreQueryFilters()`
   en código de producción** (grep debe dar cero fuera de `Habita.Tests`) — eso abre una fuga
   cross-tenant. Para crear entidades tenant-owned, **no seteés `TenantId` a mano**: lo estampa
   `SaveChanges` desde el `ITenantProvider`. `User` es la excepción (sin filtro global, `TenantId`
   explícito). Si necesitás correr fuera de un request (un job, un seeder), construí el contexto con
   `SystemTenantProvider` **a propósito** (como `DbSeeder`), nunca dependas de que "no haya
   HttpContext" — el provider de request es fail-closed (tenant 0 → vacío), no modo sistema.

7. **`§18` (modelo de tenancy) — leelo antes de agregar una entidad nueva al dominio.**
   Decidir si es por-tenant (columna + filtro, o navegación) o global cambia el diseño; ver la
   tabla de decisión ahí.

---

## 18. Modelo de multi-tenancy (Bloque B) — decisión y reglas

> Cada `Tenant` es un municipio/cliente. **Requisito absoluto: cero fugas de datos entre tenants.**
> El aislamiento es **automático por diseño** (filtro global de EF Core), no por disciplina.

**Tabla de decisión — al agregar una entidad nueva, ¿es por-tenant o global?**

| Tipo | Cómo | Ejemplos |
|---|---|---|
| Por-tenant, con columna | `int TenantId` + `: ITenantOwned` + FK→Tenant + `HasQueryFilter` en `AppDbContext` + índice | `Report`, `Category`, `Organization` |
| Por-tenant, por navegación | Sin columna; `HasQueryFilter(x => … x.Padre.TenantId == …)` (join sobre FK indexada) | hijas de `Report`: `ReportValidation`/`Follow`/`StatusLog` |
| Columna, SIN filtro global | `int TenantId` explícito (no `ITenantOwned`), sin `HasQueryFilter` | `User` (el login busca por email **antes** de tener claim; un filtro rompería la auth). Seguro porque ningún endpoint lista usuarios |
| Global (sin TenantId) | Nada | `Module` (catálogo de producto), `Notification` (ya caller-scoped por `UserId`), `PushToken`/`RefreshToken`/`VerificationCode` (per-user por token), Identity Roles/UserRoles |

**Piezas clave (todas en `backend/`):**
- `Infrastructure/Tenancy/ITenantProvider.cs` — `TenantId` + `IsSystem`. Implementaciones:
  `HttpContextTenantProvider` (request, lee claim `tenant_id`; **fail-closed**: sin claim → tenant 0
  → vacío) y `SystemTenantProvider` (`IsSystem = true`, sin filtro — seeder/design-time/tests).
- `Infrastructure/Tenancy/ITenantOwned.cs` — marca para el estampado automático de `TenantId` en
  `AppDbContext.SaveChanges` (solo entidades `Added` con `TenantId == 0`, y solo fuera de modo sistema).
- `AppDbContext` — ctor `(DbContextOptions, ITenantProvider? = null)` (null ⇒ sistema, preserva
  `TestDb`/design-time); los 6 `HasQueryFilter` en `OnModelCreating`.
- `Configuration/TenancyOptions.cs` — `Tenancy:DefaultTenantId` (guest/registro nuevo; fail-fast al
  arrancar).
- Claim: `TokenService.CreateAccessToken(…, int tenantId, …)`; `ClaimsPrincipalExtensions.GetTenantId()`.
- SignalR: `Hubs/ReportGroups.cs` (prefijo `t{tenantId}-`), `ReportsHub` (tenant del caller),
  `ReportRealtimeNotifier` (tenant del reporte).
- Fuga que hubo que cerrar a mano: destinatarios de notificaciones en `NotificationService`
  (`User` no tiene filtro global → el join filtra por `report.TenantId` explícito).

**Tests:** `Habita.Tests/TestDb.cs` expone `TestTenantProvider` mutable (`UseTenant(n)`/`UseSystem()`);
`TenantIsolationTests` es la red de seguridad (correr siempre que se toque el filtro o una entidad
tenant-owned).

**Backlog (NO implementado):** panel super-admin de alta de tenants, blanqueo de marca, facturación,
resolución de tenant por subdominio/app-build (hoy todo cae a `DefaultTenantId`), `TenantModule`
(habilitar módulos por tenant). Agregar `TenantId` a más entidades es aditivo si hace falta.
