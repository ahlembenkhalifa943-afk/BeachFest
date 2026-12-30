
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BarService } from '../../services/bar';

interface BarItem {
  id: number;
  name: string;
  category: string;
  price: number;
  available: boolean;
}

@Component({
  selector: 'app-bar',
  standalone: true,
  imports: [FormsModule, DecimalPipe],
  templateUrl: './bar.html',
  styleUrl: './bar.css'
})
export class Bar implements OnInit {

  constructor(
    private barService: BarService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadBarItems();
  }

  selectedCategory = 'Tous';
  searchTerm = '';

  showAddForm = false;
  showEditForm = false;

  categories = [
    'Tous',
    'Jus',
    'Boissons',
    'Cocktails',
    'Snacks'
  ];

  barItems: BarItem[] = [];

  newBarItem = {
    name: '',
    category: '',
    price: 0,
    available: true
  };

  editBarItem: BarItem = {
    id: 0,
    name: '',
    category: '',
    price: 0,
    available: true
  };

  private mapBarItem(item: any): BarItem {
    return {
      id: Number(item.id),
      name: item.name,
      category: item.category,
      price: Number(item.price),
      available: item.available
    };
  }

  // CHARGER LES PRODUITS
  loadBarItems(): void {
    this.barService.getBarItems().subscribe({
      next: (response: any) => {
        this.barItems = (response.data || []).map(
          (item: any) => this.mapBarItem(item)
        );

        console.log('BAR ITEMS:', this.barItems);

        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Erreur chargement Bar:', error);
        alert('Erreur lors du chargement des produits du Bar.');
      }
    });
  }

  // FILTRER
  get filteredItems(): BarItem[] {
    return this.barItems.filter(item => {
      const matchesCategory =
        this.selectedCategory === 'Tous' ||
        item.category === this.selectedCategory;

      const matchesSearch = item.name
        .toLowerCase()
        .includes(this.searchTerm.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }

  // STATISTIQUES
  get totalMenuItems(): number {
    return this.barItems.length;
  }

  get availableItems(): number {
    return this.barItems.filter(item => item.available).length;
  }

  get unavailableItems(): number {
    return this.barItems.filter(item => !item.available).length;
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
  }

  // AJOUTER
  openAddForm(): void {
    this.showAddForm = true;
    this.showEditForm = false;
  }

  cancelAdd(): void {
    this.showAddForm = false;

    this.newBarItem = {
      name: '',
      category: '',
      price: 0,
      available: true
    };
  }

  addBarItem(): void {
    if (
      !this.newBarItem.name.trim() ||
      !this.newBarItem.category ||
      this.newBarItem.price <= 0
    ) {
      return;
    }

    const payload = {
      name: this.newBarItem.name.trim(),
      category: this.newBarItem.category,
      price: Number(this.newBarItem.price),
      available: this.newBarItem.available
    };

    this.barService.addBarItem(payload).subscribe({
      next: (response: any) => {
        this.barItems.unshift(this.mapBarItem(response.data));

        this.selectedCategory = response.data.category;
        this.searchTerm = '';

        this.cancelAdd();
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Erreur ajout:', error);
        alert('Erreur lors de l’ajout du produit.');
      }
    });
  }

  // MODIFIER
  startEdit(item: BarItem): void {
    this.editBarItem = { ...item };
    this.showEditForm = true;
    this.showAddForm = false;
  }

  updateBarItem(): void {
    if (
      !this.editBarItem.name.trim() ||
      !this.editBarItem.category ||
      this.editBarItem.price <= 0
    ) {
      return;
    }

    const payload = {
      name: this.editBarItem.name.trim(),
      category: this.editBarItem.category,
      price: Number(this.editBarItem.price),
      available: this.editBarItem.available
    };

    this.barService.updateBarItem(
      this.editBarItem.id,
      payload
    ).subscribe({
      next: (response: any) => {
        const index = this.barItems.findIndex(
          item => item.id === this.editBarItem.id
        );

        if (index !== -1) {
          this.barItems[index] = this.mapBarItem(response.data);
        }

        this.selectedCategory = this.editBarItem.category;
        this.showEditForm = false;

        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Erreur modification:', error);
        alert('Erreur lors de la modification du produit.');
      }
    });
  }

  cancelEdit(): void {
    this.showEditForm = false;
  }

  // SUPPRIMER
  deleteBarItem(id: number): void {
    const confirmed = confirm(
      'Voulez-vous vraiment supprimer ce produit ?'
    );

    if (confirmed) {
      this.barService.deleteBarItem(id).subscribe({
        next: () => {
          this.barItems = this.barItems.filter(
            item => item.id !== id
          );

          this.cdr.detectChanges();
        },
        error: (error: any) => {
          console.error('Erreur suppression:', error);
          alert('Erreur lors de la suppression du produit.');
        }
      });
    }
  }
}
