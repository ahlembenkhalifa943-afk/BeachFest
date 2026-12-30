
import {
  Component,
  OnInit,
  ChangeDetectorRef
} from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ParticipantsService } from '../../services/participants';

interface Participant {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  reservationType: string;
  reservationName: string;
  reservationDate: string;
  places: number;
  totalPrice: number;
  status: string;
  source: 'admin' | 'site';
}

@Component({
  selector: 'app-participants',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './participants.html',
  styleUrl: './participants.css'
})
export class Participants implements OnInit {

  constructor(
    private participantsService: ParticipantsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.loadParticipants();
  }

  searchTerm = '';
  selectedStatus = 'Tous';

  showAddForm = false;
  showEditForm = false;

  statuses = [
    'Tous',
    'Confirmée',
    'Confirmé',
    'En attente',
    'Annulée'
  ];

  reservationTypes = [
    'Film',
    'Activité'
  ];

  participants: Participant[] = [];

  newParticipant = {
    fullName: '',
    email: '',
    phone: '',
    reservationType: '',
    reservationName: '',
    reservationDate: '',
    places: 1,
    totalPrice: 0,
    status: 'En attente'
  };

  editParticipant: Participant = {
    id: 0,
    fullName: '',
    email: '',
    phone: '',
    reservationType: '',
    reservationName: '',
    reservationDate: '',
    places: 1,
    totalPrice: 0,
    status: 'En attente',
    source: 'admin'
  };

  // CONVERTIR LES DONNÉES DE L'API
  private fromApi(row: any): Participant {
    return {
      id: Number(row.id),
      fullName: row.full_name || '',
      email: row.email || '',
      phone: row.phone || '',
      reservationType: row.reservation_type || '',
      reservationName: row.reservation_name || '',
      reservationDate: row.reservation_date
        ? String(row.reservation_date).slice(0, 10)
        : '',
      places: Number(row.number_of_guests ?? 1),
      totalPrice: Number(row.total_price ?? 0),
      status: row.status || 'En attente',
      source: row.source === 'site' ? 'site' : 'admin'
    };
  }

  // CONVERTIR LES DONNÉES POUR L'API
  private toApi(participant: any): any {
    return {
      full_name: participant.fullName.trim(),
      email: participant.email.trim(),
      phone: participant.phone.trim(),
      number_of_guests: Number(participant.places),
      reservation_type: participant.reservationType,
      reservation_name: participant.reservationName.trim(),
      reservation_date: participant.reservationDate,
      total_price: Number(participant.totalPrice),
      status: participant.status
    };
  }

  // CHARGER TOUS LES PARTICIPANTS
  loadParticipants(): void {
    this.participantsService.getAllParticipants().subscribe({
      next: (response: any) => {

        console.log('API RESPONSE:', response);
        console.log('DATA:', response.data);
        console.log('TOTAL:', response.data?.length);

        this.participants = (response.data || []).map(
          (row: any) => this.fromApi(row)
        );

        // TEST DES DONNEES
        console.log('ALL PARTICIPANTS:');
        console.table(this.participants);

        console.log(
          'FILTERED PARTICIPANTS:',
          this.filteredParticipants
        );

        console.log(
          'AMIR FOUND:',
          this.participants.find(p =>
            p.fullName.toLowerCase().includes('amir')
          )
        );

        this.cdr.detectChanges();
      },

      error: (error: any) => {
        console.error('Erreur chargement participants:', error);
        console.error('Détails:', error.error);
      }
    });
  }

  // RECHERCHE ET FILTRAGE
  get filteredParticipants(): Participant[] {
    return this.participants.filter(participant => {
      const search = this.searchTerm.toLowerCase();

      const matchesSearch =
        participant.fullName.toLowerCase().includes(search) ||
        participant.email.toLowerCase().includes(search) ||
        participant.phone.toLowerCase().includes(search) ||
        participant.reservationName.toLowerCase().includes(search);

      const matchesStatus =
        this.selectedStatus === 'Tous' ||
        participant.status === this.selectedStatus;

      return matchesSearch && matchesStatus;
    });
  }

  // STATISTIQUES
  get totalParticipants(): number {
    return this.participants.length;
  }

  get confirmedReservations(): number {
    return this.participants.filter(
      p => ['Confirmée', 'Confirmé'].includes(p.status)
    ).length;
  }

