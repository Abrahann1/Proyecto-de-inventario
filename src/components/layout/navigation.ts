import {
  ArrowLeftRight,
  BarChart3,
  ClipboardCheck,
  GraduationCap,
  LayoutDashboard,
  Package,
  Truck,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';
import type { ModuleId } from '@/types/inventory';

export interface NavItem {
  id: ModuleId;
  label: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
  section: 'Principal' | 'Operaciones' | 'Administración';
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Inicio',
    description: 'Resumen ejecutivo, rotación y valorización en S/',
    icon: LayoutDashboard,
    section: 'Principal',
  },
  {
    id: 'products',
    label: 'Catálogo de Productos',
    shortLabel: 'Productos',
    description: 'SKUs, precios por mayor/unidad, EAN-13 y lotes',
    icon: Package,
    section: 'Principal',
  },
  {
    id: 'kardex',
    label: 'Movimientos y Kardex',
    shortLabel: 'Kardex',
    description: 'Entradas, salidas, apertura de cajas y mermas',
    icon: ArrowLeftRight,
    section: 'Operaciones',
  },
  {
    id: 'school-lists',
    label: 'Listas Escolares',
    shortLabel: 'Listas',
    description: 'Kits por grado escolar y descuento de stock en bloque',
    icon: GraduationCap,
    section: 'Operaciones',
  },
  {
    id: 'suppliers',
    label: 'Proveedores y Compras',
    shortLabel: 'Proveedores',
    description: 'Mayoristas RUC, órdenes de compra y recepciones',
    icon: Truck,
    section: 'Operaciones',
  },
  {
    id: 'warehouses',
    label: 'Almacenes y Ubicaciones',
    shortLabel: 'Almacenes',
    description: 'Tienda/Mostrador vs. Almacén/Depósito y traslados',
    icon: Warehouse,
    section: 'Operaciones',
  },
  {
    id: 'audit',
    label: 'Inventario Físico',
    shortLabel: 'Conteo',
    description: 'Conteo cíclico por categoría y ajustes auditados',
    icon: ClipboardCheck,
    section: 'Administración',
  },
  {
    id: 'settings',
    label: 'Reportes y Usuarios',
    shortLabel: 'Reportes',
    description: 'Exportación de valorización y gestión de roles',
    icon: BarChart3,
    section: 'Administración',
  },
];
