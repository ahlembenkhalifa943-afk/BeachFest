
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RestaurantService } from '../../services/restaurant';

interface FoodItem {
  id: number;
  name: string;
  category: string;
  price: number;
  available: boolean;
}

@Component({
  selector: 'app-restaurant',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './restaurant.html',
  styleUrl: './restaurant.css'
})
export class Restaurant implements OnInit {

  constructor(private restaurantService: RestaurantService) {}

  ngOnInit(): void {
    this.loadFoodItems();
  }

  selectedCategory = 'Tous';
  searchTerm = '';

  showAddForm = false;
  showEditForm = false;

  categories = [
    'Tous',
    'Poulet',
    'Viande',
    'Tacos',
    'Sandwichs',
    'Pizzas',
    'Pâtes',
    'Plats',
    'Salades'
  ];

  foodItems: FoodItem[] = [];

  newFoodItem = {
    name: '',
    category: '',
    price: 0,
    available: true
  };

  editFoodItem: FoodItem = {
    id: 0,
    name: '',
    category: '',
    price: 0,
    available: true
  };

  // CONVERTIR LES DONNEES
  private formatFoodItem(item: any): FoodItem {
    return {
      id: Number(item.id),
      name: item.name,
      category: item.category,
      price: Number(item.price),
      available: item.available === true
    };
  }

  // CHARGER LES PLATS
  loadFoodItems(): void {
    this.restaurantService.getFoodItems().subscribe({
      next: (response: any) => {

        console.log('API RESPONSE:', response);
        console.log('API DATA:', response?.data);

        if (!response || !Array.isArray(response.data)) {
          console.error('Format de réponse API invalide:', response);
          this.foodItems = [];
          return;
        }

        this.foodItems = response.data.map(
          (item: any) => this.formatFoodItem(item)
        );

        console.log('RESTAURANT:', this.foodItems);
        console.log('TOTAL PLATS:', this.foodItems.length);
      },

      error: (error: any) => {
        console.error('Erreur chargement des plats:', error);
      }
    });
  }

  // RECHERCHE ET FILTRAGE
  get filteredItems(): FoodItem[] {
    return this.foodItems.filter(item => {

      const matchesCategory =
        this.selectedCategory === 'Tous' ||
        item.category === this.selectedCategory;

      const matchesSearch = item.name
        .toLowerCase()
        .includes(this.searchTerm.toLowerCase().trim());

      return matchesCategory && matchesSearch;
    });
  }

  // STATISTIQUES
  get totalMenuItems(): number {
    return this.foodItems.length;
  }

  get availableItems(): number {
    return this.foodItems.filter(item => item.available).length;
  }

  get unavailableItems(): number {
    return this.foodItems.filter(item => !item.available).length;
  }

  // FILTRER PAR CATEGORIE
  selectCategory(category: string): void {
    this.selectedCategory = category;
  }

  // OUVRIR FORMULAIRE D'AJOUT
  openAddForm(): void {
    this.showAddForm = true;
    this.showEditForm = false;
  }

  // ANNULER AJOUT
  cancelAdd(): void {
    this.showAddForm = false;

    this.newFoodItem = {
      name: '',
      category: '',
      price: 0,
      available: true
    };
  }

  // AJOUTER UN PLAT
  addFoodItem(): void {

    if (
      !this.newFoodItem.name.trim() ||
      !this.newFoodItem.category ||
      !Number.isFinite(Number(this.newFoodItem.price)) ||
      Number(this.newFoodItem.price) <= 0
    ) {
      alert('Veuillez remplir correctement tous les champs.');
      return;
    }

    const payload = {
      name: this.newFoodItem.name.trim(),
      category: this.newFoodItem.category,
      price: Number(this.newFoodItem.price),
      available: this.newFoodItem.available
    };

    this.restaurantService.addFoodItem(payload).subscribe({

      next: (response: any) => {
        console.log('AJOUT REPONSE:', response);

        this.cancelAdd();
        this.selectedCategory = 'Tous';
        this.searchTerm = '';

        // Recharger les données depuis PostgreSQL
        this.loadFoodItems();
      },

      error: (error: any) => {
        console.error('Erreur ajout:', error);
        alert('Erreur lors de l’ajout du plat.');
      }
    });
  }

  // OUVRIR MODIFICATION
  startEdit(item: FoodItem): void {

    this.editFoodItem = { ...item };

    this.showEditForm = true;
    this.showAddForm = false;
  }

  // MODIFIER UN PLAT
  updateFoodItem(): void {

    if (
      !this.editFoodItem.name.trim() ||
      !this.editFoodItem.category ||
      !Number.isFinite(Number(this.editFoodItem.price)) ||
      Number(this.editFoodItem.price) <= 0
    ) {
      alert('Veuillez remplir correctement tous les champs.');
      return;
    }

    const payload = {
      name: this.editFoodItem.name.trim(),
      category: this.editFoodItem.category,
      price: Number(this.editFoodItem.price),
      available: this.editFoodItem.available
    };

    const id = this.editFoodItem.id;

    this.restaurantService.updateFoodItem(id, payload).subscribe({

      next: (response: any) => {

        console.log('MODIFICATION REPONSE:', response);

        this.showEditForm = false;
        this.selectedCategory = 'Tous';
        this.searchTerm = '';

        // Recharger les données depuis PostgreSQL
        this.loadFoodItems();
      },

      error: (error: any) => {
        console.error('Erreur modification:', error);
        alert('Erreur lors de la modification du plat.');
      }
    });
  }

  // ANNULER MODIFICATION
  cancelEdit(): void {
    this.showEditForm = false;

    this.editFoodItem = {
      id: 0,
      name: '',
      category: '',
      price: 0,
      available: true
    };
  }

  // SUPPRIMER UN PLAT
  deleteFoodItem(id: number): void {

    const item = this.foodItems.find(food => food.id === id);

    if (!item) {
      console.error('Plat introuvable, ID:', id);
      return;
    }

    const confirmed = confirm(
      `Voulez-vous vraiment supprimer "${item.name}" ?`
    );

    if (!confirmed) {
      return;
    }

    this.restaurantService.deleteFoodItem(id).subscribe({

      next: (response: any) => {

        console.log('SUPPRESSION REPONSE:', response);

        // Recharger la liste depuis PostgreSQL
        this.loadFoodItems();
      },

      error: (error: any) => {
        console.error('Erreur suppression:', error);
        alert('Erreur lors de la suppression du plat.');
      }
    });
  }
}
