import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { form, FormField } from '@angular/forms/signals';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PurchaseFiltersValue } from '@features/purchases/models/purchase-filter-values.model';
import { debounceTime, distinctUntilChanged, skip } from 'rxjs';

export interface ProductCategory {
  id: number;
  name: string;
}

interface PurchaseFiltersFormModel {
  search: string;
  categoryId: number | null;
  dateFrom: string;
  dateTo: string;
}

const INITIAL_FILTERS: PurchaseFiltersFormModel = {
  search: '',
  categoryId: 0,
  dateFrom: '',
  dateTo: '',
};

@Component({
  standalone: true,
  imports: [
    MatButtonModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    FormField,
  ],
  selector: 'app-filter-purchase',
  styleUrl: './filter-purchase.scss',
  templateUrl: './filter-purchase.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterPurchase {
  readonly categories = input<readonly ProductCategory[]>([]);
  readonly filterChange = output<PurchaseFiltersValue>();
  readonly filterReset = output<void>();
  readonly filterModel = signal<PurchaseFiltersFormModel>({ ...INITIAL_FILTERS });
  readonly filterForm = form(this.filterModel);

  private readonly destroyRef = inject(DestroyRef);
  private _isResetting = false;

  // "isReadyToReset" para habilitar el botón de limpiar filtros, se verifica si el formulario tiene cambios (dirty) y si hay algún valor en los campos de filtro.
  readonly isReadyToReset = computed(() => {
    const { search, categoryId, dateFrom, dateTo } = this.filterModel();
    const hasValues = Boolean(
      search.trim() || (categoryId !== null && categoryId !== 0) || dateFrom || dateTo,
    );

    return this.filterForm().dirty() && hasValues;
  });

  constructor() {
    toObservable(this.filterModel)
      .pipe(
        skip(1), // Skip(1) Ignora el valor inicial al montar el componente para no disparar una búsqueda vacía de arranque.
        debounceTime(400),
        distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((filter) => {
        // Evita emitir filtersChange cuando el cambio viene de resetFilters().
        // Problema: al limpiar el formulario, el signal se actualiza y este observable se dispara 400 ms después con valores vacíos.
        // Solución: si _isResetting es true, se ignora este "this.filtersChange.emit" (y se apaga la bandera) porque filtersReset ya notificó la limpieza al padre, evitando una 2ª llamada al backend.
        if (this._isResetting) {
          this._isResetting = false;
          return;
        }
        this.filterChange.emit({
          search: filter.search.trim() || null,
          categoryId: filter.categoryId,
          dateFrom: filter.dateFrom || null,
          dateTo: filter.dateTo || null,
        });
      });
  }

  resetFilters(): void {
    this._isResetting = true;
    this.filterModel.set({ ...INITIAL_FILTERS });
    this.filterReset.emit();
  }
}
