import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CheckoutShippingStep } from './checkout-shipping-step';

describe('CheckoutShippingStep', () => {
  let component: CheckoutShippingStep;
  let fixture: ComponentFixture<CheckoutShippingStep>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CheckoutShippingStep],
    }).compileComponents();

    fixture = TestBed.createComponent(CheckoutShippingStep);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
