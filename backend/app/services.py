from datetime import datetime, timezone
import random
import uuid
from fastapi import HTTPException
from sqlmodel import Session, select
from app.models import (
    BrandItem,
    KardexMovement,
    Product,
    SchoolList,
    SchoolListItem,
    Supplier,
)
from app.schemas import (
    AuditBatchSchema,
    BootstrapOutSchema,
    BrandOutSchema,
    ExpiryBatchSchema,
    KardexOutSchema,
    MovementCreateSchema,
    OpenBoxRequestSchema,
    ProductBaseSchema,
    ProductOutSchema,
    SchoolListItemSchema,
    SchoolListOutSchema,
    SupplierOutSchema,
)


def now_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def compute_total_units(p: Product) -> int:
    return (
        p.counter_closed_packs * p.units_per_pack
        + p.counter_loose_units
        + p.warehouse_closed_packs * p.units_per_pack
        + p.warehouse_loose_units
        + p.open_box_remaining_units
    )


def product_to_schema(p: Product) -> ProductOutSchema:
    expiry = None
    if p.is_perishable and p.batch_code and p.expiry_date:
        expiry = ExpiryBatchSchema(batchCode=p.batch_code, expiryDate=p.expiry_date)
    return ProductOutSchema(
        id=p.id,
        sku=p.sku,
        ean13=p.ean13,
        name=p.name,
        brand=p.brand,
        category=p.category,
        subcategory=p.subcategory,
        packType=p.pack_type,
        unitsPerPack=p.units_per_pack,
        counterClosedPacks=p.counter_closed_packs,
        counterLooseUnits=p.counter_loose_units,
        warehouseClosedPacks=p.warehouse_closed_packs,
        warehouseLooseUnits=p.warehouse_loose_units,
        openBoxRemainingUnits=p.open_box_remaining_units,
        costPrice=p.cost_price,
        unitPrice=p.unit_price,
        wholesalePrice=p.wholesale_price,
        minStock=p.min_stock,
        isPerishable=p.is_perishable,
        expiryBatch=expiry,
        monthlyRotation=p.monthly_rotation,
        locationCode=p.location_code,
        supplierId=p.supplier_id,
        updatedAt=p.updated_at,
    )


def kardex_to_schema(m: KardexMovement) -> KardexOutSchema:
    return KardexOutSchema(
        id=m.id,
        productId=m.product_id,
        productName=m.product_name,
        sku=m.sku,
        type=m.type,
        quantity=m.quantity,
        packsOpened=m.packs_opened,
        previousStock=m.previous_stock,
        resultingStock=m.resulting_stock,
        unitCostPEN=m.unit_cost_pen,
        unitSalePricePEN=m.unit_sale_price_pen,
        totalPEN=m.total_pen,
        location=m.location,
        reason=m.reason,
        referenceDoc=m.reference_doc,
        user=m.user,
        timestamp=m.timestamp,
    )


def brand_to_schema(b: BrandItem) -> BrandOutSchema:
    return BrandOutSchema(
        id=b.id,
        name=b.name,
        logoUrl=b.logo_url,
        supplierId=b.supplier_id,
    )


def build_bootstrap(session: Session) -> BootstrapOutSchema:
    products = session.exec(select(Product)).all()
    brands = session.exec(select(BrandItem)).all()
    suppliers = session.exec(select(Supplier)).all()
    movements = session.exec(select(KardexMovement)).all()
    school_lists = session.exec(select(SchoolList)).all()
    school_items = session.exec(select(SchoolListItem)).all()

    brands_by_supplier: dict[str, list[str]] = {}
    for b in brands:
        if b.supplier_id:
            brands_by_supplier.setdefault(b.supplier_id, []).append(b.name)

    items_by_list: dict[str, list[SchoolListItemSchema]] = {}
    for item in school_items:
        items_by_list.setdefault(item.school_list_id, []).append(
            SchoolListItemSchema(productId=item.product_id, quantity=item.quantity)
        )

    movements_sorted = sorted(movements, key=lambda m: m.timestamp, reverse=True)
    products_sorted = sorted(products, key=lambda p: p.updated_at, reverse=True)

    return BootstrapOutSchema(
        products=[product_to_schema(p) for p in products_sorted],
        brands=[brand_to_schema(b) for b in brands],
        suppliers=[
            SupplierOutSchema(
                id=s.id,
                ruc=s.ruc,
                businessName=s.business_name,
                tradeName=s.trade_name,
                contactName=s.contact_name,
                phone=s.phone,
                email=s.email,
                brands=brands_by_supplier.get(s.id, []),
                leadTimeDays=s.lead_time_days,
                city=s.city,
            )
            for s in suppliers
        ],
        kardex=[kardex_to_schema(m) for m in movements_sorted],
        schoolLists=[
            SchoolListOutSchema(
                id=sl.id,
                name=sl.name,
                grade=sl.grade,
                schoolType=sl.school_type,
                discountPercent=sl.discount_percent,
                items=items_by_list.get(sl.id, []),
            )
            for sl in school_lists
        ],
    )


