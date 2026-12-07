import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  OnInit,
} from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { distinctUntilChanged, skip } from 'rxjs';
import { Title, Meta } from '@angular/platform-browser';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Product } from '@features/products/models/product.model';
import { ProductCard } from './product-card/product-card';
import { ProductService } from '@features/products/services/product-service';
import { ProductCardSkeleton } from './product-card-skeleton/product-card-skeleton';
import { IaChat } from '@features/ai-assistant/components/ia-chat/ia-chat';
import { IaChatService } from '@features/ai-assistant/services/ia-chat-service';
import { CustomerProductFilter } from '@features/products/models/costumer-product-filter.model';
import { ProductFilter } from './product-filter/product-filter';
import { CarouselComponent } from '@shared/components/carousel/carousel.component';
import { ProductStore } from '@features/products/state/product.store';
import { Button } from '@shared/components/button/button';
import { ProductDetail } from '@pages/product-detail/product-detail';
import { CartService } from '@features/checkout/services/cart-service';
import { ToastService } from '@shared/services/toast-service';
import { InputSearch } from '@shared/components/input-search/input-search';

const DEFAULT_MAX_PRICE = 7000000;

function createEmptyFilters(): CustomerProductFilter {
  return {
    search: '',
    minPrice: null,
    maxPrice: null,
    categoryIds: [],
    brandIds: [],
    sortBy: 'rating',
    order: 'asc',
  } as CustomerProductFilter;
}

@Component({
  selector: 'app-products-list',
  standalone: true,
  imports: [
    MatIconModule,
    ProductCard,
    ProductCardSkeleton,
    IaChat,
    ProductFilter,
    CarouselComponent,
    Button,
    InputSearch,
  ],
  templateUrl: './products-list.html',
  styleUrl: './products-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductsList implements OnInit {
  isLoading = computed(() => this.productStore.loading());
  totalProducts = computed(() => this.productStore.totalItems());
  pageSize = 30; // Cantidad de productos por página

  currentPage = signal(1); // Empezamos en la página 1
  showFilter = signal(true);
  readonly searchTerm = signal<string>(''); // Almacena el texto de búsqueda ingresado en input-search. Se fusiona con los filtros actuales y se envía a handleFilter() para actualizar la lista de productos.
  // Al cargar por primera vez no hay filtros aplicados
  currentFilters = signal<CustomerProductFilter>(createEmptyFilters());
  carouselProducts = signal<Product[]>([]);

  // Cuenta cuántos criterios de filtro están activos (precio, categorías, marcas, rating).
  // En la carga inicial vale 0.
  // Escribir en input-search (`search`) NO suma al contador del ícono de filtro.
  readonly activeFiltersCount = computed<number>(() => {
    const filters = this.currentFilters();
    let count = 0;

    const hasMinPrice =
      filters.minPrice !== null && filters.minPrice !== undefined && filters.minPrice > 0;
    const hasMaxPrice =
      filters.maxPrice !== null &&
      filters.maxPrice !== undefined &&
      filters.maxPrice < DEFAULT_MAX_PRICE;

    if (hasMinPrice || hasMaxPrice) {
      count++;
    }
    if ((filters.categoryIds?.length ?? 0) > 0) {
      count++;
    }
    if ((filters.brandIds?.length ?? 0) > 0) {
      count++;
    }
    if (filters.minRating !== null && filters.minRating !== undefined) {
      count++;
    }

    return count;
  });

  readonly productStore = inject(ProductStore);
  iaChatService = inject(IaChatService);
  private _productsService = inject(ProductService);
  private _titleService = inject(Title);
  private _metaService = inject(Meta);
  private _matDialog = inject(MatDialog);
  private _cartService = inject(CartService);
  private _toastService = inject(ToastService);

  private _queryState = computed(() => ({
    filters: this.currentFilters(),
    page: this.currentPage(),
  }));

  constructor() {
    // Dispara la búsqueda inicial sin filtros aplicados (página 1)
    this.productStore.searchProducts({
      filters: this.currentFilters(),
      page: 1,
      size: this.pageSize,
    });

    this._loadProducts();
    //this._loadCarouselProducts();
  }

  ngOnInit(): void {
    this._titleService.setTitle('Catálogo de Productos | E-Commerce');
    this._metaService.updateTag({
      name: 'description',
      content:
        'Explora nuestra amplia variedad de productos de la mejor calidad. Encuentra lo que buscas al mejor precio.',
    });
    this._metaService.updateTag({
      property: 'og:title',
      content: 'Catálogo de Productos | E-Commerce',
    });
    this._metaService.updateTag({
      property: 'og:description',
      content:
        'Explora nuestra amplia variedad de productos de la mejor calidad. Encuentra lo que buscas al mejor precio.',
    });
  }

  // Recibe el texto emitido por input-search, lo fusiona con los filtros actuales
  // y lo envía a handleFilter().
  onSearchChanged(searchText: string): void {
    this.searchTerm.set(searchText);

    const updatedFilters: CustomerProductFilter = {
      ...this.currentFilters(),
      search: this.searchTerm(),
    };

    this.handleFilter(updatedFilters);
  }

  handleFilter(filters: CustomerProductFilter) {
    const appliedFilters: CustomerProductFilter = {
      ...filters,
      search: this.searchTerm(),
    };

    this.currentFilters.set(appliedFilters);
    this.currentPage.set(1);

    this.productStore.searchProducts({
      filters: appliedFilters,
      page: 1,
      size: this.pageSize,
    });
  }

  openDetailModal(productId: number): void {
    this._matDialog.open(ProductDetail, {
      data: productId,
      width: '1000px',
      maxWidth: '95vw',
      maxHeight: '90vh',
      autoFocus: false,
      backdropClass: 'custom-modal-backdrop', // Esta clase esta definida en styles.scss para que elefecto desenfoque funcione en todo el body
    });
  }

  addToCart(product: Product) {
    const isProductRepeated = this._cartService.checkItemsRepeated(product.id);
    if (isProductRepeated) {
      this._toastService.show(`El producto ya esta en el carrito`, 'warning');
      return;
    }
    this._cartService.addToCart(product);
    this._toastService.show(`El producto se agregó al carrito`, 'success');
  }

  private _loadProducts() {
    toObservable(this._queryState)
      .pipe(
        // skip(1) evita repetir la carga inicial que ya se disparó en el constructor
        skip(1),
        // distinctUntilChanged evita que no haga nada si el valor nuevo es igual al anterior
        distinctUntilChanged((prev, curr) => JSON.stringify(prev) === JSON.stringify(curr)),
      )
      .subscribe(({ page, filters }) => {
        if (page > 1) {
          this.productStore.searchProducts({
            filters,
            page,
            size: this.pageSize,
          });
        }
      });
  }

  loadMore() {
    this.currentPage.update((page) => page + 1);
  }
}
