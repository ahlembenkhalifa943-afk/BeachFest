import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class RestaurantService {

  private apiUrl = 'http://localhost:3000/api/restaurant';

  constructor(private http: HttpClient) {}

  // Récupérer tous les plats
  getFoodItems(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }

  // Ajouter un plat
  addFoodItem(foodItem: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, foodItem);
  }

  // Modifier un plat
  updateFoodItem(id: number, foodItem: any): Observable<any> {
    return this.http.put<any>(
      `${this.apiUrl}/${id}`,
      foodItem
    );
  }

  // Supprimer un plat
  deleteFoodItem(id: number): Observable<any> {
    return this.http.delete<any>(
      `${this.apiUrl}/${id}`
    );
  }
}