def validate_product_pricing(data: ProductBaseSchema) -> None:
    if data.unitPrice < data.costPrice:
        raise HTTPException(
            status_code=400,
            detail="El precio unitario no puede ser menor al costo.",
        )
    if data.wholesalePrice > data.unitPrice:
        raise HTTPException(
            status_code=400,
            detail="El precio por mayor no puede superar al precio unitario.",
        )


def apply_movement(session: Session, req: MovementCreateSchema) -> tuple[Product, KardexMovement]:
    product = session.get(Product, req.productId)
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado.")

    if req.type != "AJUSTE" and req.quantity <= 0:
        raise HTTPException(status_code=400, detail="La cantidad debe ser mayor a cero.")

    total_before = compute_total_units(product)
    resulting = total_before

    if req.type in ("SALIDA", "MERMA"):
        if req.quantity > total_before:
            raise HTTPException(
                status_code=400,
                detail=f"Stock insuficiente. Disponible: {total_before} unidades.",
            )
        remaining = req.quantity
        c_loose = product.counter_loose_units
        c_packs = product.counter_closed_packs
        w_loose = product.warehouse_loose_units
        w_packs = product.warehouse_closed_packs
        open_rem = product.open_box_remaining_units

        take = min(c_loose, remaining)
        c_loose -= take
        remaining -= take

        while remaining > 0 and c_packs > 0:
            c_packs -= 1
            c_loose += product.units_per_pack
            take = min(c_loose, remaining)
            c_loose -= take
            remaining -= take

        if remaining > 0 and open_rem > 0:
            take = min(open_rem, remaining)
            open_rem -= take
            remaining -= take

        if remaining > 0:
            take = min(w_loose, remaining)
            w_loose -= take
            remaining -= take

        while remaining > 0 and w_packs > 0:
            w_packs -= 1
            w_loose += product.units_per_pack
            take = min(w_loose, remaining)
            w_loose -= take
            remaining -= take

        product.counter_loose_units = c_loose
        product.counter_closed_packs = c_packs
        product.warehouse_loose_units = w_loose
        product.warehouse_closed_packs = w_packs
        product.open_box_remaining_units = open_rem
        if req.type == "SALIDA":
            product.monthly_rotation += req.quantity
        resulting = total_before - req.quantity

    elif req.type == "ENTRADA":
        if req.location == "Tienda / Mostrador":
            product.counter_loose_units += req.quantity
        else:
            if product.units_per_pack > 1:
                product.warehouse_closed_packs += req.quantity // product.units_per_pack
                product.warehouse_loose_units += req.quantity % product.units_per_pack
            else:
                product.warehouse_loose_units += req.quantity
        resulting = total_before + req.quantity

    elif req.type == "TRASLADO":
        warehouse_total = (
            product.warehouse_closed_packs * product.units_per_pack
            + product.warehouse_loose_units
        )
        if req.quantity > warehouse_total:
            raise HTTPException(
                status_code=400,
                detail=f"Stock insuficiente en Almacén/Depósito ({warehouse_total} und).",
            )
        remaining = req.quantity
        if product.units_per_pack > 1:
            packs_to_move = min(
                product.warehouse_closed_packs, remaining // product.units_per_pack
            )
            product.warehouse_closed_packs -= packs_to_move
            product.counter_closed_packs += packs_to_move
            remaining -= packs_to_move * product.units_per_pack

        if remaining > 0:
            take_wh_loose = min(product.warehouse_loose_units, remaining)
            product.warehouse_loose_units -= take_wh_loose
            product.counter_loose_units += take_wh_loose
            remaining -= take_wh_loose

        while remaining > 0 and product.warehouse_closed_packs > 0:
            product.warehouse_closed_packs -= 1
            product.warehouse_loose_units += product.units_per_pack
            take = min(product.warehouse_loose_units, remaining)
            product.warehouse_loose_units -= take
            product.counter_loose_units += take
            remaining -= take

        resulting = total_before

    elif req.type == "AJUSTE":
        diff = req.quantity - total_before
        if diff >= 0:
            product.counter_loose_units += diff
        else:
            need_remove = -diff
            take_c = min(product.counter_loose_units, need_remove)
            product.counter_loose_units -= take_c
            need_remove -= take_c
            while need_remove > 0 and product.counter_closed_packs > 0:
                product.counter_closed_packs -= 1
                product.counter_loose_units += product.units_per_pack
                take = min(product.counter_loose_units, need_remove)
                product.counter_loose_units -= take
                need_remove -= take
            if need_remove > 0 and product.open_box_remaining_units > 0:
                take_open = min(product.open_box_remaining_units, need_remove)
                product.open_box_remaining_units -= take_open
                need_remove -= take_open
            if need_remove > 0:
                take_w = min(product.warehouse_loose_units, need_remove)
                product.warehouse_loose_units -= take_w
                need_remove -= take_w
            while need_remove > 0 and product.warehouse_closed_packs > 0:
                product.warehouse_closed_packs -= 1
                product.warehouse_loose_units += product.units_per_pack
                take = min(product.warehouse_loose_units, need_remove)
                product.warehouse_loose_units -= take
                need_remove -= take
        resulting = compute_total_units(product)

    timestamp = now_iso()
    product.updated_at = timestamp
    ref_doc = req.referenceDoc or f"{req.type[:3]}-{datetime.now().year}-{random.randint(100, 999)}"
    sale_price = product.unit_price if req.type == "SALIDA" else None

    movement = KardexMovement(
        id=f"mov-{uuid.uuid4().hex[:8]}",
        product_id=product.id,
        product_name=product.name,
        sku=product.sku,
        type=req.type,
        quantity=req.quantity,
        previous_stock=total_before,
        resulting_stock=resulting,
        unit_cost_pen=product.cost_price,
        unit_sale_price_pen=sale_price,
        total_pen=round(req.quantity * product.cost_price, 2),
        location=req.location,
        reason=req.reason,
        reference_doc=ref_doc,
        user=req.user,
        timestamp=timestamp,
    )
    session.add(product)
    session.add(movement)
    return product, movement


