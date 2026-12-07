import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ViewEncapsulation,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { debounceTime, distinctUntilChanged, map, of, switchMap } from 'rxjs';

@Component({
  selector: 'app-input-search',
  imports: [MatFormFieldModule, MatInputModule, MatIconModule],
  templateUrl: './input-search.html',
  styleUrl: './input-search.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Usando ViewEncapsulation.None para copiar el componente y pegarlo en otro proyecto
  // sin depender de los estilos globales.
  encapsulation: ViewEncapsulation.None,
})
export class InputSearch {
  private readonly destroyRef = inject(DestroyRef);

  /** Placeholder configurable desde el componente padre */
  readonly placeholder = input<string>('Buscar productos...');

  /** Emite el término de búsqueda normalizado y debounced */
  readonly searchChanged = output<string>();

  /** Estado reactivo interno con el texto actual */
  readonly searchTerm = signal<string>('');

  constructor() {
    // Convertimos el signal a Observable para encadenar operadores reactivos sin
    // recurrir a Subjects manuales ni fugas de memoria.
    toObservable(this.searchTerm)
      .pipe(
        map((term: string) => term.trim()),
        debounceTime(300),
        distinctUntilChanged(),
        // switchMap cancela búsquedas en vuelo ante un nuevo término.
        // Reemplazar `of(term)` por la llamada al servicio/API cuando esté disponible.
        switchMap((term: string) => of(term)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((debouncedTerm: string) => {
        this.searchChanged.emit(debouncedTerm);
      });
  }

  /** Actualiza el signal con lo que escribe el usuario */
  onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.searchTerm.set(target?.value ?? '');
  }

  /** Limpia el campo de búsqueda */
  clearSearch(): void {
    this.searchTerm.set('');
  }
}
