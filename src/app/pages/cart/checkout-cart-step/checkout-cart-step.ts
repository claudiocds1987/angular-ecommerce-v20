import { DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
  ViewEncapsulation,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CartItem } from '@features/products/models/product.model';
import { CartItemComponent } from '@pages/cart-item/cart-item';

@Component({
  selector: 'app-checkout-cart-step',
  standalone: true,
  imports: [DecimalPipe, MatIconModule, CartItemComponent],
  templateUrl: './checkout-cart-step.html',
  styleUrl: './checkout-cart-step.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
})
export class CheckoutCartStep {
  // Artículos actuales del carrito provistos por el componente padre (Cart)
  readonly items = input.required<CartItem[]>();

  // Subtotal acumulado del carrito para mostrar en el resumen parcial
  readonly totalPrice = input.required<number>();

  // Notifica al padre que el usuario solicitó avanzar al Paso 2 (Envío)
  readonly nextStep = output<void>();

  onNextStep(): void {
    // Evita avanzar si no hay artículos cargados
    if (this.items().length === 0) return;
    this.nextStep.emit();
  }
}
