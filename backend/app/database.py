import os
from pathlib import Path
from sqlmodel import Session, SQLModel, create_engine

DEFAULT_DB_URL = "sqlite:///./data/inventario.db"
DATABASE_URL = os.getenv("DATABASE_URL", DEFAULT_DB_URL)

# Asegurar que el directorio de SQLite exista
if DATABASE_URL.startswith("sqlite:///"):
    raw_path = DATABASE_URL.replace("sqlite:///", "", 1)
    if raw_path.startswith("/"):
        db_file = Path(raw_path)
    else:
        db_file = Path(raw_path)
    db_file.parent.mkdir(parents=True, exist_ok=True)

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "./data/uploads/brands"))
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
UPLOADS_ROOT = UPLOAD_DIR.parent

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, echo=False, connect_args=connect_args)


def create_db_and_tables() -> None:
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
