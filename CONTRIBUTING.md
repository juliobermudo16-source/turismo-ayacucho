# Contribuir

## Flujo SDD

1. Toda funcionalidad nueva empieza con una spec en `specs/NNN-nombre/` (`spec.md` → `plan.md` → `tasks.md`), respetando la [constitución](specs/constitution.md).
2. Se implementa en una rama `feature/*`, siguiendo las tareas.
3. Se abre un PR que referencia la spec y la tarea. Vercel genera un Preview.
4. Con CI en verde y revisión aprobada, se fusiona a `main`, lo que despliega producción.
5. Si la implementación cambió algo, se actualiza la spec en el mismo PR (*spec-anchored*).

## Ramas

| Rama | Uso |
|---|---|
| `main` | Producción (Vercel Production) |
| `develop` | Integración de funcionalidades |
| `feature/<nombre>` | Nueva funcionalidad (`feature/inspecciones`) |
| `bugfix/<nombre>` | Corrección no urgente |
| `hotfix/<nombre>` | Corrección urgente desde `main` |
| `release/<x.y.z>` | Estabilización antes de producción |

## Commits — Conventional Commits

```text
feat: agregar módulo de atractivos turísticos
fix: corregir validación de prestadores
docs: actualizar documentación de despliegue
test: agregar pruebas de autenticación
security: mejorar validación de permisos
perf: optimizar consulta de atractivos cercanos
refactor: extraer capa de datos públicos
chore: actualizar dependencias
```

## Antes de abrir un PR

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

Si el PR toca la BD: migración nueva en `supabase/migrations/`, RLS en las tablas nuevas y `supabase/tests/autorizacion.sql` actualizado y en verde.

## Nunca

- Subir `.env.local`, contraseñas, tokens ni la service role key.
- Desactivar RLS o agregar políticas `using (true)` de escritura.
- Inventar datos (horarios, precios, establecimientos).
