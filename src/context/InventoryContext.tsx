import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient } from '@/services/api';
import type {
  BrandItem,
  KardexMovement,
  OpenBoxPayload,
  Product,
  SchoolList,
  Supplier,
} from '@/types/inventory';

interface RegisterMovementInput {
  productId: string;
  type: 'ENTRADA' | 'SALIDA' | 'MERMA' | 'TRASLADO' | 'AJUSTE';
  quantity: number;
  location: 'Tienda / Mostrador' | 'Almacén / Depósito' | 'Mostrador <-> Depósito';
  reason: string;
  referenceDoc?: string;
  user?: string;
}

interface ActionOutcome {
  ok: boolean;
  message: string;
}

interface InventoryContextValue {
  products: Product[];
  brands: BrandItem[];
  kardex: KardexMovement[];
  suppliers: Supplier[];
  schoolLists: SchoolList[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createBrand: (input: {
    name: string;
    logoUrl?: string | null;
    supplierId?: string | null;
    file?: File | null;
  }) => Promise<{ ok: boolean; brand?: BrandItem; message: string }>;
  addProduct: (
    product: Omit<Product, 'id' | 'updatedAt'>
  ) => Promise<{ ok: boolean; product?: Product; message: string }>;
  updateProduct: (
    id: string,
    payload: Omit<Product, 'id' | 'updatedAt'>
  ) => Promise<{ ok: boolean; product?: Product; message: string }>;
  openBoxes: (input: OpenBoxPayload) => Promise<ActionOutcome>;
  registerMovement: (input: RegisterMovementInput) => Promise<ActionOutcome>;
  dispatchSchoolList: (listId: string, kitsCount: number) => Promise<ActionOutcome>;
  applyAuditBatch: (
    category: string,
    adjustments: Array<{ productId: string; physicalCount: number }>
  ) => Promise<{ ok: boolean; adjustedCount: number; message: string }>;
}

const InventoryContext = createContext<InventoryContextValue | undefined>(undefined);

export function InventoryProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<BrandItem[]>([]);
  const [kardex, setKardex] = useState<KardexMovement[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [schoolLists, setSchoolLists] = useState<SchoolList[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const data = await apiClient.getBootstrap();
      setProducts(data.products);
      setBrands(data.brands);
      setSuppliers(data.suppliers);
      setKardex(data.kardex);
      setSchoolLists(data.schoolLists);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'No se pudo conectar con la base de datos.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const createBrand = useCallback(
    async (input: {
      name: string;
      logoUrl?: string | null;
      supplierId?: string | null;
      file?: File | null;
    }) => {
      try {
        let finalLogoUrl = input.logoUrl?.trim() || null;
        if (input.file) {
          const uploaded = await apiClient.uploadBrandLogo(input.file);
          finalLogoUrl = uploaded.url;
        }
        const brand = await apiClient.createBrand({
          name: input.name.trim(),
          logoUrl: finalLogoUrl,
          supplierId: input.supplierId ?? null,
        });
        await refresh();
        return {
          ok: true,
          brand,
          message: `Marca "${brand.name}" registrada correctamente.`,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Error al registrar la marca.',
        };
      }
    },
    [refresh]
  );

  const addProduct = useCallback(
    async (productInput: Omit<Product, 'id' | 'updatedAt'>) => {
      try {
        const created = await apiClient.createProduct(productInput);
        await refresh();
        return {
          ok: true,
          product: created,
          message: `Producto "${created.name}" guardado en SQLite.`,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Error al crear producto.',
        };
      }
    },
    [refresh]
  );

  const updateProduct = useCallback(
    async (id: string, payload: Omit<Product, 'id' | 'updatedAt'>) => {
      try {
        const updated = await apiClient.updateProduct(id, payload);
        await refresh();
        return {
          ok: true,
          product: updated,
          message: `Producto "${updated.name}" actualizado.`,
        };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Error al actualizar producto.',
        };
      }
    },
    [refresh]
  );

  const openBoxes = useCallback(
    async (input: OpenBoxPayload) => {
      try {
        const res = await apiClient.openBox(input);
        await refresh();
        return { ok: res.ok, message: res.message };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Error en apertura de caja.',
        };
      }
    },
    [refresh]
  );

  const registerMovement = useCallback(
    async (input: RegisterMovementInput) => {
      try {
        const res = await apiClient.registerMovement(input);
        await refresh();
        return { ok: res.ok, message: res.message };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Error al registrar movimiento.',
        };
      }
    },
    [refresh]
  );

  const dispatchSchoolList = useCallback(
    async (listId: string, kitsCount: number) => {
      try {
        const res = await apiClient.dispatchSchoolList(listId, kitsCount);
        await refresh();
        return { ok: res.ok, message: res.message };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Error al despachar lista escolar.',
        };
      }
    },
    [refresh]
  );

  const applyAuditBatch = useCallback(
    async (
      category: string,
      adjustments: Array<{ productId: string; physicalCount: number }>
    ) => {
      try {
        const res = await apiClient.applyAuditBatch({ category, adjustments });
        await refresh();
        return res;
      } catch (err) {
        return {
          ok: false,
          adjustedCount: 0,
          message: err instanceof Error ? err.message : 'Error al aplicar ajustes.',
        };
      }
    },
    [refresh]
  );

  return (
    <InventoryContext.Provider
      value={{
        products,
        brands,
        kardex,
        suppliers,
        schoolLists,
        loading,
        error,
        refresh,
        createBrand,
        addProduct,
        updateProduct,
        openBoxes,
        registerMovement,
        dispatchSchoolList,
        applyAuditBatch,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}

export function useInventory() {
  const ctx = useContext(InventoryContext);
  if (!ctx) {
    throw new Error('useInventory debe usarse dentro de InventoryProvider');
  }
  return ctx;
}
