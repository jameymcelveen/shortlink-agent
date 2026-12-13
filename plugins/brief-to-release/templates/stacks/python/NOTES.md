# Python

## CLAUDE.md stack rules
- Type hints on every public function. Dev tools are an optional `dev` group in pyproject.toml.
- Features live in features/, step definitions in tests/steps/, unit tests in tests/.
- Python version pinned in .python-version.

## Golden example
```python
import logging
from dataclasses import dataclass
from typing import Protocol


class ItemStore(Protocol):
    async def add(self, name: str) -> "Item": ...


@dataclass(frozen=True)
class Failure:
    error: str


class ItemService:
    def __init__(self, store: ItemStore, log: logging.Logger) -> None:
        self._store = store
        self._log = log

    async def create(self, name: str) -> "Item | Failure":
        if not name.strip():
            return Failure("Name is required.")
        item = await self._store.add(name)
        self._log.info("Created item %s", item.id)
        return item
```
