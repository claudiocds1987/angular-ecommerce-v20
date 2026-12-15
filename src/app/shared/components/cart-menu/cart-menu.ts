import { CurrencyPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Button } from '../button/button';

export interface CartMenuItem {
  id: number;
  title: string;
  price: number;
  finalPrice?: number | null;
  quantity: number;
  thumbnail: string;
}

@Component({
  imports: [CurrencyPipe, MatButtonModule, MatIconModule, MatBadgeModule, MatMenuModule, Button],
  standalone: true,
  selector: 'app-cart-menu',
  styleUrl: './cart-menu.scss',
  templateUrl: './cart-menu.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CartMenu {
  items = input<CartMenuItem[]>([]);
  totalPrice = input<number>(0);

  removeItem = output<number>();
  viewCart = output<void>();

  itemCount = computed(() => this.items().length);

  onDeleteProduct(productId: number, event: MouseEvent) {
    event.stopPropagation();
    this.removeItem.emit(productId);
  }

  onViewCart() {
    this.viewCart.emit();
  }
}
