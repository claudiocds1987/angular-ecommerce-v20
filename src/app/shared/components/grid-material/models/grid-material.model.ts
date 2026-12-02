import { TemplateRef, Type } from '@angular/core';

export type GridColumnType = 'text' | 'image' | 'badge' | 'actions' | 'template' | 'component';

export type GridBadgeSeverity = 'success' | 'info' | 'warn' | 'danger' | 'secondary' | 'contrast';

export interface GridBadgeMapping {
  label: string;
  severity: GridBadgeSeverity;
  /** Nombre opcional de ícono de Angular Material (ej. 'check_circle', 'schedule') */
  icon?: string;
  /** Clases CSS/Tailwind opcionales para personalizar el pill */
  class?: string;
}

export interface GridCellContext<T = Record<string, unknown>> {
  $implicit: T;
  row: T;
  column: GridColumn<T>;
  value: unknown;
}

export interface GridColumn<T = Record<string, unknown>> {
  field: string;
  header: string;
  type?: GridColumnType;
  sortable?: boolean;
  truncate?: boolean;
  /** Tooltip for the header */
  tooltip?: string;
  width?: string;
  /** Alineación horizontal de cabecera y celdas */
  align?: 'left' | 'center' | 'right';
  /** Fija la columna al inicio o al final en scroll horizontal */
  sticky?: boolean;
  stickyEnd?: boolean;
  /** Specific for badges */
  badgeMappings?: Record<string | number, GridBadgeMapping>;
  /** Formateador ligero de texto para celdas sin necesidad de template */
  formatter?: (row: T) => string;
  /** TemplateRef opcional para renderizado dinámico de la celda */
  cellTemplate?: TemplateRef<GridCellContext<T>>;
  /** Componente custom o externo opcional para renderizar dentro de la celda */
  component?: Type<unknown>;
  /** Inputs dinámicos pasados al componente de la celda via NgComponentOutlet */
  componentInputs?: (row: T) => Record<string, unknown>;
}

export interface GridElipsis<T = unknown> {
  label: string;
  icon?: string;
  action: (row: T) => void;
  visible?: (row: T) => boolean;
}

export interface GridExtraAction {
  label: string;
  tooltip?: string;
  icon?: string;
  iconColor?: string;
  action: () => void;
  class?: string;
}

export interface GridQueryParams {
  first: number;
  rows: number;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: unknown;
}
