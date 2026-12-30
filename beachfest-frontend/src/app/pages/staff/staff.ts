
import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { StaffService } from '../../services/staff';

interface Employee {
  id: number;
  name: string;
  position: string;
  phone: string;
  salary: number;
  status: string;
}

@Component({
  selector: 'app-staff',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './staff.html',
  styleUrl: './staff.css'
})
export class Staff implements OnInit {

  constructor(
    private staffService: StaffService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadEmployees();
  }

  searchTerm = '';
  selectedStatus = 'Tous';

  showAddForm = false;
  showEditForm = false;

  employees: Employee[] = [];

  newEmployee = {
    name: '',
    position: '',
    phone: '',
    salary: 0,
    status: 'Disponible'
  };

  editEmployee: Employee = {
    id: 0,
    name: '',
    position: '',
    phone: '',
    salary: 0,
    status: 'Disponible'
  };

  // Charger les employés
  loadEmployees(): void {
    this.staffService.getEmployees().subscribe({
      next: (response: any) => {
        const data = Array.isArray(response)
          ? response
          : response.data || [];

        this.employees = data.map((employee: any) => ({
          id: Number(employee.id),
          name: employee.name,
          position: employee.position,
          phone: employee.phone,
          salary: Number(employee.salary),
          status: employee.status
        }));

        console.log('EMPLOYEES:', this.employees);

        this.cdr.detectChanges();
      },
      error: (error: any) => {
        console.error('Erreur chargement employés:', error);
      }
    });
  }

  // Recherche et filtrage
  get filteredEmployees(): Employee[] {
    return this.employees.filter(employee => {
      const matchesSearch =
        employee.name.toLowerCase().includes(
          this.searchTerm.toLowerCase()
        );

      const matchesStatus =
        this.selectedStatus === 'Tous' ||
        employee.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  // Statistiques
  get totalEmployees(): number {
    return this.employees.length;
  }

  get availableEmployees(): number {
    return this.employees.filter(
      e => e.status === 'Disponible'
    ).length;
  }

  get absentEmployees(): number {
    return this.employees.filter(
      e => e.status === 'Absent'
    ).length;
  }

  selectStatus(status: string): void {
    this.selectedStatus = status;
  }

  // Ajouter
  openAddForm(): void {
    this.showAddForm = true;
    this.showEditForm = false;
  }

  cancelAdd(): void {
    this.showAddForm = false;

    this.newEmployee = {
      name: '',
      position: '',
      phone: '',
      salary: 0,
      status: 'Disponible'
    };
  }

  addEmployee(): void {
    if (
      !this.newEmployee.name.trim() ||
      !this.newEmployee.position.trim() ||
      !this.newEmployee.phone.trim() ||
      this.newEmployee.salary <= 0
    ) {
      return;
    }

    const payload = {
      name: this.newEmployee.name.trim(),
      position: this.newEmployee.position.trim(),
      phone: this.newEmployee.phone.trim(),
      salary: Number(this.newEmployee.salary),
      status: this.newEmployee.status
    };

    this.staffService.addEmployee(payload).subscribe({
      next: () => {
        this.cancelAdd();
        this.loadEmployees();
      },
      error: (error: any) => {
        console.error('Erreur ajout employé:', error);
        alert('Erreur lors de l’ajout de l’employé.');
      }
    });
  }

  // Modifier
  startEdit(employee: Employee): void {
    this.editEmployee = { ...employee };
    this.showEditForm = true;
    this.showAddForm = false;
  }

  updateEmployee(): void {
    if (
      !this.editEmployee.name.trim() ||
      !this.editEmployee.position.trim() ||
      !this.editEmployee.phone.trim() ||
      this.editEmployee.salary <= 0
    ) {
      return;
    }

    const payload = {
      name: this.editEmployee.name.trim(),
      position: this.editEmployee.position.trim(),
      phone: this.editEmployee.phone.trim(),
      salary: Number(this.editEmployee.salary),
      status: this.editEmployee.status
    };

    this.staffService.updateEmployee(
      this.editEmployee.id,
      payload
    ).subscribe({
      next: () => {
        this.showEditForm = false;
        this.loadEmployees();
      },
      error: (error: any) => {
        console.error('Erreur modification employé:', error);
        alert('Erreur lors de la modification.');
      }
    });
  }

  cancelEdit(): void {
    this.showEditForm = false;
  }

  // Supprimer
  deleteEmployee(id: number): void {
    const confirmed = confirm(
      'Voulez-vous vraiment supprimer cet employé ?'
    );

    if (confirmed) {
      this.staffService.deleteEmployee(id).subscribe({
        next: () => {
          this.loadEmployees();
        },
        error: (error: any) => {
          console.error('Erreur suppression employé:', error);
          alert('Erreur lors de la suppression.');
        }
      });
    }
  }
}
