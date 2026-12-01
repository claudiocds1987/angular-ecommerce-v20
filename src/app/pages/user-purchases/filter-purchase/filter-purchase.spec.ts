import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FilterPurchase } from './filter-purchase';

describe('FilterPurchase', () => {
  let component: FilterPurchase;
  let fixture: ComponentFixture<FilterPurchase>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FilterPurchase],
    }).compileComponents();

    fixture = TestBed.createComponent(FilterPurchase);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
