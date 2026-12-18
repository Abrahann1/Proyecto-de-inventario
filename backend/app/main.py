from contextlib import asynccontextmanager
from pathlib import Path
import uuid
from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from sqlmodel import Session, select
import os

from app.database import UPLOAD_DIR, UPLOADS_ROOT, create_db_and_tables, engine, get_session
from app.models import BrandItem, Product, SchoolList, SchoolListItem
from app.schemas import (
    AuditBatchSchema,
    BootstrapOutSchema,
    BrandCreateSchema,
    BrandOutSchema,
    DispatchSchoolListSchema,
    MovementCreateSchema,
    OpenBoxRequestSchema,
    ProductBaseSchema,
    ProductOutSchema,
)
from app.seed import seed_database_if_empty
from app.services import (
    apply_audit_batch,
    apply_movement,
    apply_open_box,
    brand_to_schema,
    build_bootstrap,
    compute_total_units,
    now_iso,
    product_to_schema,
    validate_product_pricing,
)


@asynccontextmanager
async def lifespan(_: FastAPI):
    create_db_and_tables()
    with Session(engine) as session:
        seed_database_if_empty(session)
    yield


app = FastAPI(
    title="Kallpa Papelera — API Inventario",
    version="2.0.0",
    lifespan=lifespan,
)


@app.get("/api/health")
def health_check():
    return {"status": "ok"}


@app.get("/api/bootstrap", response_model=BootstrapOutSchema)
def get_bootstrap(session: Session = Depends(get_session)):
    return build_bootstrap(session)


@app.get("/api/brands", response_model=list[BrandOutSchema])
def list_brands(session: Session = Depends(get_session)):
    brands = session.exec(select(BrandItem)).all()
    return [brand_to_schema(b) for b in brands]


@app.post("/api/brands", response_model=BrandOutSchema, status_code=201)
def create_brand(payload: BrandCreateSchema, session: Session = Depends(get_session)):
    clean_name = payload.name.strip()
    existing = session.exec(select(BrandItem)).all()
    for b in existing:
        if b.name.lower() == clean_name.lower():
            raise HTTPException(status_code=400, detail="Esta marca ya existe en el catálogo.")

    brand = BrandItem(
        id=f"brd-{uuid.uuid4().hex[:8]}",
        name=clean_name,
        logo_url=payload.logoUrl.strip() if payload.logoUrl else None,
        supplier_id=payload.supplierId or None,
    )
    session.add(brand)
    session.commit()
    session.refresh(brand)
    return brand_to_schema(brand)


ALLOWED_IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}


@app.post("/api/uploads/brands")
async def upload_brand_logo(file: UploadFile = File(...)):
    original_name = file.filename or "logo.png"
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Formato no soportado. Usa PNG, JPG o WEBP.",
        )

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="El archivo está vacío.")
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="La imagen supera el máximo de 5 MB.")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = f"brand-{uuid.uuid4().hex[:12]}{ext}"
    dest_path = UPLOAD_DIR / safe_name
    dest_path.write_bytes(content)

    return {"url": f"/uploads/brands/{safe_name}"}


@app.post("/api/products", response_model=ProductOutSchema, status_code=201)
def create_product(payload: ProductBaseSchema, session: Session = Depends(get_session)):
    validate_product_pricing(payload)
    sku_upper = payload.sku.strip().upper()
    dup_sku = session.exec(select(Product).where(Product.sku == sku_upper)).first()
    if dup_sku:
        raise HTTPException(status_code=400, detail=f"Ya existe un producto con SKU {sku_upper}.")

    timestamp = now_iso()
    product = Product(
        id=f"prod-{uuid.uuid4().hex[:8]}",
        sku=sku_upper,
        ean13=payload.ean13,
        name=payload.name.strip(),
        brand=payload.brand.strip(),
        category=payload.category,
        subcategory=payload.subcategory,
        pack_type=payload.packType,
        units_per_pack=payload.unitsPerPack,
        counter_closed_packs=payload.counterClosedPacks,
        counter_loose_units=payload.counterLooseUnits,
        warehouse_closed_packs=payload.warehouseClosedPacks,
        warehouse_loose_units=payload.warehouseLooseUnits,
        open_box_remaining_units=payload.openBoxRemainingUnits,
        cost_price=payload.costPrice,
        unit_price=payload.unitPrice,
        wholesale_price=payload.wholesalePrice,
        min_stock=payload.minStock,
        is_perishable=payload.isPerishable,
        batch_code=payload.expiryBatch.batchCode if payload.isPerishable and payload.expiryBatch else None,
        expiry_date=payload.expiryBatch.expiryDate if payload.isPerishable and payload.expiryBatch else None,
        monthly_rotation=payload.monthlyRotation,
        location_code=payload.locationCode.strip().upper(),
        supplier_id=payload.supplierId,
        updated_at=timestamp,
    )
    session.add(product)
    session.commit()
    session.refresh(product)

    total_units = compute_total_units(product)
    if total_units > 0:
        from app.models import KardexMovement

        mov = KardexMovement(
            id=f"mov-{uuid.uuid4().hex[:8]}",
            product_id=product.id,
            product_name=product.name,
            sku=product.sku,
            type="ENTRADA",
            quantity=total_units,
            previous_stock=0,
            resulting_stock=total_units,
            unit_cost_pen=product.cost_price,
            total_pen=round(total_units * product.cost_price, 2),
            location=(
                "Almacén / Depósito"
                if product.warehouse_closed_packs + product.warehouse_loose_units > 0
                else "Tienda / Mostrador"
            ),
            reason="Alta inicial de producto en catálogo",
            reference_doc=f"ALT-{product.sku}",
            user="Administrador",
            timestamp=timestamp,
        )
        session.add(mov)
        session.commit()

    return product_to_schema(product)


