from collections.abc import Iterator
from dataclasses import dataclass
from typing import Generic, TypeVar

Item = TypeVar("Item")


class Model:
    """Something the API answered with."""

    _secrets: tuple[str, ...] = ()
    """What would else be in logs and reports of errors, which have what an object prints as."""

    def __repr__(self) -> str:
        fields = [
            f"{name}={'...' if name in self._secrets else repr(value)}"
            for name, value in vars(self).items()
            if not name.startswith("_")
        ]
        return f"{type(self).__name__}({', '.join(fields)})"


@dataclass(frozen=True)
class Page(Generic[Item]):
    """What a list answers with. You can go through it as it is."""

    data: list[Item]

    def __iter__(self) -> Iterator[Item]:
        return iter(self.data)

    def __len__(self) -> int:
        return len(self.data)
