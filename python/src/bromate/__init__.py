from . import _generated
from ._connection import FileContent, Omit, omit
from ._errors import ApiError, BromateConnectionError, BromateError, BromateTimeoutError
from ._generated import *  # noqa: F403 -- it has an __all__
from ._model import Page

__all__ = [
    "ApiError",
    "BromateConnectionError",
    "BromateError",
    "BromateTimeoutError",
    "FileContent",
    "Omit",
    "Page",
    "omit",
]
__all__ += _generated.__all__

# In a traceback they are called what one imports them as.
for _name in __all__:
    if isinstance(globals()[_name], type):
        globals()[_name].__module__ = "bromate"
