import { DecimalPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { ShippingFormValue } from '../cart';
import { CartItem } from '@features/products/models/product.model';

@Component({
  selector: 'app-checkout-summary-step',
  standalone: true,
  imports: [DecimalPipe, MatIconModule],
  templateUrl: './checkout-summary-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutSummaryStep {
  // Artículos actuales del carrito para listar el resumen
  readonly items = input.required<CartItem[]>();

  // Snapshot de los datos de entrega (evita acoplar el resumen al FormGroup)
  readonly shippingData = input.required<ShippingFormValue>();

  // Subtotal acumulado de productos
  readonly subtotal = input.required<number>();

  // Habilita o deshabilita el botón de compra según formulario y carrito
  readonly canBuy = input.required<boolean>();

  // Estado de envío en curso para evitar re-envíos visuales durante la petición
  readonly isSubmitting = input<boolean>(false);

  // Navegación y confirmación delegadas al componente padre (Cart)
  readonly editShipping = output<void>();
  readonly prevStep = output<void>();
  readonly confirmPurchase = output<void>();

  // Precalcula el subtotal por ítem para no repetir lógica de precio en el template
  readonly itemsWithSubtotal = computed(() =>
    this.items().map((item) => ({
      ...item,
      lineTotal: (item.finalPrice ?? item.price) * item.quantity,
    })),
  );

  onEditShipping(): void {
    this.editShipping.emit();
  }

  onPrevStep(): void {
    this.prevStep.emit();
  }

  onConfirmPurchase(): void {
    // Blindaje adicional antes de emitir hacia el checkoutTrigger$ del padre
    if (!this.canBuy() || this.isSubmitting()) return;
    this.confirmPurchase.emit();
  }
}
