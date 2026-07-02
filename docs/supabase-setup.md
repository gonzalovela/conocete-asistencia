# Configuracion de Supabase

## 1. Crear proyecto

En Supabase crea un proyecto para Conocete Asistencia.

Guarda:

- Project URL
- anon public key
- service_role key

## 2. Variables locales

Copia `.env.example` a `.env.local` y completa:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

La `service_role` se usa solo en servidor para importar actividades y registrar respuestas del bot. No debe exponerse en navegador.

## 3. Crear tablas

En Supabase > SQL Editor pega y ejecuta:

`supabase/schema.sql`

## 4. Probar conexion

Con la app corriendo:

```bash
curl http://localhost:3001/api/dashboard/summary
```

Si responde `connected: true`, Supabase quedo conectado.

## 5. Importar actividades

Sube el CSV desde:

`/upload`

O prueba por terminal:

```bash
curl -F "file=@docs/monthly-template.csv;type=text/csv" \
  http://localhost:3001/api/import/activities
```

Debe responder `saved: true`.

## 6. Flujo actual del bot

El endpoint `/api/chat/events` ya puede:

- responder `hola`;
- marcar cancelado si recibe `cancelado` o `cancelada`;
- guardar el primer numero como asistentes;
- guardar el segundo numero como inscritos;
- guardar texto como instructor.

La siguiente mejora es crear estado conversacional explicito para que el bot pregunte paso a paso y no dependa solo del orden de respuestas.
