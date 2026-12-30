
import { Component } from '@angular/core';

interface ReportActivity {
  name: string;
  category: string;
  amount: number;
  date: string;
}

@Component({
  selector: 'app-reports',
  standalone: true,
  imports: [],
  templateUrl: './reports.html',
  styleUrl: './reports.css'
})
export class Reports {

  totalRevenue = 24500;
  totalExpenses = 8700;
  totalProfit = this.totalRevenue - this.totalExpenses;

  totalParticipants = 320;
  totalEmployees = 6;
  totalEvents = 12;

  activities: ReportActivity[] = [
    { name: 'Tickets VIP', category: 'Revenus', amount: 8500, date: '20/07/2026' },
    { name: 'Tickets Standard', category: 'Revenus', amount: 6000, date: '21/07/2026' },
    { name: 'Restaurant', category: 'Revenus', amount: 5500, date: '22/07/2026' },
    { name: 'Bar', category: 'Revenus', amount: 4500, date: '22/07/2026' },
    { name: 'Achats de stock', category: 'Dépenses', amount: 4200, date: '20/07/2026' },
    { name: 'Salaires Staff', category: 'Dépenses', amount: 3000, date: '21/07/2026' },
    { name: 'Organisation', category: 'Dépenses', amount: 1500, date: '22/07/2026' }
  ];

  get profitPercentage(): number {
    return this.totalRevenue > 0
      ? (this.totalProfit / this.totalRevenue) * 100
      : 0;
  }

  get revenuePercentage(): number {
    return this.totalRevenue > 0 ? 100 : 0;
  }

  get expensesPercentage(): number {
    return this.totalRevenue > 0
      ? (this.totalExpenses / this.totalRevenue) * 100
      : 0;
  }

  get revenues(): ReportActivity[] {
    return this.activities.filter(a => a.category === 'Revenus');
  }

  get expenses(): ReportActivity[] {
    return this.activities.filter(a => a.category === 'Dépenses');
  }
}
