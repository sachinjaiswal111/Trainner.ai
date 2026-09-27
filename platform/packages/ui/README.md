# @trainerr/ui

shadcn primitives + vendor wrappers. Add a primitive from inside this folder:

    pnpm dlx shadcn@latest add <component>

Then rewrite its imports (`@/lib/utils` → `../lib/cn`, `@/components/ui/x` → `./x`,
lucide icons → `../icons`) and add an `export *` line to `src/index.ts`.

Rules: semantic tokens only (`bg-primary`, `text-muted-foreground`...), and every
consuming app's `globals.css` must `@source` this package's `src`.
