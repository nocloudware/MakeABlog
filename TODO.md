# MakeABlog — Estado de Avance

## Última actualización
2026-06-23

## Última tarea completada
1.11 Tests unitarios — 9/9 PASS
1.12 Verificación: estructura completa

## Próxima tarea
2.1 Verificar wrangler dev localmente (requiere D1 database_id configurado)

## En progreso
Fase 1 ✅ completada
Fase 2 ✅ implementada (renderer/index.js)
Fase 3 ✅ implementada (editor PWA completa)
Fase 4 ✅ implementada (bluesky, twitter, atproto libs + publish/social-auth workers)
Fase 5 ✅ implementada (scheduler worker + backup)
Fase 6 ✅ implementada (installer Electron - 4 pantallas)
Fase 7 ✅ tests unitarios creados

## Decisiones tomadas
- Editor usa mammoth.js CDN para importar Word
- Markdown parser propio sin dependencias externas
- Canvas API para conversión WebP en cliente
- Module type ESM en package.json

## Tests pasando
- crypto.test.js: encrypt/decrypt, slugify, markdown
- utils.test.js: slugify, truncate, reading-time
- twitter-oauth.test.js: oauth signature, rate-limit
- markdown.test.js: headings, bold-italic, links, code, hr, xss-safety

## Pendiente para deploy real
- Crear D1 database: npm run db:create
- Actualizar database_id en wrangler.toml
- Inicializar schema: npm run db:init
- Configurar secrets: ADMIN_PASSWORD, JWT_SECRET, ENCRYPTION_KEY, GITHUB_TOKEN, GITHUB_USER, REPO_NAME
- Deploy workers: npm run deploy
- Configurar Cloudflare Pages para src/public
- Configurar dominio en wrangler.toml (BASE_URL)
