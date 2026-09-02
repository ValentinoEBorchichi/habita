# Habita
[![Codacy Badge](https://app.codacy.com/project/badge/Grade/0022f01be22c4d5ba55904c9a519d1fb)](https://app.codacy.com?utm_source=gh&utm_medium=referral&utm_content=&utm_campaign=Badge_grade)

App colaborativa para reportar y gestionar **fauna urbana** en Resistencia, Chaco.

Monorepo con dos proyectos:

- **`/backend`** — C# ASP.NET Core Web API (.NET 10) + EF Core + PostgreSQL + Identity/JWT + SignalR.
- **`/mobile`** — React Native + Expo (SDK 56) con expo-router.



---

## Requisitos

- .NET SDK 10
- Node 20+ y npm
- PostgreSQL (local o un host como Railway/Render)
- Proyecto **Firebase** con Storage habilitado + service account JSON (`firebase-admin.json`).
  El backend **no arranca** sin esa config (fail-fast — ver más abajo).
- Un **development build** (EAS) para correr la app: por mapas, cámara, GPS y subida de
  archivos, **Expo Go no alcanza**.

---

## Backend (`/backend`)

```bash
cd backend
dotnet restore
dotnet run --project Habita.API        # http://localhost:5000
```

- Health check: `GET http://localhost:5000/api/health` → `{ "status": "ok" }`
- Doc de la API (Scalar, solo dev): `http://localhost:5000/scalar/v1`
- Tests: `dotnet test` (el host de test levanta la app completa, que en Development
  aplica migraciones + seed: **necesita PostgreSQL corriendo**).

La configuración de desarrollo (connection string, JWT key, Firebase) vive en
`Habita.API/appsettings.Development.json` (gitignored). Ajustá el connection
string a tu PostgreSQL. `appsettings.json` queda con las claves vacías.

> **Importante:** `Jwt.Key` debe estar seteada (cualquier string largo, ≥ 32 chars)
> o no se pueden firmar los tokens. Ejemplo mínimo de `appsettings.Development.json`:
>
> ```json
> {
>   "ConnectionStrings": { "Default": "Host=localhost;Database=habita;Username=postgres;Password=postgres" },
>   "Jwt": { "Key": "dev-only-clave-larga-cambiar-1234567890abcd", "Issuer": "habita-api", "Audience": "habita-app" },
>   "Firebase": { "ProjectId": "tu-proyecto", "CredentialPath": "firebase-admin.json", "StorageBucket": "tu-proyecto.firebasestorage.app" }
> }
> ```

> **Firebase (fail-fast):** la API valida la sección `Firebase` al arrancar y **no levanta**
> si falta `ProjectId`/`StorageBucket`/`CredentialPath` o si el archivo apuntado por
> `CredentialPath` (ej. `Habita.API/firebase-admin.json`, **gitignored**) no existe. Ese JSON
> es el service account de Firebase Admin y **nunca** se commitea. La private key se queda en
> el server: el cliente sube las fotos con una **signed URL V4** de corta duración.

> **Geocoding (opcional, no fail-fast):** `"Geocoding": { "Key": "<tu-key>" }` habilita el
> buscador de zona/dirección del mapa del ciudadano (`GET /api/geocode`, proxy a Google
> Geocoding API). Es una key **distinta** de la de Google Maps del cliente (`mobile/app.json`,
> restringida al paquete Android) — restringila por IP. Si falta o la key generó (ej.
> `REQUEST_DENIED`, timeout), el endpoint devuelve 204 en vez de romper: la búsqueda por
> categoría sigue funcionando igual, solo la de lugar no encuentra nada.

> **Rate limiting:** `POST /auth/login`, `/auth/guest/request-code` y
> `/auth/register/request-code` están limitados a **5 intentos / 5 min por IP** (nativo de
> ASP.NET Core, sin config adicional).

En Development, al arrancar se aplican las migraciones automáticamente (la última es
**`AlertStatusLogAuthorityNullable`** — hace `AlertStatusLog.AuthorityId` nullable para el log
de creación, ver más abajo) y se seedean roles + usuarios demo, ~60 alertas de prueba (para el
paginado) y se reajusta la secuencia de `FaunaCategories.Id`. Para aplicarlas a mano:
`dotnet tool run dotnet-ef database update --project Habita.API`.

### Auth — probar los tres caminos

Usuarios demo (seed): autoridad **`autoridad@habita.com` / `Admin1234!`** ·
ciudadano **`vecino@habita.com` / `Vecino1234!`**.

1. **Invitado (guest):**
   ```bash
   curl -s -X POST http://localhost:5000/api/auth/guest
   # → { accessToken, refreshToken: null, expiresAtUtc, user: { role: "Anonymous" } }
   curl -s http://localhost:5000/api/users/me -H "Authorization: Bearer <accessToken>"
   # → perfil sintético con role "Anonymous"
   ```
2. **Registro (Citizen):**
   ```bash
   curl -s -X POST http://localhost:5000/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{"email":"nuevo@habita.com","password":"Vecino1234!","displayName":"Nuevo Vecino"}'
   # → access + refresh, user.role "Citizen"
   ```
3. **Login autoridad:**
   ```bash
   curl -s -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"autoridad@habita.com","password":"Admin1234!"}'
   # → user.role "Authority" (el rol se lee de AspNetUserRoles, no de User.Role)
   ```
4. **Refresh:** `POST /api/auth/refresh` con `{ "refreshToken": "<el de login>" }` → nuevo par (el viejo queda revocado).
5. **Reset de contraseña:** `POST /api/auth/forgot-password` con `{ "email": "..." }` → el token de reset aparece en los **logs del backend** (email mockeado en dev). Usalo en `POST /api/auth/reset-password`.

### ABM de categorías (Authority) — CRUD completo

`FaunaCategory` es gestionable desde la app por la autoridad (antes solo se tocaba a mano en la
base). Es el 3.er ABM completo del dominio (junto con Alert y el follow alta/baja):

| Método | Ruta | Rol | Notas |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | público | solo **activas** (alimenta el selector de crear-alerta) |
| `GET` | `/api/categories/all` | Authority | todas, incl. inactivas (panel de gestión) |
| `POST` | `/api/categories` | Authority | crea (`Name`, `Slug`, `IconKey`, `DisplayOrder`) |
| `PUT` | `/api/categories/{id}` | Authority | edita (`Name`, `IconKey`, `DisplayOrder`, `IsActive`); el **slug es inmutable** |
| `DELETE` | `/api/categories/{id}` | Authority | **baja lógica** (`IsActive = false`) — preserva la FK/historial de las alertas |

- **Slug único → 409** (no 500): pre-chequeo + `catch (DbUpdateException)` sobre el índice único.
- **`Name` sanitizado** con el mismo `ITextSanitizer` de la fase XSS (texto libre de la autoridad).
- La **baja/alta** se hace con `IsActive` (DELETE = baja lógica, `PUT IsActive=true` = alta), así el
  ABM queda completo sin romper integridad referencial.

### Transacción maestro–detalle con rollback (crear alerta)

`POST /api/reports` inserta la **cabecera** (`Report`) y su **primer `ReportStatusLog`** (detalle, estado
`Pending`, "Reporte creado") dentro de **una transacción explícita** (`BeginTransactionAsync` →
`SaveChanges` ×2 → `Commit`). Si cualquiera de las dos inserciones falla, **rollback total**: nunca
queda un `Alert` sin su log inicial. El log de creación no es una acción de autoridad (y el reportante
puede ser un invitado sin fila en `Users`), por eso `AlertStatusLog.AuthorityId` pasó a ser **nullable**
— además esto refuerza la auditoría: la tabla es ahora el **historial de estados completo desde la
creación**. Cubierto por tests (`Alert_creation_rolls_back_both_rows_when_the_initial_log_fails`).

---

## Mobile (`/mobile`)

```bash
cd mobile
npm install
cp .env.example .env                    # y completá los valores
npx expo start
```

En `.env`, `EXPO_PUBLIC_API_URL` debe apuntar al backend:

- Emulador Android: `http://10.0.2.2:5000`
- iOS simulator / web: `http://localhost:5000`
- Dispositivo físico: `http://<IP-de-tu-PC>:5000` (misma red)

La primera vez se muestra el **onboarding** (3 slides). En el último, el vecino
elige: **"Reportar sin cuenta"** entra como invitado (`POST /api/auth/guest`) o
**"Crear cuenta"** va al registro. Si ya hay una sesión guardada se restaura directo
y el `_layout` rutea a `(citizen)` o `(authority)` según el rol (la autoridad usa el
tema oscuro). Login de prueba con la autoridad: `autoridad@habita.com` / `Admin1234!`.

### Biblioteca de UI (Design System)

Los tokens y componentes reutilizables viven en `mobile/src`:

- **`theme/tokens.ts`** — tokens exactos de `agt.md §6` (colores claro/oscuro,
  espaciado, radios, tipografía) con tipado fuerte.
- **`theme/ThemeProvider.tsx` + `useTheme()`** — resuelven el tema por rol
  (ciudadano = claro, autoridad = oscuro). Acepta `mode` para forzar un tema.
- **`theme/fonts.ts`** — carga **Plus Jakarta Sans** (400/500/600/700/800) con
  `expo-font`; el splash se mantiene hasta que las fuentes estén listas.
- **`constants/icons.ts`** — mapeo de íconos **Lucide** (Foundations §7.5) +
  helper `getCategoryIcon` / `resolveCategoryIconKey` para las categorías de fauna.
- **`components/ui/`** — biblioteca de componentes (Foundations §8). Importá
  desde el barrel: `import { Button, AlertCard, … } from '@/components/ui'`.

Para ver **todos los componentes en ambos temas**, abrí la pantalla temporal
**kitchen sink** navegando a la ruta `/kitchen-sink`. Solo funciona en un build de **dev**
(`__DEV__`) — en una build de release la ruta rebota sola a onboarding, no hace falta sacarla.

Reglas del DS: usar siempre tokens (nunca hex sueltos), targets táctiles ≥48px,
y el color **nunca va solo** (severidad/estado = color + ícono + texto).

### Pantallas y navegación

Toda la app es navegable con su data layer (`UI → hooks (TanStack Query) →
services → API`). El árbol de rutas de **expo-router**:

```
app/
├─ index.tsx                         # bootstrap / splash
├─ onboarding.tsx                    # 3 slides (primer uso)
├─ (auth)/  login · register · forgot-password
├─ (citizen)/                        # tema claro
│   ├─ (tabs)/  index (Mapa) · alerts · profile     # NavBar 3 tabs
│   ├─ alert/[id]                    # detalle (mode anon/registered)
│   └─ profile/  edit · history
└─ (authority)/                      # tema oscuro
    ├─ (tabs)/  index (Panel) · alerts · map · stats # NavBar 4 tabs
    ├─ authority/alert/[id]          # detalle operativo
    └─ authority/categories          # ABM de categorías (desde "Cuenta")
```

- **Mapa del ciudadano (Fase 6):** mapa interactivo real con `react-native-maps`
  —markers agrupados con `supercluster`, pulse en los recientes, tu posición— y **crear alerta**
  desde el FAB (3 pasos, foto opcional). **Buscador**: si el texto matchea una categoría conocida
  filtra los markers en vivo (con **selección múltiple** de categoría/prioridad/estado desde los
  filtros — OR dentro de cada grupo, AND entre grupos); si no matchea ninguna, se interpreta como
  zona/dirección y centra el mapa vía un proxy de **Google Geocoding API** en el backend (nunca
  falla fuerte: sin resultado, mismo estado de "sin resultados"). **Botón de recentrar** sobre el
  mapa. El mapa de la **autoridad** usa el mismo `AlertMapView` (no es un placeholder) y también
  recibe alertas/cambios de estado en **tiempo real** por SignalR, igual que el del ciudadano.
- **Eliminar reporte (soft delete):** en el detalle, el dueño (Citizen o el guest que la
  creó) o una autoridad pueden cancelar una alerta **mientras siga `Pending` y sin
  validaciones**. Confirma con un modal; la alerta cancelada desaparece del mapa y de
  todas las listas (`DELETE /api/reports/{id}` → estado `Cancelled`, no borra la fila).
- **Gestión de categorías (autoridad):** Panel → "Cuenta" → **Gestionar categorías**
  (`authority/categories`): listar (activas + inactivas), crear, editar y dar de baja/alta con un
  toggle. Reusa el Design System (`Input`, `Button`, `Icon` con preview del `IconKey`). Consume el
  CRUD de `/api/categories` (ver Backend); al dar de baja, el selector de crear-alerta la deja de
  mostrar (invalida `['categories']`).
- **Estados (`agt.md §4.4`):** cada pantalla maneja loading (Skeleton), cargado,
  vacío, error (+reintentar) y offline; el Mapa de ciudadano además resuelve
  permiso de **GPS** real (`expo-location`) y muestra el banner cuando no está.
- **Deep links:** `habita://alert/{id}` → detalle ciudadano ·
  `habita://authority/alert/{id}` → detalle operativo (autoridad).
- **Reputación (F14):** `features/profile/reputation.ts` resuelve el nivel
  (Nuevo/Vecino activo/Confiable/Referente) por umbral de puntos; se ve en el
  Perfil (badge + progreso) y en el reporter del detalle de alerta.
- **Perfil:** Editar (nombre/zona/foto) y **Configuración** separadas (G2/G4); la
  Configuración tiene el slider de radio de avisos (100 m–5 km) + tipos de fauna.

> **Mapa en Android — leer antes de probar:** `react-native-maps` usa Google Maps en
> Android, que necesita una API key real en `app.json` (`android.config.googleMaps.apiKey`).
> Sin esa key el mapa sale **gris** en Android (emulador incluido); en iOS usa Apple Maps
> y anda sin key. La key real ya está puesta en `app.json`. Por esto —y por la cámara/GPS/
> subida de fotos— el mapa requiere un **development build**, no Expo Go.

> **Datos reales:** el `AlertsController` ya está (listar/crear/validar/seguir/cambiar estado/
> **eliminar** + `upload-token`), así que alertas, categorías y perfil pegan al backend real.
> La **foto** de las alertas usa **Firebase Storage real**: el backend firma una signed URL V4
> y el cliente sube el binario con `expo-file-system` (no `fetch().blob()` — ver `agt.md §17`).
> **Stats también es real** (`StatsController`, resumen + heatmap + export PDF) desde Fase 9 —
> no quedan pantallas con fixtures de dev salvo que el backend esté abajo.

---

## Correr todo junto en desarrollo

1. Levantá PostgreSQL y configurá el connection string en `appsettings.Development.json`.
2. Terminal 1 → `cd backend && dotnet run --project Habita.API`
3. Terminal 2 → `cd mobile && npx expo start`
4. Abrí la app: si en la pantalla inicial aparece **"Backend OK · status: ok"**,
   la comunicación funciona.
