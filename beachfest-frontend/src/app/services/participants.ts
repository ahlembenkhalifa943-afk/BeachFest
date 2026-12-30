
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ParticipantsService {

  private apiUrl = 'http://localhost:3000/api/participants';

  constructor(private http: HttpClient) {}

  // Récupérer tous les participants
  // Participants Admin + inscriptions du site public
  getAllParticipants(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/all`);
  }

  // Récupérer les participants Admin
  getParticipants(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }

  // Ajouter une réservation Admin
  addParticipant(participant: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, participant);
  }

  // Modifier une réservation Admin
  updateParticipant(id: number, participant: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, participant);
  }

  // Supprimer une réservation Admin
  deleteParticipant(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }
}
