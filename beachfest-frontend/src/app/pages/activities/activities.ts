
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivitiesService } from '../../services/activities';

interface Activity {
  id: number;
  name: string;
  category: string;
  date: string;
  startTime: string;
  endTime: string;
  price: number;
  capacity: number;
  participants: number;
  status: string;
}

@Component({
  selector: 'app-activities',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './activities.html',
  styleUrl: './activities.css'
})
export class Activities implements OnInit {

  constructor(
  private activitiesService: ActivitiesService,
  private cdr: ChangeDetectorRef
) {}

  ngOnInit(): void {
    this.loadActivities();
  }

  searchTerm = '';
  selectedCategory = 'Toutes';

  showAddForm = false;
  showEditForm = false;

  categories = [
    'Toutes',
    'Sports',
    'Jeux',
    'Musique',
    'Animations',
    'Nautique'
  ];

  activities: Activity[] = [];

  newActivity = {
    name: '',
    category: '',
    date: '',
    startTime: '',
    endTime: '',
    price: 0,
    capacity: 0,
    participants: 0
  };

  editActivity: Activity = {
    id: 0,
    name: '',
    category: '',
    date: '',
    startTime: '',
    endTime: '',
    price: 0,
    capacity: 0,
    participants: 0,
    status: 'Disponible'
  };

  // CONVERTIR LES DONNEES DE POSTGRESQL
  private mapActivity(item: any): Activity {
    let activityDate = '';

    if (item.activity_date) {
      const value = String(item.activity_date);

      if (value.includes('T')) {
        const date = new Date(value);

        activityDate =
          date.getFullYear() + '-' +
          String(date.getMonth() + 1).padStart(2, '0') + '-' +
          String(date.getDate()).padStart(2, '0');
      } else {
        activityDate = value.slice(0, 10);
      }
    }

    return {
      id: Number(item.id),
      name: item.name,
      category: item.category,
      date: activityDate,
      startTime: String(item.start_time).slice(0, 5),
      endTime: String(item.end_time).slice(0, 5),
      price: Number(item.price),
      capacity: Number(item.capacity),
      participants: Number(item.participants),
      status: item.status
    };
  }

  // CHARGER LES ACTIVITES
  loadActivities(): void {
    this.activitiesService.getActivities().subscribe({
      next: (response: any) => {
        this.activities = (response.data || []).map(
          (item: any) => this.mapActivity(item)
        );

        console.log('ACTIVITIES:', this.activities);
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Erreur chargement activités:', error);
        alert('Erreur lors du chargement des activités.');
      }
    });
  }

  // RECHERCHE ET FILTRAGE
  get filteredActivities(): Activity[] {
    return this.activities.filter(activity => {
      const matchesCategory =
        this.selectedCategory === 'Toutes' ||
        activity.category === this.selectedCategory;

      const matchesSearch = activity.name
        .toLowerCase()
        .includes(this.searchTerm.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }

  // STATISTIQUES
  get totalActivities(): number {
    return this.activities.length;
  }

  get totalParticipants(): number {
    return this.activities.reduce(
      (total, activity) => total + activity.participants,
      0
    );
  }

  get availableActivities(): number {
    return this.activities.filter(
      activity => activity.participants < activity.capacity
    ).length;
  }

  get fullActivities(): number {
    return this.activities.filter(
      activity => activity.participants >= activity.capacity
    ).length;
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
  }

  // CALCULER LE STATUT
  calculateStatus(participants: number, capacity: number): string {
    return participants >= capacity ? 'Complet' : 'Disponible';
  }

  // OUVRIR FORMULAIRE
  openAddForm(): void {
    this.showAddForm = true;
    this.showEditForm = false;
  }

  // ANNULER AJOUT
  cancelAdd(): void {
    this.showAddForm = false;

    this.newActivity = {
      name: '',
      category: '',
      date: '',
      startTime: '',
      endTime: '',
      price: 0,
      capacity: 0,
      participants: 0
    };
  }

  // AJOUTER UNE ACTIVITE
  addActivity(): void {
    if (
      !this.newActivity.name.trim() ||
      !this.newActivity.category ||
      !this.newActivity.date ||
      !this.newActivity.startTime ||
      !this.newActivity.endTime ||
      this.newActivity.price < 0 ||
      this.newActivity.capacity <= 0 ||
      this.newActivity.participants < 0 ||
      this.newActivity.participants > this.newActivity.capacity ||
      this.newActivity.endTime <= this.newActivity.startTime
    ) {
      return;
    }

    const payload = {
      name: this.newActivity.name.trim(),
      category: this.newActivity.category,
      date: this.newActivity.date,
      startTime: this.newActivity.startTime,
      endTime: this.newActivity.endTime,
      price: Number(this.newActivity.price),
      capacity: Number(this.newActivity.capacity),
      participants: Number(this.newActivity.participants)
    };

    this.activitiesService.addActivity(payload).subscribe({
      next: (response: any) => {
        this.activities.unshift(this.mapActivity(response.data));

        this.selectedCategory = response.data.category;
        this.searchTerm = '';

        this.cancelAdd();
      },
      error: (error: any) => {
        console.error('Erreur ajout activité:', error);
        alert('Erreur lors de l’ajout de l’activité.');
      }
    });
  }

  // MODIFIER UNE ACTIVITE
  startEdit(activity: Activity): void {
    this.editActivity = { ...activity };
    this.showEditForm = true;
    this.showAddForm = false;
  }

  updateActivity(): void {
    if (
      !this.editActivity.name.trim() ||
      !this.editActivity.category ||
      !this.editActivity.date ||
      !this.editActivity.startTime ||
      !this.editActivity.endTime ||
      this.editActivity.price < 0 ||
      this.editActivity.capacity <= 0 ||
      this.editActivity.participants < 0 ||
      this.editActivity.participants > this.editActivity.capacity ||
      this.editActivity.endTime <= this.editActivity.startTime
    ) {
      return;
    }

    const payload = {
      name: this.editActivity.name.trim(),
      category: this.editActivity.category,
      date: this.editActivity.date,
      startTime: this.editActivity.startTime,
      endTime: this.editActivity.endTime,
      price: Number(this.editActivity.price),
      capacity: Number(this.editActivity.capacity),
      participants: Number(this.editActivity.participants)
    };

    this.activitiesService.updateActivity(
      this.editActivity.id,
      payload
    ).subscribe({
      next: (response: any) => {
        const index = this.activities.findIndex(
          activity => activity.id === this.editActivity.id
        );

        if (index !== -1) {
          this.activities[index] = this.mapActivity(response.data);
        }

        this.selectedCategory = this.editActivity.category;
        this.showEditForm = false;
      },
      error: (error: any) => {
        console.error('Erreur modification activité:', error);
        alert('Erreur lors de la modification de l’activité.');
      }
    });
  }

  cancelEdit(): void {
    this.showEditForm = false;
  }

  // SUPPRIMER UNE ACTIVITE
  deleteActivity(id: number): void {
    const confirmed = confirm(
      'Voulez-vous vraiment supprimer cette activité ?'
    );

    if (confirmed) {
      this.activitiesService.deleteActivity(id).subscribe({
        next: () => {
          this.activities = this.activities.filter(
            activity => activity.id !== id
          );
        },
        error: (error: any) => {
          console.error('Erreur suppression activité:', error);
          alert('Erreur lors de la suppression de l’activité.');
        }
      });
    }
  }
}
