import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

export interface HeaderUser {
  firstName?: string | null;
  role?: string | null;
}

@Component({
  imports: [],
  standalone: true,
  selector: 'app-user-menu',
  styleUrl: './user-menu.scss',
  templateUrl: './user-menu.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserMenu {
  user = input<HeaderUser | null | undefined>(null);

  loginClick = output<void>();
  logoutClick = output<void>();
  navigateAdmin = output<void>();
  navigatePurchases = output<void>();

  isMenuOpen = signal(false);
  private _elementRef = inject(ElementRef<HTMLElement>);

  toggleMenu() {
    this.isMenuOpen.update((prev) => !prev);
  }

  onNavigateAdmin() {
    this.isMenuOpen.set(false);
    this.navigateAdmin.emit();
  }

  onNavigatePurchases() {
    this.isMenuOpen.set(false);
    this.navigatePurchases.emit();
  }

  onLogout() {
    this.isMenuOpen.set(false);
    this.logoutClick.emit();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.isMenuOpen()) return;
    const target = event.target as Node | null;
    if (target && !this._elementRef.nativeElement.contains(target)) {
      this.isMenuOpen.set(false);
    }
  }
}
