import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { FormFieldError } from '@shared/components/form-field-error/form-field-error';
// Ajustá el import según la ruta real de tu FormFieldError

@Component({
  selector: 'app-checkout-shipping-step',
  standalone: true,
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatIconModule, FormFieldError],
  templateUrl: './checkout-shipping-step.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckoutShippingStep {
  // Formulario Reactivo del Paso 2 (Atado estrictamente a camelCase del backend)
  readonly form = input.required<FormGroup>();

  // Notifica al padre para regresar al Paso 1 (Mi Carrito)
  readonly prevStep = output<void>();

  // Notifica al padre para avanzar al Paso 3 (Confirmación)
  readonly nextStep = output<void>();

  onPrevStep(): void {
    this.prevStep.emit();
  }

  onNextStep(): void {
    // Evita avanzar si el formulario de envío no pasa las validaciones
    if (this.form().invalid) {
      this.form().markAllAsTouched();
      return;
    }

    this.nextStep.emit();
  }
}
