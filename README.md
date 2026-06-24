# MakeABlog

Tu imprenta digital autónoma.

## ¿Qué es?

MakeABlog es un instalador que construye blogs autónomos y luego desaparece. No es una plataforma, no es un servicio, no es un CMS.

1. Toma el contenido del usuario
2. Construye un blog estático y autónomo
3. Lo despliega en la infraestructura del usuario
4. Se retira, dejando al usuario con TODAS las llaves

## Stack

- **Editor PWA:** HTML5 + Vanilla JS
- **API Worker:** Cloudflare Workers (JS)
- **Renderer Worker:** Cloudflare Workers (SSR)
- **Scheduler Worker:** Cloudflare Workers (Cron)
- **Base de datos:** Cloudflare D1 (SQLite)
- **Storage:** GitHub Releases
- **CDN:** Cloudflare Pages
- **Instalador:** Electron

## Instalación

1. Descargá el instalador para tu SO
2. Ejecutá y seguí los pasos (3 carriles disponibles)
3. ¡Listo! Tu blog está en tu propia infraestructura

## Desarrollo

```bash
npm install
npm run dev
```

## Estructura

```
makeablog/
├── src/
│   ├── editor/          # Editor PWA
│   ├── workers/         # Cloudflare Workers
│   │   ├── api/         # CRUD + publicación
│   │   ├── renderer/    # SSR
│   │   ├── scheduler/   # Cron
│   │   ├── backup/      # D1 backup
│   │   └── lib/         # Utilidades
│   └── public/          # Cloudflare Pages
├── installer/           # App Electron
├── schema.sql           # D1 schema
└── wrangler.toml        # Cloudflare config
```

## Filosofía

- **Soberanía total:** Tu contenido, tu infraestructura
- **Cero retención:** No guardamos tus credenciales
- **Simplicidad extrema:** Una imagen + Markdown
- **Portabilidad total:** Markdown estándar, exportable
- **Privacidad por diseño:** Sin analytics, sin tracking

## Licencia

MIT
