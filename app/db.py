from collections.abc import AsyncGenerator
from typing import Optional

from sqlalchemy import event
from sqlalchemy.engine import Engine
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.config import get_data_dir, get_db_path


class Base(DeclarativeBase):
    pass


_engine: Optional[AsyncEngine] = None
_session_factory: Optional[async_sessionmaker[AsyncSession]] = None


@event.listens_for(Engine, "connect")
def _set_sqlite_pragma(dbapi_connection, connection_record) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def reset_engine() -> None:
    global _engine, _session_factory
    _engine = None
    _session_factory = None


def _ensure_engine() -> async_sessionmaker[AsyncSession]:
    global _engine, _session_factory
    if _session_factory is not None and _engine is not None:
        return _session_factory
    data_dir = get_data_dir()
    data_dir.mkdir(parents=True, exist_ok=True)
    db_path = get_db_path()
    _engine = create_async_engine(
        f"sqlite+aiosqlite:///{db_path.as_posix()}",
        echo=False,
    )
    _session_factory = async_sessionmaker(
        _engine, class_=AsyncSession, expire_on_commit=False
    )
    return _session_factory


async def init_db() -> None:
    global _engine, _session_factory
    if _engine is not None:
        await _engine.dispose()
        _engine = None
        _session_factory = None

    # Import models so metadata is populated
    import app.models  # noqa: F401

    factory = _ensure_engine()
    assert _engine is not None
    async with _engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    _ = factory


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    factory = _ensure_engine()
    async with factory() as session:
        yield session


def session_factory() -> async_sessionmaker[AsyncSession]:
    return _ensure_engine()
