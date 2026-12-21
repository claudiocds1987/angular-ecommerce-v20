import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CheckoutCartStep } from './checkout-cart-step';

describe('CheckoutCartStep', () => {
  let component: CheckoutCartStep;
  let fixture: ComponentFixture<CheckoutCartStep>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CheckoutCartStep],
    }).compileComponents();

    fixture = TestBed.createComponent(CheckoutCartStep);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
