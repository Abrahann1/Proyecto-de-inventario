export type ModuleId =
  | 'dashboard'
  | 'products'
  | 'kardex'
  | 'school-lists'
  | 'suppliers'
  | 'warehouses'
  | 'audit'
  | 'settings';

export type Brand = string;

export interface BrandItem {
  id: string;
  name: string;
  logoUrl?: string | null;
  supplierId?: string | null;
}

export type Category =
  | 'Escritura'
  | 'Cuadernos y Papel'
  | 'Arte y Manualidades'
  | 'Oficina'
  | 'Mochilas y Accesorios';

export type WritingSubcategory =
  | 'Lapicero'
  | 'Lápiz'
  | 'Plumón'
  | 'Resaltador'
  | 'Otros';

export type PackType =
  | 'Caja x 12'
  | 'Caja x 24'
  | 'Caja x 50'
  | 'Blíster x 4'
  | 'Paquete x 500'
  | 'Millar'
  | 'Docena'
  | 'Caja x 6'
  | 'Unidad';

export interface ExpiryBatch {
  batchCode: string;
  expiryDate: string; // YYYY-MM-DD
}

export interface Product {
  id: string;
  sku: string;
  ean13: string;
  name: string;
  brand: Brand;
  category: Category;
  subcategory?: string | null;
  packType: PackType;
  unitsPerPack: number;
  // Desglose físico en unidades, cajas cerradas y caja parcialmente abierta
  counterClosedPacks: number;
  counterLooseUnits: number;
  warehouseClosedPacks: number;
  warehouseLooseUnits: number;
  openBoxRemainingUnits: number;
  // Precios en Soles (PEN)
  costPrice: number; // Costo por unidad base
  unitPrice: number; // Precio venta unitario
  wholesalePrice: number; // Precio por mayor (unidad equivalente)
  minStock: number; // Stock mínimo en unidades base
  isPerishable: boolean;
  expiryBatch?: ExpiryBatch | null;
  monthlyRotation: number; // Unidades rotadas últimos 30 días
  locationCode: string;
  supplierId: string;
  updatedAt: string;
}

export type KardexMovementType =
  | 'ENTRADA'
  | 'SALIDA'
  | 'APERTURA_CAJA'
  | 'EXTRACCION_PARCIAL'
  | 'MERMA'
  | 'TRASLADO'
  | 'AJUSTE';

export interface KardexMovement {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  type: KardexMovementType;
  quantity: number;
  packsOpened?: number | null;
  previousStock: number;
  resultingStock: number;
  unitCostPEN: number;
  unitSalePricePEN?: number | null;
  totalPEN: number;
  location: string;
  reason: string;
  referenceDoc: string;
  user: string;
  timestamp: string;
}

export interface Supplier {
  id: string;
  ruc: string;
  businessName: string;
  tradeName: string;
  contactName: string;
  phone: string;
  email: string;
  brands: Brand[];
  leadTimeDays: number;
  city: string;
}

export interface SchoolListItem {
  productId: string;
  quantity: number;
}

export interface SchoolList {
  id: string;
  name: string;
  grade: string;
  schoolType: 'Inicial' | 'Primaria' | 'Secundaria';
  items: SchoolListItem[];
  discountPercent: number;
}

export interface OpenBoxPayload {
  productId: string;
  mode: 'full_box' | 'tens_dozens' | 'partial_extract';
  sourceArea: 'warehouse' | 'counter';
  packsToOpen?: number;
  packageUnit?: 'decena' | 'docena';
  packageCount?: number;
  unitsToExtract?: number;
  reason?: string;
}

export function getProductStockBreakdown(p: Product) {
  const counterTotal = p.counterClosedPacks * p.unitsPerPack + p.counterLooseUnits;
  const warehouseTotal =
    p.warehouseClosedPacks * p.unitsPerPack +
    p.warehouseLooseUnits +
    (p.openBoxRemainingUnits ?? 0);
  const totalUnits = counterTotal + warehouseTotal;
  const totalClosedPacks = p.counterClosedPacks + p.warehouseClosedPacks;
  const totalLooseUnits = p.counterLooseUnits + p.warehouseLooseUnits;
  const valuationPEN = totalUnits * p.costPrice;
  const projectedRevenuePEN = totalUnits * p.unitPrice;
  const projectedProfitPEN = totalUnits * (p.unitPrice - p.costPrice);

  return {
    counterTotal,
    warehouseTotal,
    totalUnits,
    totalClosedPacks,
    totalLooseUnits,
    openBoxRemainingUnits: p.openBoxRemainingUnits ?? 0,
    valuationPEN,
    projectedRevenuePEN,
    projectedProfitPEN,
  };
}
