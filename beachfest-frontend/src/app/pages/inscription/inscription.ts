
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { ActivitiesService } from '../../services/activities';
import { MoviesService } from '../../services/movies';

@Component({
  selector: 'app-inscription',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './inscription.html',
  styleUrl: './inscription.css'
})
export class Inscription implements OnInit {

  activities: any[] = [];
  movies: any[] = [];

  isSubmitting = false;
  successMessage = '';
  errorMessage = '';

  registration = {
    fullName: '',
    email: '',
    phone: '',
    numberOfPeople: 1,
    movieId: null as number | null
  };

  selectedActivities: string[] = [];

  constructor(
    private activitiesService: ActivitiesService,
    private moviesService: MoviesService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadActivities();
    this.loadMovies();
  }

  loadActivities(): void {
    this.activitiesService.getActivities().subscribe({
      next: (response) => {
        this.activities = response.data ?? response;
      },
      error: (error) => {
        console.error('Erreur chargement activités:', error);
        this.errorMessage = 'Impossible de charger les activités.';
      }
    });
  }

  loadMovies(): void {
    this.moviesService.getMovies().subscribe({
      next: (response) => {
        this.movies = response.data ?? response;
      },
      error: (error) => {
        console.error('Erreur chargement films:', error);
        this.errorMessage = 'Impossible de charger les films.';
      }
    });
  }

  isSelected(value: string): boolean {
    return this.selectedActivities.includes(value);
  }

  toggleSelection(value: string, event: Event): void {
    const checked = (event.target as HTMLInputElement).checked;

    if (checked) {
      if (!this.selectedActivities.includes(value)) {
        this.selectedActivities.push(value);
      }
    } else {
      this.selectedActivities =
        this.selectedActivities.filter(item => item !== value);
    }

    if (value === 'movie-night' && !checked) {
      this.registration.movieId = null;
    }
  }

  async submitRegistration(): Promise<void> {

    if (this.isSubmitting) {
      return;
    }

    this.successMessage = '';
    this.errorMessage = '';

    if (this.selectedActivities.length === 0) {
      this.errorMessage = 'Veuillez choisir au moins une activité.';
      return;
    }

    if (
      !this.registration.fullName.trim() ||
      !this.registration.email.trim() ||
      !this.registration.phone.trim() ||
      !Number.isInteger(Number(this.registration.numberOfPeople)) ||
      Number(this.registration.numberOfPeople) < 1
    ) {
      this.errorMessage = 'Veuillez remplir correctement tous les champs.';
      return;
    }

    const payload = {
      fullName: this.registration.fullName.trim(),
      email: this.registration.email.trim(),
      phone: this.registration.phone.trim(),
      numberOfPeople: Number(this.registration.numberOfPeople),
      movieId:
        this.selectedActivities.includes('movie-night') &&
        this.registration.movieId !== null
          ? Number(this.registration.movieId)
          : null,
      selections: [...this.selectedActivities]
    };

    this.isSubmitting = true;
    this.cdr.detectChanges();

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(
        'http://localhost:3000/api/registrations',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Erreur lors de l’inscription.'
        );
      }

      this.successMessage =
        `${result.message} Total à payer : ${Number(result.totalPrice).toFixed(2)} DT`;

      this.registration = {
        fullName: '',
        email: '',
        phone: '',
        numberOfPeople: 1,
        movieId: null
      };

      this.selectedActivities = [];

    } catch (error: any) {

      console.error('Erreur inscription:', error);

      if (error.name === 'AbortError') {
        this.errorMessage =
          'Le serveur met trop de temps à répondre. Vérifiez les inscriptions avant de réessayer.';
      } else {
        this.errorMessage =
          error.message || 'Une erreur est survenue pendant l’inscription.';
      }

    } finally {
      clearTimeout(timeout);
      this.isSubmitting = false;
      this.cdr.detectChanges();
    }
  }
}
