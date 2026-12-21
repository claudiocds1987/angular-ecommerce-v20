// src/app/features/checkout/components/cart/cart.ts
import {
  Component,
  inject,
  OnInit,
  ChangeDetectionStrategy,
  ViewEncapsulation,
  DestroyRef,
  computed,
} from '@angular/core';

import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatStepperModule } from '@angular/material/stepper';

import { CartService } from '@features/checkout/services/cart-service';

import { Observable, of, Subject } from 'rxjs';
import { exhaustMap, catchError } from 'rxjs/operators';

import { OrderService } from '@features/checkout/services/order-service';
import { CartDto } from '@features/checkout/models/cart-dto.model';

import { AuthStore } from '@features/auth/state/auth.store';

import { Breadcrumb, BreadcrumbItem } from '@shared/components/breadcrumb/breadcrumb';
import { signal } from '@angular/core';
import { CanComponentDeactivate } from '@core/guards/unsaved-changes.guard';
import { ConfirmDialogService } from '@shared/components/confirm-dialog/confirm-dialog.service';

import { MatIconModule } from '@angular/material/icon';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CheckoutCartStep } from './checkout-cart-step/checkout-cart-step';
import { CheckoutShippingStep } from './checkout-shipping-step/checkout-shipping-step';
import { CheckoutSummaryStep } from './checkout-summary-step/checkout-summary-step';

export interface ShippingFormValue {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: string;
  shippingCity: string;
  shippingZipCode: string;
}

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [
    MatStepperModule,
    MatIconModule,
    Breadcrumb,
    CheckoutCartStep,
    CheckoutShippingStep,
    CheckoutSummaryStep,
  ],
  templateUrl: './cart.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './cart.scss',
  encapsulation: ViewEncapsulation.None,
})
export class Cart implements OnInit, CanComponentDeactivate {
  readonly breadcrumbItems = signal<BreadcrumbItem[]>([
    { label: 'Productos', url: '/' },
    { label: 'Carrito' },
  ]);

  // Inyecciones
  readonly cartService = inject(CartService);
  readonly items = this.cartService.cart;
  readonly totalPrice = this.cartService.totalPrice;
  private readonly _fb = inject(FormBuilder);
  private readonly _orderService = inject(OrderService);
  private readonly _authStore = inject(AuthStore);
  private readonly _confirmDialogService = inject(ConfirmDialogService);
  private readonly _destroyRef = inject(DestroyRef);

  // Formulario Reactivo del Paso 2 (Atado estrictamente a camelCase del backend)
  shippingForm!: FormGroup;

  // Snapshot reactivo para el Paso 3 (evita leer getRawValue() sin disparar OnPush)
  private readonly _shippingVersion = signal(0);
  readonly shippingData = computed<ShippingFormValue>(() => {
    this._shippingVersion();
    return (this.shippingForm?.getRawValue() ?? {
      customerName: '',
      customerEmail: '',
      customerPhone: '',
      shippingAddress: '',
      shippingCity: '',
      shippingZipCode: '',
    }) as ShippingFormValue;
  });

  readonly isShippingValid = computed(() => {
    this._shippingVersion();
    return this.shippingForm?.valid ?? false;
  });

  readonly isSubmitting = signal(false);

  // Manejo de streams asincrónicos para blindar el botón de compra
  private readonly _checkoutTrigger$ = new Subject<void>();

  ngOnInit(): void {
    this.initForm();
    this.initCheckoutHandler();
  }

  canDeactivate(): Observable<boolean> | boolean {
    // Si no ha cambiado nada o el carrito está vacío, dejamos salir sin preguntar
    if (!this.shippingForm?.dirty || this.cartService.cart().length === 0) {
      return true;
    }

    // Si hay cambios, lanzamos el diálogo de confirmación
    return this._confirmDialogService.open({
      title: 'La operación de compra no esta completa',
      message: '¿Deseas salir?',
      confirmLabel: 'Salir',
      cancelLabel: 'Continuar',
      confirmColor: 'warn',
    });
  }

  private initForm(): void {
    this.shippingForm = this._fb.group({
      customerName: ['', [Validators.required, Validators.minLength(4)]],
      customerEmail: ['', [Validators.required, Validators.email]],
      customerPhone: ['', [Validators.required, Validators.pattern(/^[0-9+\s-]{8,15}$/)]],
      shippingAddress: ['', [Validators.required, Validators.minLength(5)]],
      shippingCity: ['', [Validators.required, Validators.minLength(3)]],
      shippingZipCode: ['', [Validators.required, Validators.minLength(4)]],
    });

    // Sincroniza cambios de estado/valor del formulario con las computed signals del padre
    this.shippingForm.statusChanges
      .pipe(takeUntilDestroyed(this._destroyRef))
      .subscribe(() => this._shippingVersion.update((v) => v + 1));
  }

  private initCheckoutHandler(): void {
    this._checkoutTrigger$
      .pipe(
        // exhaustMap ignora múltiples clicks impulsivos mientras la API procesa
        exhaustMap(() => {
          if (this.shippingForm.invalid || this.cartService.cart().length === 0) {
            return of(null);
          }

          this.isSubmitting.set(true);
          const formValues = this.shippingForm.getRawValue() as ShippingFormValue;

          // Construcción quirúrgica del DTO unificado
          const dataParaBackend: CartDto = {
            // En caso de no ser un usuario logueado, el id es null
            userId: this._authStore.user()?.id ?? null,
            customerName: formValues.customerName,
            customerEmail: formValues.customerEmail,
            customerPhone: formValues.customerPhone,
            shippingAddress: formValues.shippingAddress,
            shippingCity: formValues.shippingCity,
            shippingZipCode: formValues.shippingZipCode,
            items: this.cartService.cart().map((product) => ({
              productId: product.id,
              quantity: product.quantity,
            })),
          };

          return this._orderService.createPreference(dataParaBackend).pipe(
            catchError((err) => {
              console.error('Error al generar preferencia:', err);
              alert('Hubo un error al procesar la orden de compra. Reintenta.');
              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this._destroyRef),
      )
      .subscribe({
        next: (res) => {
          this.isSubmitting.set(false);
          if (res?.id) {
            // URL oficial limpia para redirigir al Sandbox
            const urlSandbox = `https://sandbox.mercadopago.com.ar/checkout/v1/redirect?pref_id=${res.id}`;
            window.location.href = urlSandbox;
          } else if (res !== null) {
            alert('El servidor no retornó un ID de preferencia válido.');
          }
        },
        error: (err) => {
          this.isSubmitting.set(false);
          console.error('Error al conectar con el backend:', err);
        },
      });
  }

  onBuy(): void {
    if (this.shippingForm.invalid || this.cartService.cart().length === 0) return;
    this._checkoutTrigger$.next();
  }
}
