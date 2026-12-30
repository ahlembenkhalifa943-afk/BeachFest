
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MoviesService } from '../../services/movies';

interface Movie {
  id: number;
  title: string;
  genre: string;
  duration: number;
  date: string;
  startTime: string;
  price: number;
  capacity: number;
  participants: number;
  status: string;
  poster: string;
}

@Component({
  selector: 'app-movie-night',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './movie-night.html',
  styleUrl: './movie-night.css'
})
export class MovieNight implements OnInit {

  constructor(
    private moviesService: MoviesService,
    private cdr: ChangeDetectorRef
  ) {}

  searchTerm = '';
  selectedGenre = 'Tous';

  showAddForm = false;
  showEditForm = false;

  genres = [
    'Tous',
    'Action',
    'Comédie',
    'Romance',
    'Animation',
    'Aventure',
    'Science-fiction'
  ];

  movies: Movie[] = [];

  newMovie = {
    title: '',
    genre: '',
    duration: 0,
    date: '',
    startTime: '',
    price: 0,
    capacity: 0,
    participants: 0,
    poster: ''
  };

  editMovie: Movie = {
    id: 0,
    title: '',
    genre: '',
    duration: 0,
    date: '',
    startTime: '',
    price: 0,
    capacity: 0,
    participants: 0,
    status: 'Disponible',
    poster: ''
  };

  // INITIALISATION
  ngOnInit(): void {
    this.loadMovies();
  }

  // CONVERTIR LES DONNÉES POSTGRESQL VERS ANGULAR
  private mapMovie(movie: any): Movie {
    return {
      id: Number(movie.id),
      title: movie.title,
      genre: movie.genre,
      duration: Number(movie.duration),
      date: String(movie.movie_date).slice(0, 10),
      startTime: String(movie.start_time).slice(0, 5),
      price: Number(movie.price),
      capacity: Number(movie.capacity),
      participants: Number(movie.participants),
      status: movie.status,
      poster: movie.poster || ''
    };
  }

  // CONVERTIR LES DONNÉES ANGULAR VERS POSTGRESQL
  private toApiMovie(movie: any): any {
    return {
      title: movie.title.trim(),
      genre: movie.genre,
      duration: Number(movie.duration),
      movie_date: movie.date,
      start_time: movie.startTime,
      price: Number(movie.price),
      capacity: Number(movie.capacity),
      participants: Number(movie.participants),
      poster: movie.poster?.trim() || ''
    };
  }

  // CHARGER LES FILMS
  loadMovies(): void {
    this.moviesService.getMovies().subscribe({
      next: (response) => {
        if (response.success) {
          this.movies = response.data.map((movie: any) =>
            this.mapMovie(movie)
          );

          // Mettre à jour l'affichage après réception des données
          this.cdr.detectChanges();

          console.log('MOVIES:', this.movies);
          console.log('TOTAL:', this.totalMovies);
          console.log('FILTERED:', this.filteredMovies.length);
        } else {
          console.error('La réponse API est invalide:', response);
        }
      },
      error: (error) => {
        console.error('Erreur chargement films:', error);
        alert('Impossible de charger les films.');
      }
    });
  }

  // FILTRER LES FILMS
  get filteredMovies(): Movie[] {
    return this.movies.filter(movie => {
      const matchesGenre =
        this.selectedGenre === 'Tous' ||
        movie.genre === this.selectedGenre;

      const matchesSearch = movie.title
        .toLowerCase()
        .includes(this.searchTerm.toLowerCase());

      return matchesGenre && matchesSearch;
    });
  }

  // STATISTIQUES
  get totalMovies(): number {
    return this.movies.length;
  }

  get totalParticipants(): number {
    return this.movies.reduce(
      (total, movie) => total + movie.participants,
      0
    );
  }

  get availableMovies(): number {
    return this.movies.filter(
      movie => movie.participants < movie.capacity
    ).length;
  }

  get fullMovies(): number {
    return this.movies.filter(
      movie => movie.participants >= movie.capacity
    ).length;
  }

  // SÉLECTIONNER UN GENRE
  selectGenre(genre: string): void {
    this.selectedGenre = genre;
  }

  // CALCULER LE STATUT
  calculateStatus(participants: number, capacity: number): string {
    return participants >= capacity ? 'Complet' : 'Disponible';
  }

  // AJOUTER UN FILM
  openAddForm(): void {
    this.showAddForm = true;
    this.showEditForm = false;
  }

  cancelAdd(): void {
    this.showAddForm = false;

    this.newMovie = {
      title: '',
      genre: '',
      duration: 0,
      date: '',
      startTime: '',
      price: 0,
      capacity: 0,
      participants: 0,
      poster: ''
    };
  }

  addMovie(): void {
    if (
      !this.newMovie.title.trim() ||
      !this.newMovie.genre ||
      !this.newMovie.date ||
      !this.newMovie.startTime ||
      this.newMovie.duration <= 0 ||
      this.newMovie.price < 0 ||
      this.newMovie.capacity <= 0 ||
      this.newMovie.participants < 0 ||
      this.newMovie.participants > this.newMovie.capacity
    ) {
      return;
    }

    const movieData = this.toApiMovie(this.newMovie);

    this.moviesService.addMovie(movieData).subscribe({
      next: (response) => {
        if (response.success) {
          const addedMovie = this.mapMovie(response.data);

          this.movies.unshift(addedMovie);
          this.selectedGenre = addedMovie.genre;
          this.searchTerm = '';

          this.cancelAdd();
          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Erreur ajout film:', error);
        alert(error.error?.message || 'Erreur lors de l’ajout du film.');
      }
    });
  }

  // MODIFIER UN FILM
  startEdit(movie: Movie): void {
    this.editMovie = { ...movie };
    this.showEditForm = true;
    this.showAddForm = false;
  }

  updateMovie(): void {
    if (
      !this.editMovie.title.trim() ||
      !this.editMovie.genre ||
      !this.editMovie.date ||
      !this.editMovie.startTime ||
      this.editMovie.duration <= 0 ||
      this.editMovie.price < 0 ||
      this.editMovie.capacity <= 0 ||
      this.editMovie.participants < 0 ||
      this.editMovie.participants > this.editMovie.capacity
    ) {
      return;
    }

    const movieData = this.toApiMovie(this.editMovie);

    this.moviesService.updateMovie(
      this.editMovie.id,
      movieData
    ).subscribe({
      next: (response) => {
        if (response.success) {
          const updatedMovie = this.mapMovie(response.data);

          const index = this.movies.findIndex(
            movie => movie.id === updatedMovie.id
          );

          if (index !== -1) {
            this.movies[index] = updatedMovie;
          }

          this.selectedGenre = updatedMovie.genre;
          this.showEditForm = false;

          this.cdr.detectChanges();
        }
      },
      error: (error) => {
        console.error('Erreur modification film:', error);
        alert(error.error?.message || 'Erreur lors de la modification.');
      }
    });
  }

  cancelEdit(): void {
    this.showEditForm = false;
  }

  // SUPPRIMER UN FILM
  deleteMovie(id: number): void {
    const confirmed = confirm(
      'Voulez-vous vraiment supprimer ce film ?'
    );

    if (confirmed) {
      this.moviesService.deleteMovie(id).subscribe({
        next: (response) => {
          if (response.success) {
            this.movies = this.movies.filter(
              movie => movie.id !== id
            );

            this.cdr.detectChanges();
          }
        },
        error: (error) => {
          console.error('Erreur suppression film:', error);
          alert(error.error?.message || 'Erreur lors de la suppression.');
        }
      });
    }
  }
}