def apply_open_box(session: Session, req: OpenBoxRequestSchema) -> tuple[Product, KardexMovement]:
    product = session.get(Product, req.productId)
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado.")
    if product.units_per_pack <= 1:
        raise HTTPException(
            status_code=400,
            detail="Este producto se gestiona directamente por unidad.",
        )

    total_before = compute_total_units(product)
    source_packs = (
        product.warehouse_closed_packs
        if req.sourceArea == "warehouse"
        else product.counter_closed_packs
    )

    if req.mode == "full_box":
        packs = req.packsToOpen or 1
        if packs > source_packs:
            raise HTTPException(
                status_code=400,
                detail=f"Solo hay {source_packs} cajas cerradas disponibles en esta área.",
            )
        units_moved = packs * product.units_per_pack
        if req.sourceArea == "warehouse":
            product.warehouse_closed_packs -= packs
        else:
            product.counter_closed_packs -= packs
        product.counter_loose_units += units_moved
        packs_opened = packs
        mov_type = "APERTURA_CAJA"
        default_reason = (
            f"Apertura completa de {packs} {product.pack_type} -> +{units_moved} und sueltas en mostrador"
        )

    elif req.mode in ("tens_dozens", "partial_extract"):
        if req.mode == "tens_dozens":
            unit_size = 10 if req.packageUnit == "decena" else 12
            pkg_count = req.packageCount or 1
            units_needed = unit_size * pkg_count
            label_unit = "decena(s)" if req.packageUnit == "decena" else "docena(s)"
        else:
            units_needed = req.unitsToExtract or 1
            pkg_count = 0
            label_unit = ""

        available_in_boxes = source_packs * product.units_per_pack + product.open_box_remaining_units
        if units_needed > available_in_boxes:
            raise HTTPException(
                status_code=400,
                detail=f"Unidades insuficientes en cajas ({available_in_boxes} und disponibles).",
            )

        packs_opened = 0
        remaining_to_pull = units_needed

        # Consumir primero de la caja abierta actual
        if product.open_box_remaining_units > 0:
            take = min(product.open_box_remaining_units, remaining_to_pull)
            product.open_box_remaining_units -= take
            remaining_to_pull -= take

        # Abrir cajas cerradas si hacen falta más unidades
        while remaining_to_pull > 0:
            if req.sourceArea == "warehouse":
                product.warehouse_closed_packs -= 1
            else:
                product.counter_closed_packs -= 1
            packs_opened += 1
            product.open_box_remaining_units += product.units_per_pack
            take = min(product.open_box_remaining_units, remaining_to_pull)
            product.open_box_remaining_units -= take
            remaining_to_pull -= take

        product.counter_loose_units += units_needed
        units_moved = units_needed

        if req.mode == "tens_dozens":
            mov_type = "APERTURA_CAJA"
            open_info = (
                f" (quedan {product.open_box_remaining_units} de {product.units_per_pack} und en caja abierta)"
                if product.open_box_remaining_units > 0
                else ""
            )
            default_reason = f"Apertura por {pkg_count} {label_unit} ({units_moved} und) a mostrador{open_info}"
        else:
            mov_type = "EXTRACCION_PARCIAL"
            default_reason = (
                f"Extracción parcial de {units_moved} und desde {product.pack_type} "
                f"(quedan {product.open_box_remaining_units} de {product.units_per_pack} und en caja abierta)"
            )
    else:
        raise HTTPException(status_code=400, detail="Modo de apertura inválido.")

    timestamp = now_iso()
    product.updated_at = timestamp
    location_label = (
        "Mostrador <-> Depósito" if req.sourceArea == "warehouse" else "Tienda / Mostrador"
    )
    prefix = "EXT" if mov_type == "EXTRACCION_PARCIAL" else "INT"

    movement = KardexMovement(
        id=f"mov-{uuid.uuid4().hex[:8]}",
        product_id=product.id,
        product_name=product.name,
        sku=product.sku,
        type=mov_type,
        quantity=units_moved,
        packs_opened=packs_opened,
        previous_stock=total_before,
        resulting_stock=total_before,
        unit_cost_pen=product.cost_price,
        total_pen=round(units_moved * product.cost_price, 2),
        location=location_label,
        reason=req.reason.strip() if req.reason and req.reason.strip() else default_reason,
        reference_doc=f"{prefix}-{datetime.now().year}-{random.randint(1000, 9999)}",
        user="Administrador",
        timestamp=timestamp,
    )
    session.add(product)
    session.add(movement)
    return product, movement


def apply_audit_batch(session: Session, req: AuditBatchSchema) -> list[KardexMovement]:
    created_movements: list[KardexMovement] = []
    for adj in req.adjustments:
        product = session.get(Product, adj.productId)
        if not product:
            continue
        current = compute_total_units(product)
        if adj.physicalCount != current:
            _, mov = apply_movement(
                session,
                MovementCreateSchema(
                    productId=product.id,
                    type="AJUSTE",
                    quantity=adj.physicalCount,
                    location="Tienda / Mostrador",
                    reason=f"Ajuste por conteo cíclico ({req.category}): sistema {current} -> físico {adj.physicalCount}",
                    referenceDoc=f"AUD-{datetime.now().year}",
                ),
            )
            created_movements.append(mov)
    return created_movements
