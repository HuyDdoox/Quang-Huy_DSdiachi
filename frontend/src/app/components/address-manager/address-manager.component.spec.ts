import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { Address, UserOption } from '../../models/address.model';
import { AddressService } from '../../services/address.service';
import { AddressManagerComponent } from './address-manager.component';

describe('AddressManagerComponent', () => {
  const mockUsers: UserOption[] = [
    { _id: 'user-1', fullName: 'Vỹ An', email: 'maithivyan@gmail.com' },
    { _id: 'user-2', fullName: 'Nguyễn Văn Demo', email: 'demo@example.com' },
  ];

  const user1Addresses: Address[] = [
    {
      _id: 'addr-1',
      userId: 'user-1',
      fullName: 'An',
      phone: '0947852369',
      detailAddress: 'Cành cây, cành lá',
      isDefault: true,
    },
    {
      _id: 'addr-2',
      userId: 'user-1',
      fullName: 'Tuấn',
      phone: '0784286411',
      detailAddress: 'Cánh sen, cành đào',
      isDefault: false,
    },
  ];

  const user2Addresses: Address[] = [
    {
      _id: 'addr-3',
      userId: 'user-2',
      fullName: 'Nguyễn Văn A',
      phone: '0912345678',
      detailAddress: '123 Lê Lợi, Quận 1, TP.HCM',
      isDefault: true,
    },
  ];

  const addressServiceMock = {
    getUsers: vi.fn(),
    getAddressesByUser: vi.fn(),
    setDefaultAddress: vi.fn(),
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    addressServiceMock.getUsers.mockReturnValue(of(mockUsers));
    addressServiceMock.getAddressesByUser.mockImplementation((userId: string) =>
      of(userId === 'user-2' ? user2Addresses : user1Addresses)
    );
    addressServiceMock.setDefaultAddress.mockReturnValue(
      of({ ...user1Addresses[1], isDefault: true })
    );

    await TestBed.configureTestingModule({
      imports: [AddressManagerComponent],
      providers: [{ provide: AddressService, useValue: addressServiceMock }],
    }).compileComponents();
  });

  it('loads users in the select box and displays addresses of the first user with default checkmark', async () => {
    const fixture = TestBed.createComponent(AddressManagerComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const component = fixture.componentInstance;
    expect(addressServiceMock.getUsers).toHaveBeenCalledTimes(1);
    expect(addressServiceMock.getAddressesByUser).toHaveBeenCalledWith('user-1');
    expect(component.selectedUserId()).toBe('user-1');
    expect(component.addresses().length).toBe(2);

    const el = fixture.nativeElement as HTMLElement;
    const options = el.querySelectorAll('select#userSelect option');
    expect(options.length).toBe(2);
    expect(el.querySelector('.active-check')?.textContent).toContain('✓');
  });

  it('loads addresses for the newly selected user when dropdown changes', async () => {
    const fixture = TestBed.createComponent(AddressManagerComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const select = el.querySelector('select#userSelect') as HTMLSelectElement;
    select.value = 'user-2';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(addressServiceMock.getAddressesByUser).toHaveBeenCalledWith('user-2');
    expect(el.textContent).toContain('Nguyễn Văn A');
    expect(el.textContent).toContain('123 Lê Lợi, Quận 1, TP.HCM');
  });

  it('calls setDefaultAddress with selected userId when clicking a non-default address', () => {
    const fixture = TestBed.createComponent(AddressManagerComponent);
    fixture.detectChanges();

    const component = fixture.componentInstance;
    component.onSelectDefaultAddress(user1Addresses[1]);

    expect(addressServiceMock.setDefaultAddress).toHaveBeenCalledWith('addr-2', 'user-1');
  });

  it('renders no CRUD form or Edit/Delete buttons on Frontend', async () => {
    const fixture = TestBed.createComponent(AddressManagerComponent);
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('form')).toBeNull();
    expect(el.querySelectorAll('button').length).toBe(0);
  });
});
