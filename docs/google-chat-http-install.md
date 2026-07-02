# Instalacion HTTP de Conocete Bot

## Estado actual

Este proyecto ya tiene un endpoint HTTP minimo para Google Chat:

`/api/chat/events`

Cuando este desplegado, la URL publica debe verse asi:

`https://asistencia.conocete.acropolis.pe/api/chat/events`

## Prueba antes de conectar Google Chat

```bash
curl https://asistencia.conocete.acropolis.pe/api/chat/events
```

Debe responder:

```json
{"ok":true,"service":"conocete-google-chat-bot","expectedMethod":"POST"}
```

Luego prueba un evento parecido al de Google Chat:

```bash
curl -X POST https://asistencia.conocete.acropolis.pe/api/chat/events \
  -H "Content-Type: application/json" \
  -d '{"type":"MESSAGE","message":{"text":"hola","sender":{"displayName":"Mirella","email":"mirella@humantech.pe"}}}'
```

Debe responder con un JSON que tenga `text`.

## Configuracion en Google Cloud

En Google Cloud Console > APIs y servicios > Google Chat API > Configuracion:

1. Estado de la app: ACTIVA.
2. Habilitar funciones interactivas: activado.
3. Funcionalidad: mensajes directos activados.
4. Configuracion de conexion: URL del extremo HTTP.
5. URL del extremo HTTP: `https://asistencia.conocete.acropolis.pe/api/chat/events`.
6. Visibilidad: primero solo `mirella@humantech.pe`.
7. Registrar errores en Logging: activado.
8. Guardar.

## Errores comunes

- Usar `localhost`: Google Chat no puede llamar una URL local.
- Usar una URL de Apps Script cuando la conexion esta configurada como HTTP, o viceversa.
- Endpoint sin HTTPS.
- Endpoint que responde HTML en lugar de JSON.
- Endpoint que tarda demasiado o devuelve error 500.
- App visible solo para una cuenta distinta a la que la esta probando.

## Siguiente etapa

Cuando el ping funcione desde Google Chat, conectar:

- Identificacion avanzada de actividad pendiente.
- Preguntas por pasos con estado conversacional.
- Recordatorios.
- Escalamiento a apoyo 1 y apoyo 2.

Supabase ya esta preparado en el codigo. Falta pegar las variables:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```
