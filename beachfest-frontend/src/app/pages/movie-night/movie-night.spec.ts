import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MovieNight } from './movie-night';

describe('MovieNight', () => {
  let component: MovieNight;
  let fixture: ComponentFixture<MovieNight>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MovieNight],
    }).compileComponents();

    fixture = TestBed.createComponent(MovieNight);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
