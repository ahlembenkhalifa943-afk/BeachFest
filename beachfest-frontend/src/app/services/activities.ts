
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ActivitiesService {

  private apiUrl = 'http://localhost:3000/api/activities';

  constructor(private http: HttpClient) {}

  // Récupérer toutes les activités
  getActivities(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }

  // Ajouter une activité
  addActivity(activity: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, activity);
  }

  // Modifier une activité
  updateActivity(id: number, activity: any): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/${id}`,
      activity
    );
  }

  // Supprimer une activité
  deleteActivity(id: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/${id}`
    );
  }
}
