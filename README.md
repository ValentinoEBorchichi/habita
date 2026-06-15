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
- Tests: `dotnet test`

La configuración de desarrollo (connection string, JWT key, Firebase) vive en
`Habita.API/appsettings.Development.json` (gitignored). Ajustá el connection
string a tu PostgreSQL. `appsettings.json` queda con las claves vacías.

> El endpoint `/api/health` levanta sin base de datos. Las migraciones de EF Core
> se agregan en la siguiente fase.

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

La pantalla inicial muestra **"Habita"** y consume `GET /api/health` para
confirmar la conexión con el backend.

---

## Correr todo junto en desarrollo

1. Levantá PostgreSQL y configurá el connection string en `appsettings.Development.json`.
2. Terminal 1 → `cd backend && dotnet run --project Habita.API`
3. Terminal 2 → `cd mobile && npx expo start`
4. Abrí la app: si en la pantalla inicial aparece **"Backend OK · status: ok"**,
   la comunicación funciona.
