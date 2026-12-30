import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class MoviesService {

  private apiUrl = 'http://localhost:3000/api/movies';

  constructor(private http: HttpClient) {}

  // Récupérer tous les films
  getMovies(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }

  // Ajouter un film
  addMovie(movie: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, movie);
  }

  // Modifier un film
  updateMovie(id: number, movie: any): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/${id}`,
      movie
    );
  }

  // Supprimer un film
  deleteMovie(id: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/${id}`
    );
  }
}
