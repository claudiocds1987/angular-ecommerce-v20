import { Directive, TemplateRef, inject, input } from '@angular/core';
import { GridCellContext } from './models/grid-material.model';

/**
 * Directiva auxiliar para proyectar templates personalizados por columna dentro de `<app-grid-material>`.
 *
 * Uso:
 * ```html
 * <app-grid-material [data]="items()" [columns]="cols()">
 *   <ng-template appGridCell="status" let-row let-value="value">
 *     ...
 *   </ng-template>
 * </app-grid-material>
 * ```
 */
@Directive({
  selector: 'ng-template[appGridCell]',
  standalone: true,
})
export class GridCellTemplateDirective<T = Record<string, unknown>> {
  /** Nombre del campo (`col.field`) al que aplica este template */
  readonly field = input.required<string>({ alias: 'appGridCell' });
  readonly template = inject<TemplateRef<GridCellContext<T>>>(TemplateRef);
}
