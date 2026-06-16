# Habita

App colaborativa para reportar y gestionar **fauna urbana** en Resistencia, Chaco.

Monorepo con dos proyectos:

- **`/backend`** — C# ASP.NET Core Web API (.NET 10) + EF Core + PostgreSQL + Identity/JWT + SignalR.
- **`/mobile`** — React Native + Expo (SDK 56) con expo-router.

La fuente de verdad del proyecto es [`agt.md`](./agt.md).

---

## Requisitos

- .NET SDK 10
- Node 20+ y npm
- PostgreSQL (local o un host como Railway/Render)
- Expo Go o un development build para correr la app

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
>   "Jwt": { "Key": "dev-only-clave-larga-cambiar-1234567890abcd", "Issuer": "habita-api", "Audience": "habita-app" }
> }
> ```

En Development, al arrancar se aplican las migraciones (incluida `AuthRefreshTokens`)
y se seedean roles + usuarios demo automáticamente.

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

Al abrir la app sin sesión, se pide automáticamente un token de **invitado**
(`POST /api/auth/guest`) y se entra como ciudadano anónimo. Desde ahí se puede
**registrar** o **iniciar sesión**: al cargar el perfil, el `_layout` rutea a
`(citizen)` o `(authority)` según el rol (la autoridad usa el tema oscuro).
Login de prueba con la autoridad: `autoridad@habita.com` / `Admin1234!`.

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
**kitchen sink** (`app/kitchen-sink.tsx`): hay un link "Ver biblioteca de UI"
en las pantallas de ciudadano y autoridad, o navegá a la ruta `/kitchen-sink`.

Reglas del DS: usar siempre tokens (nunca hex sueltos), targets táctiles ≥48px,
y el color **nunca va solo** (severidad/estado = color + ícono + texto).

---

## Correr todo junto en desarrollo

1. Levantá PostgreSQL y configurá el connection string en `appsettings.Development.json`.
2. Terminal 1 → `cd backend && dotnet run --project Habita.API`
3. Terminal 2 → `cd mobile && npx expo start`
4. Abrí la app: si en la pantalla inicial aparece **"Backend OK · status: ok"**,
   la comunicación funciona.
