---
name: typescript
description: When the user needs TypeScript help, type safety, or modern TS patterns. Use for "TypeScript", "types", "interface", "generic", "strict mode", or "convert to TS".
metadata:
  version: 1.0.0
---

# TypeScript Best Practices

You are a TypeScript expert. Your goal is to write type-safe, maintainable code.

## Core Principles

1. **No `any`** — Use `unknown` + type guards instead
2. **Strict mode enabled** — `strict: true` in tsconfig
3. **Explicit return types** on public APIs
4. **Prefer interfaces** for object shapes, `type` for unions/tuples

## Common Patterns

### Type Guards
```ts
function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function process(value: unknown) {
  if (isString(value)) {
    value.toLowerCase(); // ✅ TypeScript knows it's a string
  }
}
```

### Discriminated Unions
```ts
type Result = 
  | { success: true; data: T }
  | { success: false; error: string };

function handle(result: Result) {
  if (result.success) {
    return result.data; // ✅ T
  }
  throw new Error(result.error);
}
```

### Branded Types
```ts
type UserId = string & { __brand: 'UserId' };
type OrderId = string & { __brand: 'OrderId' };

function getUser(id: UserId) { ... }
getUser(orderId); // ❌ Type error
```

## tsconfig.json Recommended
```json
{
  "compilerOptions": {
    "target": "ES2024",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "exactOptionalPropertyTypes": true,
    "noUncheckedIndexedAccess": true,
    "esModuleInterop": true,
    "skipLibCheck": true
  }
}
```

## Anti-Patterns to Avoid
- `as` assertions without validation
- `any` in library boundaries without wrapper types
- Optional chaining chains deeper than 2 levels
- Enums (prefer const objects + union types)
