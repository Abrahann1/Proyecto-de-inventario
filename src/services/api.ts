import type {
  BrandItem,
  KardexMovement,
  OpenBoxPayload,
  Product,
  SchoolList,
  Supplier,
} from '@/types/inventory';

export interface BootstrapResponse {
  products: Product[];
  brands: BrandItem[];
  suppliers: Supplier[];
  kardex: KardexMovement[];
  schoolLists: SchoolList[];
}

export interface ApiActionResult {
  ok: boolean;
  message: string;
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers ?? {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Error HTTP ${res.status}`;
    try {
      const body = (await res.json()) as { detail?: string; message?: string };
      if (body.detail) message = body.detail;
      else if (body.message) message = body.message;
    } catch {
      // Ignore parse error
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const apiClient = {
  getBootstrap: () => requestJson<BootstrapResponse>('/api/bootstrap'),

  createBrand: (payload: { name: string; logoUrl?: string | null; supplierId?: string | null }) =>
    requestJson<BrandItem>('/api/brands', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  uploadBrandLogo: async (file: File): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/uploads/brands', {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      let message = 'No se pudo subir la imagen de la marca.';
      try {
        const body = (await res.json()) as { detail?: string };
        if (body.detail) message = body.detail;
      } catch {
        // Ignore parse error
      }
      throw new Error(message);
    }
    return (await res.json()) as { url: string };
  },

  createProduct: (payload: Omit<Product, 'id' | 'updatedAt'>) =>
    requestJson<Product>('/api/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateProduct: (id: string, payload: Omit<Product, 'id' | 'updatedAt'>) =>
    requestJson<Product>(`/api/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  registerMovement: (payload: {
    productId: string;
    type: 'ENTRADA' | 'SALIDA' | 'MERMA' | 'TRASLADO' | 'AJUSTE';
    quantity: number;
    location: string;
    reason: string;
    referenceDoc?: string;
    user?: string;
  }) =>
    requestJson<ApiActionResult>('/api/kardex/movements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  openBox: (payload: OpenBoxPayload) =>
    requestJson<ApiActionResult>('/api/kardex/open-box', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  dispatchSchoolList: (listId: string, kitsCount: number) =>
    requestJson<ApiActionResult>(`/api/school-lists/${listId}/dispatch`, {
      method: 'POST',
      body: JSON.stringify({ kitsCount }),
    }),

  applyAuditBatch: (payload: {
    category: string;
    adjustments: Array<{ productId: string; physicalCount: number }>;
  }) =>
    requestJson<{ ok: boolean; adjustedCount: number; message: string }>('/api/audit/apply', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
