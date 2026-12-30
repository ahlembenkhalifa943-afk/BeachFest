
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StockService } from '../../services/stock';

interface Product {
  id: number;
  name: string;
  category: string;
  quantity: number;
  price: number;
  status: string;
}

@Component({
  selector: 'app-stock',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './stock.html',
  styleUrl: './stock.css'
})
export class Stock implements OnInit {

  constructor(
    private stockService: StockService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadProducts();
  }

  searchTerm = '';
  selectedCategory = 'Toutes';

  categories = [
    'Toutes',
    'Nourriture',
    'Jus',
    'Boissons',
    'Cocktails',
    'Snacks',
    'Équipements'
  ];

  showAddForm = false;
  showEditForm = false;

  products: Product[] = [];

  newProduct = {
    name: '',
    category: '',
    quantity: 0,
    price: 0
  };

  editProduct: Product = {
    id: 0,
    name: '',
    category: '',
    quantity: 0,
    price: 0,
    status: ''
  };

  loadProducts(): void {
    this.stockService.getProducts().subscribe({
      next: (response: any) => {
        console.log('API RESPONSE:', response);

        const data = Array.isArray(response)
          ? response
          : response?.data ?? [];

        this.products = data.map((product: any) => ({
          id: Number(product.id),
          name: product.name,
          category: product.category,
          quantity: Number(product.quantity),
          price: Number(product.price),
          status: product.status ||
            (Number(product.quantity) <= 10
              ? 'Stock faible'
              : 'Disponible')
        }));

        console.log('PRODUCTS:', this.products);
        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Erreur chargement produits:', error);
        alert('Impossible de charger les produits.');
      }
    });
  }

  get filteredProducts(): Product[] {
    return this.products.filter(product => {
      const matchesName = product.name
        .toLowerCase()
        .includes(this.searchTerm.toLowerCase());

      const matchesCategory =
        this.selectedCategory === 'Toutes' ||
        product.category === this.selectedCategory;

      return matchesName && matchesCategory;
    });
  }

  get lowStockCount(): number {
    return this.products.filter(
      product => product.quantity <= 10
    ).length;
  }

  get availableProductsCount(): number {
    return this.products.filter(
      product => product.quantity > 10
    ).length;
  }

  selectCategory(category: string): void {
    this.selectedCategory = category;
  }

  openAddForm(): void {
    this.showAddForm = true;
    this.showEditForm = false;
  }

  addProduct(): void {
    if (
      !this.newProduct.name.trim() ||
      !this.newProduct.category ||
      this.newProduct.quantity < 0 ||
      this.newProduct.price < 0
    ) {
      return;
    }

    const payload = {
      name: this.newProduct.name.trim(),
      category: this.newProduct.category,
      quantity: Number(this.newProduct.quantity),
      price: Number(this.newProduct.price),
      status: this.newProduct.quantity <= 10
        ? 'Stock faible'
        : 'Disponible'
    };

    this.stockService.addProduct(payload).subscribe({
      next: () => {
        this.loadProducts();
        this.cancelAdd();
      },
      error: (error: any) => {
        console.error('Erreur ajout produit:', error);
        alert('Erreur lors de l’ajout du produit.');
      }
    });
  }

  cancelAdd(): void {
    this.showAddForm = false;

    this.newProduct = {
      name: '',
      category: '',
      quantity: 0,
      price: 0
    };
  }

  startEdit(product: Product): void {
    this.editProduct = { ...product };
    this.showEditForm = true;
    this.showAddForm = false;
  }

  updateProduct(): void {
    if (
      !this.editProduct.name.trim() ||
      !this.editProduct.category ||
      this.editProduct.quantity < 0 ||
      this.editProduct.price < 0
    ) {
      return;
    }

    const payload = {
      name: this.editProduct.name.trim(),
      category: this.editProduct.category,
      quantity: Number(this.editProduct.quantity),
      price: Number(this.editProduct.price),
      status: this.editProduct.quantity <= 10
        ? 'Stock faible'
        : 'Disponible'
    };

    this.stockService.updateProduct(
      this.editProduct.id,
      payload
    ).subscribe({
      next: () => {
        this.loadProducts();
        this.showEditForm = false;
      },
      error: (error: any) => {
        console.error('Erreur modification produit:', error);
        alert('Erreur lors de la modification du produit.');
      }
    });
  }

  cancelEdit(): void {
    this.showEditForm = false;
  }

  deleteProduct(id: number): void {
    const confirmed = confirm(
      'Voulez-vous vraiment supprimer ce produit ?'
    );

    if (confirmed) {
      this.stockService.deleteProduct(id).subscribe({
        next: () => {
          this.loadProducts();
        },
        error: (error: any) => {
          console.error('Erreur suppression produit:', error);
          alert('Erreur lors de la suppression du produit.');
        }
      });
    }
  }
}