@app.put("/api/products/{product_id}", response_model=ProductOutSchema)
def update_product(
    product_id: str,
    payload: ProductBaseSchema,
    session: Session = Depends(get_session),
):
    validate_product_pricing(payload)
    product = session.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado.")

    sku_upper = payload.sku.strip().upper()
    dup_sku = session.exec(
        select(Product).where(Product.sku == sku_upper, Product.id != product_id)
    ).first()
    if dup_sku:
        raise HTTPException(status_code=400, detail=f"El SKU {sku_upper} ya pertenece a otro producto.")

    product.sku = sku_upper
    product.ean13 = payload.ean13
    product.name = payload.name.strip()
    product.brand = payload.brand.strip()
    product.category = payload.category
    product.subcategory = payload.subcategory
    product.pack_type = payload.packType
    product.units_per_pack = payload.unitsPerPack
    product.counter_closed_packs = payload.counterClosedPacks
    product.counter_loose_units = payload.counterLooseUnits
    product.warehouse_closed_packs = payload.warehouseClosedPacks
    product.warehouse_loose_units = payload.warehouseLooseUnits
    product.open_box_remaining_units = payload.openBoxRemainingUnits
    product.cost_price = payload.costPrice
    product.unit_price = payload.unitPrice
    product.wholesale_price = payload.wholesalePrice
    product.min_stock = payload.minStock
    product.is_perishable = payload.isPerishable
    product.batch_code = (
        payload.expiryBatch.batchCode if payload.isPerishable and payload.expiryBatch else None
    )
    product.expiry_date = (
        payload.expiryBatch.expiryDate if payload.isPerishable and payload.expiryBatch else None
    )
    product.location_code = payload.locationCode.strip().upper()
    product.supplier_id = payload.supplierId
    product.updated_at = now_iso()

    session.add(product)
    session.commit()
    session.refresh(product)
    return product_to_schema(product)


@app.post("/api/kardex/movements")
def register_kardex_movement(
    payload: MovementCreateSchema,
    session: Session = Depends(get_session),
):
    apply_movement(session, payload)
    session.commit()
    return {"ok": True, "message": "Movimiento registrado en Kardex correctamente."}


@app.post("/api/kardex/open-box")
def register_open_box(
    payload: OpenBoxRequestSchema,
    session: Session = Depends(get_session),
):
    _, movement = apply_open_box(session, payload)
    session.commit()
    return {"ok": True, "message": movement.reason}


@app.post("/api/school-lists/{list_id}/dispatch")
def dispatch_school_list(
    list_id: str,
    payload: DispatchSchoolListSchema,
    session: Session = Depends(get_session),
):
    school_list = session.get(SchoolList, list_id)
    if not school_list:
        raise HTTPException(status_code=404, detail="Lista escolar no encontrada.")

    items = session.exec(
        select(SchoolListItem).where(SchoolListItem.school_list_id == list_id)
    ).all()

    for item in items:
        prod = session.get(Product, item.product_id)
        if not prod:
            raise HTTPException(status_code=404, detail="Producto de la lista no encontrado.")
        available = compute_total_units(prod)
        needed = item.quantity * payload.kitsCount
        if available < needed:
            raise HTTPException(
                status_code=400,
                detail=f'Stock insuficiente de "{prod.name}". Necesario: {needed}, disponible: {available}.',
            )

    for item in items:
        apply_movement(
            session,
            MovementCreateSchema(
                productId=item.product_id,
                type="SALIDA",
                quantity=item.quantity * payload.kitsCount,
                location="Tienda / Mostrador",
                reason=f"Despacho en bloque: {school_list.name} ({payload.kitsCount} kit)",
                referenceDoc=f"KIT-{school_list.id.upper()}",
                user="Valeria Soto (Vendedora)",
            ),
        )
    session.commit()
    return {
        "ok": True,
        "message": f'Se descontó el stock de {payload.kitsCount} kit(s) de "{school_list.name}".',
    }


@app.post("/api/audit/apply")
def apply_audit(payload: AuditBatchSchema, session: Session = Depends(get_session)):
    movements = apply_audit_batch(session, payload)
    session.commit()
    return {
        "ok": True,
        "adjustedCount": len(movements),
        "message": f"Se aplicaron {len(movements)} ajustes auditados al Kardex.",
    }


# Servir imágenes subidas en /uploads/...
UPLOADS_ROOT.mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=str(UPLOADS_ROOT)), name="uploads")

# Servir frontend compilado si existe ./static
STATIC_DIR = Path(os.getenv("STATIC_DIR", "./static"))
if STATIC_DIR.exists() and (STATIC_DIR / "index.html").exists():
    assets_dir = STATIC_DIR / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        if full_path.startswith("api/") or full_path.startswith("uploads/"):
            raise HTTPException(status_code=404, detail="Recurso no encontrado")
        candidate = STATIC_DIR / full_path
        if full_path and candidate.is_file():
            return FileResponse(candidate)
        return FileResponse(STATIC_DIR / "index.html")
