import { z } from 'zod';
import { CATEGORIES, PACK_TYPES } from '@/constants/catalog';
import type { Category, PackType } from '@/types/inventory';

const categoryTuple = CATEGORIES as [Category, ...Category[]];
const packTuple = PACK_TYPES.map((p) => p.label) as [PackType, ...PackType[]];

export const productFormSchema = z
  .object({
    sku: z
      .string()
      .trim()
      .min(3, 'El SKU debe tener al menos 3 caracteres')
      .max(24, 'Máximo 24 caracteres'),
    ean13: z
      .string()
      .trim()
      .regex(/^\d{13}$/, 'El código EAN-13 debe contener exactamente 13 dígitos'),
    name: z
      .string()
      .trim()
      .min(4, 'Ingresa el nombre completo del producto')
      .max(120, 'Máximo 120 caracteres'),
    brand: z.string().trim().min(2, 'Selecciona o registra una marca'),
    category: z.enum(categoryTuple),
    subcategory: z.string().optional().nullable(),
    packType: z.enum(packTuple),
    unitsPerPack: z.coerce
      .number()
      .int('Debe ser un entero')
      .min(1, 'Mínimo 1 unidad por presentación')
      .max(5000, 'Máximo 5000 unidades'),
    counterClosedPacks: z.coerce.number().int().min(0, 'No puede ser negativo'),
    counterLooseUnits: z.coerce.number().int().min(0, 'No puede ser negativo'),
    warehouseClosedPacks: z.coerce.number().int().min(0, 'No puede ser negativo'),
    warehouseLooseUnits: z.coerce.number().int().min(0, 'No puede ser negativo'),
    openBoxRemainingUnits: z.coerce.number().int().min(0, 'No puede ser negativo'),
    costPrice: z.coerce
      .number()
      .positive('El costo debe ser mayor a S/ 0.00')
      .max(50000, 'Monto fuera de rango'),
    unitPrice: z.coerce
      .number()
      .positive('El precio unitario debe ser mayor a S/ 0.00')
      .max(50000, 'Monto fuera de rango'),
    wholesalePrice: z.coerce
      .number()
      .positive('El precio por mayor debe ser mayor a S/ 0.00')
      .max(50000, 'Monto fuera de rango'),
    minStock: z.coerce.number().int().min(0, 'No puede ser negativo'),
    locationCode: z.string().trim().min(2, 'Especifica ubicación (ej. VIT-A1)'),
    supplierId: z.string().min(1, 'Selecciona un proveedor'),
    isPerishable: z.boolean(),
    batchCode: z.string().optional(),
    expiryDate: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.unitPrice < data.costPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['unitPrice'],
        message: 'El precio unitario no puede ser menor al costo',
      });
    }
    if (data.wholesalePrice > data.unitPrice) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['wholesalePrice'],
        message: 'El precio por mayor no debe superar al precio unitario',
      });
    }
    if (data.isPerishable) {
      if (!data.batchCode || data.batchCode.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['batchCode'],
          message: 'Ingresa el código de lote para producto perecible',
        });
      }
      if (!data.expiryDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['expiryDate'],
          message: 'Ingresa la fecha de vencimiento del lote',
        });
      }
    }
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;
