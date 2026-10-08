# ADR-001: Monolito modular

- **Estado:** Propuesto
- **Fecha:** 2026-10-08

## Contexto
La Dirección de Turismo necesita una plataforma con ~20 módulos funcionales que crecerá durante años. El equipo inicial es pequeño y la carga esperada en el MVP es moderada (miles de usuarios, no millones).

## Problema
Elegir un estilo arquitectónico que permita entregar rápido sin bloquear el crecimiento futuro.

## Decisión
Un **monolito modular**: un solo backend Laravel desplegable, dividido en `app/Modules/*` con fronteras explícitas:
- Cada módulo expone solo `Contracts/` (interfaces + DTOs) y eventos de dominio.
- Prohibido usar modelos de otro módulo; verificado con tests de arquitectura de Pest en CI.
- Sin dependencias circulares.

## Alternativas
| Alternativa | Por qué no |
|---|---|
| Microservicios desde el inicio | Complejidad operativa (red, despliegues, consistencia distribuida, observabilidad) desproporcionada para el equipo y la carga |
| Monolito tradicional sin módulos | Rápido al inicio, pero se acopla y vuelve imposible extraer partes después |
| Paquete `nwidart/laravel-modules` | Añade convenciones y generadores propios; preferimos módulos como namespaces PSR-4 simples con un ServiceProvider cada uno |

## Consecuencias
- ✔ Un deploy, una base de datos, transacciones locales, depuración sencilla.
- ✔ Extracción futura factible si las fronteras se respetan.
- ✖ Requiere disciplina: las fronteras solo valen si los arch tests están en CI.
- Criterio de extracción de un módulo: carga, latencia, frecuencia de cambio, independencia, necesidades de escalamiento, equipo, costo, complejidad operativa (§55 Prompt Maestro). Siempre con datos medidos.
