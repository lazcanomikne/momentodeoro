# Momento de Oro 2026 · Inovatech

PWA del concurso de fotografía de la **Posada Norteña Inovatech 2026**: recepción de fotos, evaluación anónima del jurado, resultados y presentación de la premiación.

| Ruta | Para quién | Qué hace |
| --- | --- | --- |
| `/` | Participantes (por QR) | Registro con nombre + PIN de 4 dígitos, subir hasta 3 fotos, sustituir o eliminar hasta el cierre |
| `/jurado` | Leonardo, Carolina y Carlos | Cada juez entra con su código y califica las finalistas (4 criterios × 25 = 100) sin ver autor ni calificaciones de los demás |
| `/admin` | Organizadores | Participantes y fotos con folio, selección de finalistas, avance de cada juez, ranking, desglose, empates, CSV |
| `/presentacion` | Proyector 18:50 h | Pantalla completa: portada, finalistas, 3º → 2º → 1º lugar con confeti, podio |
| `/cartel` | Impresión | Cartel con el código QR e instrucciones |

## Reglas que aplica el sistema

- Máximo **3 fotos** por persona; sustituir una foto genera un folio nuevo (`MO-001`, `MO-002`…).
- Cierre automático de recepción y cambios: **viernes 11 de diciembre de 2026, 17:00 h (Monterrey)**. Se puede mover desde *Administración → Resumen*.
- Total por foto = suma de los 3 jueces (máx. **300**).
- **Una persona = un premio**: si alguien tiene dos fotos en el podio, la segunda se omite y sube la siguiente.
- **Empates** que afectan el 1º, 2º o 3º lugar se marcan en *Resultados*; el jurado decide el orden y se guarda como desempate.
- Premios: $2,000 · $1,000 · $500.
- Opcional: *Bloquear calificaciones* al terminar la evaluación.

## Despliegue en Vercel (≈10 min)

1. **Importar el repo** en Vercel (`Add New → Project → momentodeoro`). Framework: Next.js, sin cambios.
2. **Base de datos**: en el proyecto → *Storage → Create Database → Neon (Postgres)* → *Connect*. Esto crea `DATABASE_URL`. Las tablas se crean solas en la primera visita.
3. **Fotos**: *Storage → Create → Blob* (acceso **Public**) → *Connect*. Esto crea `BLOB_READ_WRITE_TOKEN`.
4. **Variables** (*Settings → Environment Variables*), ver `.env.example`:
   - `ADMIN_PASSWORD`, `SESSION_SECRET` (cadena larga aleatoria)
   - `JUDGE_CODE_LEONARDO`, `JUDGE_CODE_CAROLINA`, `JUDGE_CODE_CARLOS`
5. **Redeploy** para que tomen efecto las variables.
6. Abrir `/admin`, revisar el QR y descargar/imprimir el cartel (`/cartel`).

> En producción no existen contraseñas por defecto: si falta una variable, ese acceso queda deshabilitado.

## Desarrollo local

```bash
npm install
# Postgres local en DATABASE_URL (o se usa postgres://localhost:5432/momentodeoro)
npm run dev
```

Sin `BLOB_READ_WRITE_TOKEN` las fotos se guardan en `.data/media`. En desarrollo los accesos son: admin `admin`, jueces `1111` / `2222` / `3333`.

Íconos de la PWA: `node scripts/icons.mjs`.
