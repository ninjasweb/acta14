---
name: check
description: Quality gate del monorepo Vigía E-14 — genera el cliente Prisma y corre build, typecheck y test. Úsalo antes de commitear o para verificar cambios.
---

Ejecuta el quality gate completo del monorepo. Prisma necesita `DATABASE_URL`
definido aunque no haya BD real (solo para `generate`), así que exporta uno dummy
si no está configurado.

```bash
export DATABASE_URL="${DATABASE_URL:-postgresql://user:pass@localhost:5432/vigia?schema=public}"
pnpm db:generate
pnpm typecheck
pnpm build
pnpm test
```

Reporta el resultado de cada paso. Si algo falla:

- **typecheck/build:** muestra el error de TS y el paquete afectado.
- **test:** muestra qué paquete y qué caso falló (vitest).
- **prisma generate:** suele ser falta de `DATABASE_URL` o schema inválido.

No "arregles" tests cambiando lo que verifican sin entender la causa. Respeta los
principios P1–P6 de `CLAUDE.md` al proponer cualquier corrección.
