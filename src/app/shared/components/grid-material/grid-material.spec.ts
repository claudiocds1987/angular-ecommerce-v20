import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GridMaterial } from './grid-material';

describe('GridMaterial', () => {
  let component: GridMaterial;
  let fixture: ComponentFixture<GridMaterial>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GridMaterial],
    }).compileComponents();

    fixture = TestBed.createComponent(GridMaterial);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
