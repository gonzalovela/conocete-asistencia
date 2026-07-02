# Google Chat Bot

## Objetivo

El bot escribe por DM al secretario principal 30 minutos despues de la hora de fin de cada actividad.

## Conversacion

1. Cuantos asistentes tuviste en "{titulo_evento}"?
2. Cuantos se inscribieron al curso "Conócete a ti mismo"?
3. Cual fue el instructor de la actividad?

Si responde "cancelado" o "cancelada", la actividad queda cancelada.

## Recordatorios

- Mismo dia: cada 30 minutos hasta las 00:00.
- Dia siguiente: cada 30 minutos desde 07:00 hasta 12:00.
- Luego escala a apoyo 1 y apoyo 2, cada hora.
- El apoyo primero presiona al secretario; si persiste la demora, puede completar el reporte.

## Pendiente tecnico

Validar con la app existente "Conocete bot" si Google Chat permite DM con cuentas Gmail personales externas al Workspace despues de instalacion/interaccion. Si no, mantener fallback por correo en etapa 1.
