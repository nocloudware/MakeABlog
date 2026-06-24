# MakeABlog — Plan de Implementación

## Fases y Tareas

### FASE 1 — Fundación
- [ ] 1.1 Crear estructura de directorios del proyecto
- [ ] 1.2 Escribir schema.sql completo
- [ ] 1.3 Escribir wrangler.toml
- [ ] 1.4 Implementar lib/crypto.js (AES-256-GCM)
- [ ] 1.5 Implementar lib/utils.js (slugify, rate limit helper)
- [ ] 1.6 Implementar lib/github.js (GitHub API helpers)
- [ ] 1.7 Implementar lib/releases.js (crear/actualizar Releases)
- [ ] 1.8 Implementar workers/api/posts.js (CRUD completo)
- [ ] 1.9 Implementar workers/api/media.js (upload imágenes)
- [ ] 1.10 Implementar workers/api/index.js (router principal)
- [ ] 1.11 Tests unitarios Fase 1
- [ ] 1.12 Verificación: worker responde localmente con wrangler dev

### FASE 2 — SSR y Renderizado
- [ ] 2.1 Implementar lib/markdown.js (parser Markdown → HTML)
- [ ] 2.2 Implementar workers/renderer/index.js (SSR Worker)
- [ ] 2.3 OG tags completos (og:image, twitter:card, canonical)
- [ ] 2.4 Ruta /.well-known/site.standard.publication
- [ ] 2.5 Portada del blog (lista de artículos)
- [ ] 2.6 Página de artículo individual con versiones
- [ ] 2.7 Cache-Control correcto por tipo de ruta
- [ ] 2.8 Tests: verificar HTML generado y meta tags
- [ ] 2.9 Verificación: artículo renderiza correctamente

### FASE 3 — Editor PWA
- [ ] 3.1 Implementar src/editor/index.html (estructura base)
- [ ] 3.2 Implementar assets/js/image.js (Canvas → WebP)
- [ ] 3.3 Implementar assets/js/markdown.js (preview tiempo real)
- [ ] 3.4 Implementar assets/js/publisher.js (comunicación API)
- [ ] 3.5 Implementar assets/js/editor.js (lógica principal)
- [ ] 3.6 Implementar assets/css/editor.css (diseño minimalista)
- [ ] 3.7 Implementar sw.js (Service Worker offline)
- [ ] 3.8 Implementar manifest.json (PWA)
- [ ] 3.9 Importación de Word con mammoth.js
- [ ] 3.10 Auto-guardado cada 30 segundos
- [ ] 3.11 Tests: flujo completo crear → preview → publicar

### FASE 4 — Redes Sociales + AT Protocol
- [ ] 4.1 Implementar lib/bluesky.js (App Password + publicar)
- [ ] 4.2 Implementar lib/twitter.js (OAuth 1.0a + HMAC-SHA1)
- [ ] 4.3 Implementar lib/atproto.js (Standard.site lexicons)
- [ ] 4.4 Implementar lib/social-delete.js
- [ ] 4.5 Implementar workers/api/social-auth.js
- [ ] 4.6 Implementar workers/api/publish.js
- [ ] 4.7 Rate limit handler (RateLimitError + retry)
- [ ] 4.8 Tests: mock de APIs sociales, verificar payloads OAuth
- [ ] 4.9 Verificación: publicación end-to-end en staging

### FASE 5 — Programación y Republicación
- [ ] 5.1 Implementar workers/scheduler/index.js (Cron Worker)
- [ ] 5.2 Implementar workers/api/schedule.js (CRUD schedules)
- [ ] 5.3 Implementar workers/api/hashtags.js
- [ ] 5.4 calculateNextOccurrence() con todos los units
- [ ] 5.5 processHashtags() con templates por día
- [ ] 5.6 Workers de backup (D1 → GitHub)
- [ ] 5.7 Tests: simular cron con fechas específicas
- [ ] 5.8 Verificación: schedule once y recurring funcionan

### FASE 6 — Instalador Electron
- [ ] 6.1 Configurar proyecto Electron (package.json, main.js)
- [ ] 6.2 Implementar preload.js (bridge seguro)
- [ ] 6.3 UI: pantalla de selección de carril
- [ ] 6.4 Carril A: pantalla de datos + deploy automático
- [ ] 6.5 Carril B1: flujo guiado paso a paso
- [ ] 6.6 Carril B2: pantalla única con tokens
- [ ] 6.7 installer-core.js: validación de tokens GitHub/Cloudflare
- [ ] 6.8 installer-core.js: crear repo GitHub via API
- [ ] 6.9 installer-core.js: crear D1 database via Cloudflare API
- [ ] 6.10 installer-core.js: deploy Worker via Wrangler API
- [ ] 6.11 installer-core.js: inyectar secrets via Cloudflare API
- [ ] 6.12 installer-core.js: crear publication record AT Protocol
- [ ] 6.13 Pantalla final: URLs + recomendación cambio contraseñas
- [ ] 6.14 Build y empaquetado (Windows, macOS, Linux)
- [ ] 6.15 Tests: flujo completo Carril B2 con tokens reales

### FASE 7 — Testing y Documentación
- [ ] 7.1 Tests e2e: flujo completo publicar → leer artículo
- [ ] 7.2 Tests e2e: publicar en Bluesky y Twitter (sandbox)
- [ ] 7.3 Tests e2e: programar → verificar que cron lo publica
- [ ] 7.4 Tests e2e: instalador Carril B2 completo
- [ ] 7.5 README.md de usuario (cómo instalar, cómo usar)
- [ ] 7.6 Documentación de contribución (CONTRIBUTING.md)
- [ ] 7.7 Revisión de seguridad: verificar que no hay secrets en logs
- [ ] 7.8 Revisión final contra documento de diseño v2.2
