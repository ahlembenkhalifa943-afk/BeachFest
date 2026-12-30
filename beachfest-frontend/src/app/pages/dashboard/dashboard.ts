import { Component } from '@angular/core';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard {

  stats = [
    { title: 'Total des ventes', value: '2 450 DT', icon: '💰', color: 'blue' },
    { title: 'Produits en stock', value: '248', icon: '📦', color: 'green' },
    { title: 'Stock faible', value: '12', icon: '⚠️', color: 'orange' },
    { title: 'Réservations', value: '86', icon: '🎟️', color: 'purple' }
  ];

}
