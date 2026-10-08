# Constitución del proyecto (SDD)

Principios no negociables que toda especificación, plan e implementación deben respetar.
Nivel SDD adoptado: **spec-anchored** (la especificación se conserva y evoluciona con el código).

## Principios

1. **La especificación manda.** Ningún cambio funcional se implementa sin estar en `spec.md` (o en una spec nueva). Si el código y la spec divergen, se corrige uno de los dos en el mismo PR.
2. **Autorización en el backend.** Toda regla de acceso se aplica en PostgreSQL (RLS + triggers) y se repite en el servidor de Next.js. La interfaz solo oculta opciones.
3. **Secretos fuera del código.** Nunca se versionan `.env.local`, contraseñas, tokens ni la `service_role key`. La app solo usa la clave publicable de Supabase.
4. **Datos reales, no inventados.** Horarios, precios o establecimientos sin fuente se dejan vacíos. Los datos ficticios se etiquetan “(demo)”.
5. **Auditoría obligatoria.** Toda creación, modificación, cambio de estado o eliminación en entidades de negocio queda registrada en `audit_logs` (solo inserción).
6. **Simplicidad primero.** Monolito modular en Next.js; no se agregan servicios (Railway, Redis, colas) sin una necesidad medida y documentada en un ADR.
7. **Contenido público cacheable, contenido privado nunca.** Páginas públicas con ISR; panel y respuestas con sesión con `Cache-Control: private, no-store`.
8. **Accesible y mobile-first.** Formularios con etiquetas, foco visible, contraste suficiente, diseño responsive.
9. **Toda funcionalidad lleva pruebas.** Reglas de dominio con pruebas unitarias; reglas de autorización verificadas contra la BD.
10. **Git como registro.** Ramas `feature/*`, Pull Requests, Conventional Commits; `main` = producción (Vercel Production), PRs = Preview Deployments.

## Flujo SDD por funcionalidad

```text
spec.md (qué y por qué, criterios de aceptación)
   ↓ aprobación
plan.md (cómo: arquitectura, datos, seguridad)
   ↓
tasks.md (tareas pequeñas y verificables)
   ↓
implementación (rama feature/*) → pruebas → PR (preview) → merge a main (producción)
   ↓
actualizar spec/plan si algo cambió (spec-anchored)
```
