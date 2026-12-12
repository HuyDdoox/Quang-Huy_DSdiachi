import { Component, EventEmitter, OnDestroy, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Subject } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { Address, UserOption } from '../../models/address.model';
import { AddressService } from '../../services/address.service';

@Component({
  selector: 'app-address-manager',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './address-manager.component.html',
  styleUrl: './address-manager.component.css',
})
export class AddressManagerComponent implements OnInit, OnDestroy {
  @Output() addressSelected = new EventEmitter<Address | null>();

  readonly users = signal<UserOption[]>([]);
  readonly selectedUserId = signal<string>('');
  readonly addresses = signal<Address[]>([]);
  readonly selectedAddress = signal<Address | null>(null);

  readonly isLoadingUsers = signal(false);
  readonly isLoadingAddresses = signal(false);
  readonly isUpdatingDefault = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  private readonly destroy$ = new Subject<void>();
  private successTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly addressService: AddressService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  ngOnDestroy(): void {
    if (this.successTimer) {
      clearTimeout(this.successTimer);
    }
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadUsers(): void {
    this.isLoadingUsers.set(true);
    this.errorMessage.set('');

    this.addressService
      .getUsers()
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.isLoadingUsers.set(false))
      )
      .subscribe({
        next: (userList) => {
          this.users.set(userList);
          if (userList.length > 0) {
            const initialUserId = userList[0]._id;
            this.selectedUserId.set(initialUserId);
            this.loadAddressesForUser(initialUserId);
          } else {
            this.selectedUserId.set('');
            this.addresses.set([]);
            this.selectedAddress.set(null);
            this.addressSelected.emit(null);
          }
        },
        error: (err: Error) => {
          this.errorMessage.set(err.message);
        },
      });
  }

  onUserChange(event: Event): void {
    const userId = (event.target as HTMLSelectElement).value;
    this.selectedUserId.set(userId);
    this.clearMessages();

    if (!userId) {
      this.addresses.set([]);
      this.selectedAddress.set(null);
      this.addressSelected.emit(null);
      return;
    }

    this.loadAddressesForUser(userId);
  }

  loadAddressesForUser(userId: string): void {
    this.isLoadingAddresses.set(true);
    this.errorMessage.set('');

    this.addressService
      .getAddressesByUser(userId)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.isLoadingAddresses.set(false))
      )
      .subscribe({
        next: (data) => {
          this.addresses.set(data);
          const defaultAddr = data.find((addr) => addr.isDefault) || data[0] || null;
          this.selectedAddress.set(defaultAddr);
          this.addressSelected.emit(defaultAddr);
        },
        error: (err: Error) => {
          this.addresses.set([]);
          this.selectedAddress.set(null);
          this.errorMessage.set(err.message);
        },
      });
  }

  onSelectDefaultAddress(address: Address): void {
    const userId = this.selectedUserId();
    if (!userId || this.isUpdatingDefault()) {
      return;
    }

    if (address.isDefault) {
      this.selectedAddress.set(address);
      this.addressSelected.emit(address);
      return;
    }

    this.isUpdatingDefault.set(true);
    this.clearMessages();

    this.addressService
      .setDefaultAddress(address._id, userId)
      .pipe(
        takeUntil(this.destroy$),
        finalize(() => this.isUpdatingDefault.set(false))
      )
      .subscribe({
        next: () => {
          this.showSuccess('Đã cập nhật địa chỉ mặc định.');
          this.loadAddressesForUser(userId);
        },
        error: (err: Error) => {
          this.errorMessage.set(err.message);
        },
      });
  }

  trackByUserId(_index: number, user: UserOption): string {
    return user._id;
  }

  trackByAddressId(_index: number, item: Address): string {
    return item._id;
  }

  private clearMessages(): void {
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  private showSuccess(message: string): void {
    if (this.successTimer) {
      clearTimeout(this.successTimer);
    }
    this.successMessage.set(message);
    this.successTimer = setTimeout(() => {
      if (this.successMessage() === message) {
        this.successMessage.set('');
      }
    }, 3000);
  }
}
