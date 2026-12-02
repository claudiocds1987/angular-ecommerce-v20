import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnInit,
  TemplateRef,
  afterRenderEffect,
  computed,
  contentChildren,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import { MatTooltipModule } from '@angular/material/tooltip';

import { Button } from '@shared/components/button/button';
import { GridCellTemplateDirective } from './grid-cell-template.directive';
import {
  GridBadgeMapping,
  GridCellContext,
  GridColumn,
  GridElipsis,
  GridExtraAction,
  GridQueryParams,
} from './models';

@Component({
  selector: 'app-grid-material',
  imports: [
    NgTemplateOutlet,
    NgComponentOutlet,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatMenuModule,
    MatButtonModule,
    MatIconModule,
    MatTooltipModule,
    Button,
  ],
  templateUrl: './grid-material.html',
  styleUrl: './grid-material.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
// Usamos <TData, TAction> porque el tipo concreto se define en el componente padre:
// - TData: el tipo de los datos que se renderizan en la grilla (ej. GridData o AdminPurchasedItemDto).
// - TAction: el tipo de los datos originales que se usan en las acciones (ej. ProductAdminGrid).
// De esta forma, GridMaterial no está atado a un modelo fijo, sino que el padre le pasa
// los tipos correctos según el contexto, manteniendo autocompletado y seguridad de tipos.
export class GridMaterial<
  TData extends object = Record<string, unknown>,
  TAction = TData,
> implements OnInit {
  // Inputs via signals
  data = input.required<TData[]>();
  columns = input.required<GridColumn<TData>[]>();

  mode = input<'client' | 'server'>('client');
  paginationType = input<'paginator' | 'infinite-scroll'>('paginator');

  loading = input<boolean>(false);
  totalRecords = input<number>(0);

  rowsPerPage = input<number>(10);
  rowsPerPageOptions = input<number[]>([10, 20, 50]);

  elipsisActions = input<GridElipsis<TAction>[]>([]);
  extraActions = input<GridExtraAction[]>([]);
  emptyMessage = input<string>('No se encontraron resultados');

  // Outputs
  queryParamsChange = output<GridQueryParams>();
  action = output<{ action: GridElipsis<TAction>; row: TAction }>();
  export = output<void>();
  rowDblClick = output<TData>();

  // Templates proyectados dinámicamente por columna mediante [appGridCell]
  private readonly cellTemplates = contentChildren(GridCellTemplateDirective);
  private readonly tableScrollContainer =
    viewChild<ElementRef<HTMLElement>>('tableScrollContainer');
  private savedScrollLeft = 0;

  // Estado reactivo interno
  readonly isServerMode = computed(() => this.mode() === 'server');
  readonly isVirtualScroll = computed(() => this.paginationType() === 'infinite-scroll');

  // Signal escribible derivado del input rowsPerPage() mediante linkedSignal:
  // - Inicializa con el valor de rowsPerPage() y se puede sobreescribir localmente
  //   (con .set()) cuando el usuario cambia el tamaño desde el paginador.
  // - A diferencia de un signal() común, vuelve a tomar el valor del input si el padre
  //   cambia [rowsPerPage] después de inicializado; a diferencia de computed(), es escribible.
  readonly pageSize = linkedSignal(() => this.rowsPerPage());

  // En modo 'server' preservamos pageIndex aunque cambie data() o totalRecords().
  // En modo 'client' reiniciamos a la página 0 cuando cambia el dataset.
  readonly pageIndex = linkedSignal<TData[], number>({
    source: this.data,
    computation: (_newData, previous) => (this.isServerMode() ? (previous?.value ?? 0) : 0),
  });

  readonly sortField = signal<string | undefined>(undefined);
  readonly sortOrder = signal<'asc' | 'desc' | undefined>(undefined);
  readonly activeMenuRow = signal<TAction | null>(null);

  readonly hasActionsColumn = computed(() => this.elipsisActions().length > 0);

  readonly displayedColumns = computed(() => {
    const cols = this.columns().map((col) => col.field);
    return this.hasActionsColumn() ? [...cols, '__actions'] : cols;
  });

  readonly effectiveTotalRecords = computed(() =>
    this.isServerMode() ? this.totalRecords() : this.data().length,
  );

  readonly activeMenuItems = computed(() => {
    const row = this.activeMenuRow();
    if (!row) {
      return [];
    }
    return this.elipsisActions().filter((item) => !item.visible || item.visible(row));
  });

  readonly templateMap = computed(() => {
    const map: Record<string, TemplateRef<GridCellContext<TData>>> = {};
    for (const directive of this.cellTemplates()) {
      map[directive.field()] = directive.template as unknown as TemplateRef<GridCellContext<TData>>;
    }
    return map;
  });

  private readonly sortedData = computed(() => {
    const rows = this.data();
    const field = this.sortField();
    const order = this.sortOrder();

    if (this.isServerMode() || !field || !order) {
      return rows;
    }

    const direction = order === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => this.compareValues(a, b, field) * direction);
  });

  private readonly skeletonRows = computed(() => {
    const count = Math.min(Math.max(this.pageSize(), 5), 10);
    return Array.from({ length: count }, (_, idx) => ({ __skeletonId: idx }) as unknown as TData);
  });

  readonly tableData = computed(() => {
    if (this.loading()) {
      return this.skeletonRows();
    }

    const rows = this.sortedData();
    if (this.isServerMode() || this.isVirtualScroll()) {
      return rows;
    }

    const start = this.pageIndex() * this.pageSize();
    return rows.slice(start, start + this.pageSize());
  });

  constructor() {
    afterRenderEffect(() => {
      // Leemos tableData() y loading() para re-aplicar scrollLeft tras cualquier re-render
      // (ej. transición de datos -> skeleton -> datos al ordenar en modo server)
      this.tableData();
      this.loading();
      const container = this.tableScrollContainer()?.nativeElement;
      if (container && container.scrollLeft !== this.savedScrollLeft) {
        container.scrollLeft = this.savedScrollLeft;
      }
    });
  }

  ngOnInit(): void {
    if (this.isServerMode()) {
      this.emitQueryParams();
    }
  }

  onTableScroll(event: Event): void {
    if (this.loading()) {
      return;
    }
    const target = event.target as HTMLElement;
    this.savedScrollLeft = target.scrollLeft;
  }

  onPageChange(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);

    if (this.isServerMode()) {
      this.emitQueryParams();
    }
  }

  onSortChange(sort: Sort): void {
    const hasDirection = sort.direction === 'asc' || sort.direction === 'desc';
    this.sortField.set(hasDirection ? sort.active : undefined);
    this.sortOrder.set(hasDirection ? (sort.direction as 'asc' | 'desc') : undefined);
    this.pageIndex.set(0);

    if (this.isServerMode()) {
      this.emitQueryParams();
    }
  }

  onMenuTriggerClick(event: MouseEvent, rowData: TData): void {
    event.stopPropagation();
    this.activeMenuRow.set(rowData as unknown as TAction);
  }

  executeMenuAction(item: GridElipsis<TAction>): void {
    const row = this.activeMenuRow();
    if (!row) {
      return;
    }
    this.action.emit({ action: item, row });
    item.action(row);
  }

  handleRowDblClick(rowData: TData): void {
    if (this.loading()) {
      return;
    }
    this.rowDblClick.emit(rowData);
  }

  getCellValue(row: TData, field: string): unknown {
    return (row as Record<string, unknown>)[field];
  }

  getCellText(row: TData, col: GridColumn<TData>): string {
    if (col.formatter) {
      return col.formatter(row);
    }
    const value = this.getCellValue(row, col.field);
    if (value === null || value === undefined) {
      return '';
    }
    return String(value);
  }

  getCellTemplate(col: GridColumn<TData>): TemplateRef<GridCellContext<TData>> | null {
    return col.cellTemplate ?? this.templateMap()[col.field] ?? null;
  }

  getCellContext(row: TData, col: GridColumn<TData>): GridCellContext<TData> {
    return {
      $implicit: row,
      row,
      column: col,
      value: this.getCellValue(row, col.field),
    };
  }

  getBadgeConfig(row: TData, col: GridColumn<TData>): GridBadgeMapping {
    const rawValue = this.getCellValue(row, col.field);
    const key = rawValue === null || rawValue === undefined ? '' : String(rawValue);
    const mapped = col.badgeMappings?.[key];
    if (mapped) {
      return mapped;
    }
    return {
      label: key,
      severity: 'info',
    };
  }

  getComponentInputs(row: TData, col: GridColumn<TData>): Record<string, unknown> {
    if (col.componentInputs) {
      return col.componentInputs(row);
    }
    return {
      row,
      column: col,
      value: this.getCellValue(row, col.field),
    };
  }

  handleImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    const fallback = 'assets/placeholder.png';
    if (img.src.endsWith(fallback)) {
      img.onerror = null;
      return;
    }
    img.src = fallback;
  }

  private emitQueryParams(): void {
    const rows = this.pageSize();
    this.queryParamsChange.emit({
      first: this.pageIndex() * rows,
      rows,
      sortField: this.sortField(),
      sortOrder: this.sortOrder(),
    });
  }

  private compareValues(a: TData, b: TData, field: string): number {
    const valA = this.getCellValue(a, field);
    const valB = this.getCellValue(b, field);

    if (valA === valB) {
      return 0;
    }
    if (valA === null || valA === undefined) {
      return -1;
    }
    if (valB === null || valB === undefined) {
      return 1;
    }
    if (typeof valA === 'number' && typeof valB === 'number') {
      return valA - valB;
    }
    if (valA instanceof Date && valB instanceof Date) {
      return valA.getTime() - valB.getTime();
    }
    return String(valA).localeCompare(String(valB), undefined, {
      numeric: true,
      sensitivity: 'base',
    });
  }
}
