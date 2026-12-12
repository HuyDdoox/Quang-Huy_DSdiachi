import { Routes } from '@angular/router';
import { AddressManagerComponent } from './components/address-manager/address-manager.component';

export const routes: Routes = [
  { path: '', redirectTo: 'addresses', pathMatch: 'full' },
  { path: 'addresses', component: AddressManagerComponent },
  { path: '**', redirectTo: 'addresses' },
];
