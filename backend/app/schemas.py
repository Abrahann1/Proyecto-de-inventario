from typing import Literal, Optional
from pydantic import BaseModel, Field


class ExpiryBatchSchema(BaseModel):
    batchCode: str
    expiryDate: str


class BrandCreateSchema(BaseModel):
    name: str = Field(min_length=2, max_length=60)
    logoUrl: Optional[str] = None
    supplierId: Optional[str] = None


class BrandOutSchema(BaseModel):
    id: str
    name: str
    logoUrl: Optional[str] = None
    supplierId: Optional[str] = None


class SupplierOutSchema(BaseModel):
    id: str
    ruc: str
    businessName: str
    tradeName: str
    contactName: str
    phone: str
    email: str
    brands: list[str]
    leadTimeDays: int
    city: str


class ProductBaseSchema(BaseModel):
    sku: str = Field(min_length=3, max_length=32)
    ean13: str = Field(pattern=r"^\d{13}$")
    name: str = Field(min_length=3, max_length=140)
    brand: str = Field(min_length=2, max_length=60)
    category: str = Field(min_length=2, max_length=60)
    subcategory: Optional[str] = None
    packType: str
    unitsPerPack: int = Field(ge=1, le=5000)
    counterClosedPacks: int = Field(ge=0)
    counterLooseUnits: int = Field(ge=0)
    warehouseClosedPacks: int = Field(ge=0)
    warehouseLooseUnits: int = Field(ge=0)
    openBoxRemainingUnits: int = Field(default=0, ge=0)
    costPrice: float = Field(gt=0)
    unitPrice: float = Field(gt=0)
    wholesalePrice: float = Field(gt=0)
    minStock: int = Field(ge=0)
    isPerishable: bool = False
    expiryBatch: Optional[ExpiryBatchSchema] = None
    monthlyRotation: int = Field(default=0, ge=0)
    locationCode: str = Field(min_length=2, max_length=32)
    supplierId: str


class ProductOutSchema(ProductBaseSchema):
    id: str
    updatedAt: str


class KardexOutSchema(BaseModel):
    id: str
    productId: str
    productName: str
    sku: str
    type: str
    quantity: int
    packsOpened: Optional[int] = None
    previousStock: int
    resultingStock: int
    unitCostPEN: float
    unitSalePricePEN: Optional[float] = None
    totalPEN: float
    location: str
    reason: str
    referenceDoc: str
    user: str
    timestamp: str


class MovementCreateSchema(BaseModel):
    productId: str
    type: Literal["ENTRADA", "SALIDA", "MERMA", "TRASLADO", "AJUSTE"]
    quantity: int = Field(ge=0)
    location: str
    reason: str = Field(min_length=3)
    referenceDoc: Optional[str] = None
    user: str = "Administrador"


class OpenBoxRequestSchema(BaseModel):
    productId: str
    mode: Literal["full_box", "tens_dozens", "partial_extract"]
    sourceArea: Literal["warehouse", "counter"] = "warehouse"
    packsToOpen: Optional[int] = Field(default=None, ge=1)
    packageUnit: Optional[Literal["decena", "docena"]] = None
    packageCount: Optional[int] = Field(default=None, ge=1)
    unitsToExtract: Optional[int] = Field(default=None, ge=1)
    reason: Optional[str] = None


class SchoolListItemSchema(BaseModel):
    productId: str
    quantity: int


class SchoolListOutSchema(BaseModel):
    id: str
    name: str
    grade: str
    schoolType: str
    discountPercent: float
    items: list[SchoolListItemSchema]


class DispatchSchoolListSchema(BaseModel):
    kitsCount: int = Field(default=1, ge=1, le=200)


class AuditAdjustmentItemSchema(BaseModel):
    productId: str
    physicalCount: int = Field(ge=0)


class AuditBatchSchema(BaseModel):
    category: str
    adjustments: list[AuditAdjustmentItemSchema]


class BootstrapOutSchema(BaseModel):
    products: list[ProductOutSchema]
    brands: list[BrandOutSchema]
    suppliers: list[SupplierOutSchema]
    kardex: list[KardexOutSchema]
    schoolLists: list[SchoolListOutSchema]
