import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class BarService {

  private apiUrl = 'http://localhost:3000/api/bar';

  constructor(private http: HttpClient) {}

  getBarItems(): Observable<any> {
    return this.http.get<any>(this.apiUrl);
  }

  addBarItem(item: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, item);
  }

  updateBarItem(id: number, item: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, item);
  }

  deleteBarItem(id: number): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }
}