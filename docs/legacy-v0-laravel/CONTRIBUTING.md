# Guía de contribución — Estrategia Git/GitHub

> Entregable 11.

## Ramas

| Rama | Propósito | Se crea desde | Se fusiona a |
|---|---|---|---|
| `main` | Producción. Cada merge lleva tag `vX.Y.Z` | — | — |
| `develop` | Integración; se despliega automáticamente a staging | `main` | `release/*` |
| `feature/<nombre>` | Nueva funcionalidad (`feature/inventario-atractivos`) | `develop` | `develop` |
| `bugfix/<nombre>` | Corrección no urgente | `develop` | `develop` |
| `release/<x.y.z>` | Estabilización previa a producción (solo fixes) | `develop` | `main` **y** `develop` |
| `hotfix/<nombre>` | Corrección urgente en producción | `main` | `main` **y** `develop` |

```mermaid
gitGraph
    commit id: "init"
    branch develop
    commit
    branch feature/inventario-atractivos
    commit id: "feat: modelo"
    commit id: "feat: API"
    checkout develop
    merge feature/inventario-atractivos
    branch release/1.0.0
    commit id: "fix: validación"
    checkout main
    merge release/1.0.0 tag: "v1.0.0"
    checkout develop
    merge release/1.0.0
```

Protección: `main` y `develop` no aceptan push directo; requieren PR, CI verde y 1 aprobación. Merge con **squash** en `feature/*` → `develop` (historia limpia) y **merge commit** en `release/*` y `hotfix/*` → `main`.

## Commits — Conventional Commits

```text
<tipo>(<módulo opcional>): <descripción en imperativo, minúsculas>
```

Tipos: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `chore`, `ci`, `build`, `security`.
Ejemplos:

```text
feat(attractions): agregar flujo de publicación
fix(providers): corregir validación de RUC con dígito verificador
security(auth): exigir 2FA para rol DIRECTOR
```

Commits pequeños y atómicos; un commit no mezcla refactor con funcionalidad. Cambio incompatible: `feat!:` + pie `BREAKING CHANGE:`.

## Versionado

SemVer. `CHANGELOG.md` en formato *Keep a Changelog*, actualizado en cada PR bajo `[Unreleased]`.

## Pull Requests

Usar la plantilla (`.github/pull_request_template.md`): objetivo, problema, cambios, archivos principales, migraciones, pruebas, impacto, riesgos, evidencias, consideraciones de despliegue. Un PR = una funcionalidad; objetivo < 400 líneas de diff.

## Antes de abrir un PR

```bash
make lint && make test
```

## Reglas para desarrollo asistido por IA

Antes de modificar código: revisar estructura, módulo, modelos, migraciones, rutas, permisos, tests y dependencias; identificar impacto y proponer la solución. No sobrescribir ni eliminar funcionalidad sin justificarlo; no duplicar tablas ni funcionalidades.
