import { TestBed } from '@angular/core/testing';
import { ParticipantsService } from './participants';

describe('ParticipantsService', () => {
  let service: ParticipantsService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ParticipantsService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});