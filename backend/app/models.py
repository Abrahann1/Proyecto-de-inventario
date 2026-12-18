from typing import Optional
from sqlmodel import Field, SQLModel


class Supplier(SQLModel, table=True):
    id: str = Field(primary_key=True)
    ruc: str = Field(index=True)
    business_name: str
    trade_name: str
    contact_name: str
    phone: str
    email: str
    lead_time_days: int = 2
    city: str


class BrandItem(SQLModel, table=True):
    id: str = Field(primary_key=True)
    name: str = Field(index=True, unique=True)
    logo_url: Optional[str] = None
    supplier_id: Optional[str] = Field(default=None, foreign_key="supplier.id")


class Product(SQLModel, table=True):
    id: str = Field(primary_key=True)
    sku: str = Field(index=True, unique=True)
    ean13: str = Field(index=True)
    name: str
    brand: str = Field(index=True)
    category: str = Field(index=True)
    subcategory: Optional[str] = None
    pack_type: str
    units_per_pack: int = 1
    counter_closed_packs: int = 0
    counter_loose_units: int = 0
    warehouse_closed_packs: int = 0
    warehouse_loose_units: int = 0
    open_box_remaining_units: int = 0
    cost_price: float
    unit_price: float
    wholesale_price: float
    min_stock: int = 0
    is_perishable: bool = False
    batch_code: Optional[str] = None
    expiry_date: Optional[str] = None
    monthly_rotation: int = 0
    location_code: str
    supplier_id: str = Field(foreign_key="supplier.id")
    updated_at: str


class KardexMovement(SQLModel, table=True):
    id: str = Field(primary_key=True)
    product_id: str = Field(index=True)
    product_name: str
    sku: str
    type: str  # ENTRADA | SALIDA | APERTURA_CAJA | EXTRACCION_PARCIAL | MERMA | TRASLADO | AJUSTE
    quantity: int
    packs_opened: Optional[int] = None
    previous_stock: int
    resulting_stock: int
    unit_cost_pen: float
    unit_sale_price_pen: Optional[float] = None
    total_pen: float
    location: str
    reason: str
    reference_doc: str
    user: str
    timestamp: str


class SchoolList(SQLModel, table=True):
    id: str = Field(primary_key=True)
    name: str
    grade: str
    school_type: str
    discount_percent: float = 0


class SchoolListItem(SQLModel, table=True):
    id: Optional[int] = Field(default=None, primary_key=True)
    school_list_id: str = Field(foreign_key="schoollist.id", index=True)
    product_id: str = Field(foreign_key="product.id")
    quantity: int
