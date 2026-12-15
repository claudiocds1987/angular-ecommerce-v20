import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { CartService } from '@features/checkout/services/cart-service';
import { Router } from '@angular/router';
import { IaChatService } from '@features/ai-assistant/services/ia-chat-service';
import { AuthStore } from '@features/auth/state/auth.store';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatBadgeModule } from '@angular/material/badge';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { CommonModule } from '@angular/common';
import { Button } from '../button/button';
import { UserMenu } from '../user-menu/user-menu';
import { CartMenu } from '../cart-menu/cart-menu';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatBadgeModule,
    MatMenuModule,
    MatListModule,
    Button,
    UserMenu,
    CartMenu,
  ],
  templateUrl: './header.html',
  styleUrl: './header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Header {
  readonly cartService = inject(CartService);
  readonly authStore = inject(AuthStore);

  private readonly _router = inject(Router);
  private readonly _chatIAService = inject(IaChatService);

  redirectToHomePage() {
    this._router.navigate(['/']);
  }

  login() {
    this._router.navigate(['/login']);
  }

  logout() {
    this.authStore.logout();
  }

  openAIAssistant() {
    this._chatIAService.showIAchat.set(true);
  }

  redirectToAdminPanel() {
    this._router.navigate(['/admin']);
  }

  redirectToMyPurchases() {
    this._router.navigate(['/my-purchases']);
  }

  deleteProduct(productId: number) {
    this.cartService.removeFromCart(productId);
  }

  redirectToCart() {
    if (this.cartService.cart().length === 0) {
      alert('El carrito está vacío.');
      return;
    }
    this._router.navigate(['/cart']);
  }
}
