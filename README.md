# Museo Arocena Joven — Torreón, Coahuila

Landing page interactiva del **Museo Arocena** en Torreón, diseñada para atraer a más jóvenes mediante eventos nocturnos, actividades interactivas con realidad aumentada (AR), co-creación comunitaria y conexión con redes sociales.

## Características

- **Descubre (Landing principal):** Hero dinámico, 4 pilares de experiencia joven, Pase Joven Universitario, agenda destacada, ubicación en el Centro Histórico de Torreón, cortesía en Café Arocena y enlaces a redes sociales (`#ArocenaJoven`).
- **Eventos y Noches Arocena:** Filtros interactivos por categoría, Jueves de Comunidad Joven (2x1), Silent Disco, Talleres Creativos, Cine Bajo las Estrellas y formulario de postulación *Crea tu Propio Parche*.
- **Pistas AR y Gamificación:** Hub de experiencia (XP), simulador de escáner AR in situ, retos interactivos y recompensas canjeables.
- **Backend con Supabase + Vercel Functions:**
  - `POST /api/registros` → guarda registros de asistencia a eventos en `public.eventos_registros`.
  - `POST /api/propuestas` → guarda postulaciones de proyectos juveniles en `public.propuestas_comunidad`.
  - `GET/POST /api/pistas` → consulta y guarda puntajes de retos AR en `public.pistas_gamificacion`.

## Variables de entorno

Crea un archivo `.env` local (o configúralas en **Vercel → Settings → Environment Variables**) siguiendo [`.env.example`](.env.example):

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

> Nunca subas archivos `.env`, contraseñas ni claves privadas al repositorio.

## Estructura del proyecto

```text
├── api/
│   ├── registros.js        # Serverless Function: registros a eventos (Supabase)
│   ├── propuestas.js       # Serverless Function: propuestas comunitarias (Supabase)
│   └── pistas.js           # Serverless Function: puntajes de gamificación AR (Supabase)
├── partials/
│   ├── eventos.html        # Vista original Eventos y Noches Arocena
│   └── pistas.html         # Vista original Pistas AR y Gamificación
├── screens/                # Pantallas originales exportadas de Google Stitch
├── index.html              # Landing principal + navegación responsiva + modal de registro
├── app.js                  # Lógica de navegación, filtros, AR y llamadas a /api/*
├── vercel.json             # Configuración de Vercel
├── package.json            # Configuración ESM para Vercel Functions
└── .env.example            # Plantilla de variables de entorno
```
