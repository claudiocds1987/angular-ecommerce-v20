import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CheckoutSummaryStep } from './checkout-summary-step';

describe('CheckoutSummaryStep', () => {
  let component: CheckoutSummaryStep;
  let fixture: ComponentFixture<CheckoutSummaryStep>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CheckoutSummaryStep],
    }).compileComponents();

    fixture = TestBed.createComponent(CheckoutSummaryStep);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
