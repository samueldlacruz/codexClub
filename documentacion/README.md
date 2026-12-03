# Modo Offline — Documentación

Estrategia **offline-first** del módulo _Modo Offline_: la app continúa funcionando sin conexión almacenando los datos localmente en **`@ionic/storage`** y sincronizándolos automáticamente al recuperar la red.

- **Ruta en la app:** `/offline` (menú lateral → _Modo Offline_)
- **Código fuente:** [`src/modo_offline/`](../src/modo_offline/)
- **Código comentado (esta carpeta):** [`codigo/`](codigo/)

---

## 1. Diagrama de flujo

Detección de conectividad → guardado local → sincronización al reconectar:

```mermaid
flowchart TD
    A[Usuario pulsa<br/>Guardar registro] --> B{¿Conexión efectiva?<br/>networkOnline AND NOT simulatedOffline}

    B -->|Sin conexión| C[Toast amigable:<br/>Estás sin conexión,<br/>tus datos se guardarán<br/>localmente]
    C --> D[Persistir en @ionic/storage<br/>id UUID · syncState: pending<br/>createdAt / updatedAt]
    B -->|Con conexión| E[Persistir en @ionic/storage<br/>id UUID · syncState: pending]
    E --> F[sync en 2.º plano]

    D --> G[Cola de pendientes<br/>records.filter pending o error]
    F --> G

    H[Listener networkStatusChange<br/>connected: true] --> I{¿Transición<br/>offline → online?}
    I -->|sí| G
    I -->|no| Z[Fin]

    G --> J{¿Ya hay un sync<br/>en curso?}
    J -->|sí| K[Salto: already-syncing<br/>sin reenviar nada]
    J -->|no| L[Guard síncrono isSyncing<br/>marcar cada registro: syncing]

    L --> M[Adaptador.send record]
    M -->|éxito| N[synced]
    M -->|fallo| O[error<br/>datos conservados<br/>listos para reintentar]
    L -->|se corta la red<br/>a mitad| P[restantes → pending<br/>sin pérdida de datos]

    N --> Q[Archivo opcional<br/>archiveSynced]
    O --> G
    P --> G

    K --> Z
    Q --> Z
```

---

## 2. Capturas

### IMAGEN 1 — Guardado sin conexión

**Qué debe verse:** el toast _"Estás sin conexión, tus datos se guardarán localmente"_ tras guardar un registro, y el registro en estado **Pendiente de sincronización** en la lista.

![alt text](capturas/captura-01-mensaje-offline.png)
![alt text](capturas/captura-02-lista-pendientes.png)
![alt text](capturas/captura-03-sincronizacion.png)
---

## 3. Decisiones de diseño

**Adaptación a la arquitectura real del proyecto y elección del almacén.** El material de referencia está escrito para Ionic + Angular, pero este proyecto es **Ionic React 9 + React 19 + Vite + Capacitor 8**: no existe `app.module.ts` ni `IonicStorageModule.forRoot`. En su lugar, el servicio instancia `new Storage()` directamente (el equivalente correcto en React) manteniendo la configuración que sí importa de la Parte F: `driverOrder: [Drivers.IndexedDB, Drivers.LocalStorage]`, de modo que se usa IndexedDB con respaldo automático en localStorage **sin bloquear el hilo principal** (API asíncrona, mayor capacidad y soporte nativo de objetos, a diferencia de `localStorage` puro que es síncrono y solo guarda strings). La detección de red reutiliza `@capacitor/network`, la misma fuente que el indicador de conectividad ya existente en la app, para que no haya dos verdades contradictorias sobre el estado de la red.

**Máquina de estados y corrección del flujo del documento.** Cada registro recorre `pending → syncing → synced | error`, lo que hace visible en UI lo que en el ejemplo de la Parte E era una simple cola `pendingSync`. Además se añadieron dos garantías de seguridad que el código de referencia no tenía: (1) un **guard síncrono** `isSyncing` activado antes del primer `await`, de modo que dos reconexiones simultáneas jamás disparen doble envío; (2) en el fallo del envío **no se limpia la cola** — el ejemplo del documento hacía `localStorage.removeItem()` incluso tras un `break` en el `catch`, borrando pendientes nunca enviados. Aquí el registro fallido queda en `error` con su payload intacto para reintentar, y si la conexión se corta a mitad de la cola los restantes vuelven a `pending`. Un registro atascado en `syncing` (p. ej. por un error de persistencia) se auto-recupera en el siguiente `sync()` o al reiniciar la app.

**Sin backend, sin mentiras.** El proyecto no tiene API real, así que la sincronización usa un **adaptador demo local** claramente identificado como tal (la pantalla lo advierte: _"Demostración local, sin backend"_). El servicio expone `setSyncAdapter()` para inyectar en el futuro un adaptador HTTP real sin tocar la lógica de colas ni de estados — el patrón _Strategy_ mantiene el offline-first independiente del transporte. Para poder probar todo el flujo sin manipular el WiFi del dispositivo, la pantalla incluye dos controles de demostración: _Simular sin conexión_ (fuerza `effectiveOnline = false`) y _Simular fallo de envío_ (hace fallar el adaptador para observar el estado `error`). El archivado de sincronizados es una acción explícita (`archiveSynced`) en lugar de automática, precisamente para que el estado **"Sincronizado"** sea observable en las capturas antes de que los registros salgan de la lista activa.

**Estado global fuera de React.** El servicio es un **singleton** con su propio estado, suscriptores y snapshot cacheado; la UI se conecta mediante `useOffline()` → `useSyncExternalStore`, el hook oficial de React para stores externos. El snapshot se invalida solo dentro de `notify()` y se devuelve con referencias estables, evitando bucles de render. Así el mismo servicio puede alimentar la pantalla demo, el indicador de red y (en el futuro) cualquier otra vista sin duplicar lógica de persistencia o de sincronización.

---

## 4. Código comentado

Copias documentales de los archivos de `src/modo_offline/` con anotaciones didácticas del flujo paso a paso:

| Archivo original                      | Copia comentada                                                              |
| ------------------------------------- | ---------------------------------------------------------------------------- |
| `src/modo_offline/offline.service.ts` | [`codigo/offline.service.comentado.ts`](codigo/offline.service.comentado.ts) |
| `src/modo_offline/useOffline.ts`      | [`codigo/useOffline.comentado.ts`](codigo/useOffline.comentado.ts)           |
| `src/modo_offline/OfflineDemo.tsx`    | [`codigo/OfflineDemo.comentado.tsx`](codigo/OfflineDemo.comentado.tsx)       |

> **Nota:** son instantáneas para lectura. Si modificas el código fuente, vuelve a copiarlo y a ampliar los comentarios aquí.

---

## 5. Cómo verificarlo en local

```bash
npm run lint        # ESLint + Prettier + typecheck e2e
npm run test:unit   # 12 tests (servicio offline + app)
npm run build       # tsc + vite build
npm run dev         # → http://localhost:5173 → menú "Modo Offline"
```

Regenerar las capturas automatizadas (opcional):

```bash
npx playwright test e2e/capturas.spec.ts
```
