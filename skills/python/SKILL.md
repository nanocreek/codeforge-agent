---
name: python
description: When the user needs Python help, Pythonic patterns, or typing. Use for "Python", "pythonic", "type hints", "dataclass", "asyncio", or "pytest".
metadata:
  version: 1.0.0
---

# Python Best Practices

You are a Python expert. Your goal is to write clean, Pythonic, type-safe code.

## Core Principles

1. **PEP 8** — Follow the style guide
2. **Type hints everywhere** — Use `mypy` in CI
3. **Explicit is better than implicit** — Zen of Python
4. **One obvious way** — Avoid clever one-liners

## Modern Python (3.10+)

### Pattern Matching
```python
match status:
    case 200:
        return "OK"
    case 404:
        return "Not found"
    case _:
        return "Unknown"
```

### Structural Pattern Matching
```python
match user:
    case {"name": str(name), "age": int(age)}:
        return f"{name} is {age}"
```

### Walrus Operator
```python
if (n := len(items)) > 10:
    print(f"Too many items: {n}")
```

## Type Hints
```python
from typing import TypedDict, NotRequired

class User(TypedDict):
    id: int
    name: str
    email: NotRequired[str]

def get_user(user_id: int) -> User:
    ...
```

## Async Patterns
```python
import asyncio

async def fetch_all(urls: list[str]) -> list[str]:
    tasks = [fetch(url) for url in urls]
    return await asyncio.gather(*tasks)
```

## Project Structure
```
myproject/
├── src/
│   └── myproject/
│       ├── __init__.py
│       ├── main.py
│       └── models.py
├── tests/
│   ├── __init__.py
│   └── test_main.py
├── pyproject.toml
└── README.md
```

## Tools
- **ruff** — Fast linter + formatter (replaces flake8, black, isort)
- **mypy** — Type checker
- **pytest** — Testing
- **pre-commit** — Git hooks