  get pendingReservations(): number {
    return this.participants.filter(
      p => p.status === 'En attente'
    ).length;
  }

  get cancelledReservations(): number {
    return this.participants.filter(
      p => p.status === 'Annulée'
    ).length;
  }

  get totalRevenue(): number {
    return this.participants
      .filter(p => ['Confirmée', 'Confirmé'].includes(p.status))
      .reduce((total, p) => total + p.totalPrice, 0);
  }

  selectStatus(status: string): void {
    this.selectedStatus = status;
  }

  // AJOUTER UNE RÉSERVATION
  openAddForm(): void {
    this.showAddForm = true;
    this.showEditForm = false;
  }

  cancelAdd(): void {
    this.showAddForm = false;

    this.newParticipant = {
      fullName: '',
      email: '',
      phone: '',
      reservationType: '',
      reservationName: '',
      reservationDate: '',
      places: 1,
      totalPrice: 0,
      status: 'En attente'
    };
  }

  addParticipant(): void {
    if (
      !this.newParticipant.fullName.trim() ||
      !this.newParticipant.email.trim() ||
      !this.newParticipant.phone.trim() ||
      !this.newParticipant.reservationType ||
      !this.newParticipant.reservationName.trim() ||
      !this.newParticipant.reservationDate ||
      !Number.isInteger(Number(this.newParticipant.places)) ||
      Number(this.newParticipant.places) <= 0 ||
      Number(this.newParticipant.totalPrice) < 0
    ) {
      alert('Veuillez remplir correctement tous les champs.');
      return;
    }

    const payload = this.toApi(this.newParticipant);

    this.participantsService.addParticipant(payload).subscribe({
      next: () => {
        this.cancelAdd();
        this.loadParticipants();
        alert('Réservation ajoutée avec succès !');
      },
      error: (error: any) => {
        console.error('Erreur ajout participant:', error);
        alert(error.error?.message || 'Erreur lors de l’ajout.');
      }
    });
  }

  // MODIFIER UNE RÉSERVATION ADMIN
  startEdit(participant: Participant): void {
    if (participant.source === 'site') {
      alert('Les inscriptions du site public ne peuvent pas être modifiées ici.');
      return;
    }

    this.editParticipant = { ...participant };
    this.showEditForm = true;
    this.showAddForm = false;
  }

  updateParticipant(): void {
    if (this.editParticipant.source === 'site') {
      return;
    }

    if (
      !this.editParticipant.fullName.trim() ||
      !this.editParticipant.email.trim() ||
      !this.editParticipant.phone.trim() ||
      !this.editParticipant.reservationType ||
      !this.editParticipant.reservationName.trim() ||
      !this.editParticipant.reservationDate ||
      !Number.isInteger(Number(this.editParticipant.places)) ||
      Number(this.editParticipant.places) <= 0 ||
      Number(this.editParticipant.totalPrice) < 0
    ) {
      alert('Veuillez remplir correctement tous les champs.');
      return;
    }

    const payload = this.toApi(this.editParticipant);

    this.participantsService.updateParticipant(
      this.editParticipant.id,
      payload
    ).subscribe({
      next: () => {
        this.showEditForm = false;
        this.loadParticipants();
        alert('Réservation modifiée avec succès !');
      },
      error: (error: any) => {
        console.error('Erreur modification participant:', error);
        alert(error.error?.message || 'Erreur lors de la modification.');
      }
    });
  }

  cancelEdit(): void {
    this.showEditForm = false;
  }

  // SUPPRIMER UNE RÉSERVATION ADMIN
  deleteParticipant(id: number): void {
    const participant = this.participants.find(p => p.id === id);

    if (!participant || participant.source === 'site') {
      alert('Cette inscription ne peut pas être supprimée ici.');
      return;
    }

    const confirmed = confirm(
      'Voulez-vous vraiment supprimer cette réservation ?'
    );

    if (confirmed) {
      this.participantsService.deleteParticipant(id).subscribe({
        next: () => {
          this.loadParticipants();
          alert('Réservation supprimée avec succès !');
        },
        error: (error: any) => {
          console.error('Erreur suppression participant:', error);
          alert(error.error?.message || 'Erreur lors de la suppression.');
        }
      });
    }
  }
}
