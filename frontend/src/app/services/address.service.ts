import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { Address, ApiResponse, UserOption } from '../models/address.model';

@Injectable({
  providedIn: 'root',
})
export class AddressService {
  private readonly usersApiUrl = 'http://localhost:3001/api/users';
  private readonly addressesApiUrl = 'http://localhost:3001/api/addresses';

  constructor(private readonly http: HttpClient) {}

  getUsers(): Observable<UserOption[]> {
    return this.http.get<ApiResponse<UserOption[]>>(this.usersApiUrl).pipe(
      map((res) => res.data ?? []),
      catchError(this.handleError)
    );
  }

  getAddressesByUser(userId: string): Observable<Address[]> {
    const url = `${this.addressesApiUrl}?userId=${encodeURIComponent(userId)}`;
    return this.http.get<ApiResponse<Address[]>>(url).pipe(
      map((res) => res.data ?? []),
      catchError(this.handleError)
    );
  }

  setDefaultAddress(addressId: string, userId: string): Observable<Address> {
    const url = `${this.addressesApiUrl}/${addressId}/default?userId=${encodeURIComponent(userId)}`;
    return this.http.patch<ApiResponse<Address>>(url, {}).pipe(
      map((res) => res.data),
      catchError(this.handleError)
    );
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let errorMessage = 'Đã xảy ra lỗi không xác định. Vui lòng thử lại!';

    if (error.error instanceof ErrorEvent) {
      errorMessage = `Lỗi kết nối: ${error.error.message}`;
    } else if (error.error?.message) {
      errorMessage = error.error.message;
    } else if (error.status === 0) {
      errorMessage = 'Không thể kết nối đến máy chủ Backend (http://localhost:3001).';
    } else {
      errorMessage = `Lỗi máy chủ (${error.status}): ${error.statusText}`;
    }

    return throwError(() => new Error(errorMessage));
  }
}
