import { Injectable, computed, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, map, tap } from 'rxjs/operators';
import { AUTH_TOKEN_KEY } from '../interceptors/auth.interceptor';
import {
  ApiResponse,
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from '../models/address.model';

const CURRENT_USER_KEY = 'current_user';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly apiUrl = 'http://localhost:3000/api/auth';

  readonly currentUser = signal<AuthUser | null>(this.readStoredUser());
  readonly isLoggedIn = computed(() => Boolean(this.currentUser() && this.getToken()));

  constructor(private readonly http: HttpClient) {}

  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/register`, payload).pipe(
      map((res) => res.data),
      tap((data) => this.persistSession(data)),
      catchError(this.handleError)
    );
  }

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http.post<ApiResponse<AuthResponse>>(`${this.apiUrl}/login`, payload).pipe(
      map((res) => res.data),
      tap((data) => this.persistSession(data)),
      catchError(this.handleError)
    );
  }

  logout(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(AUTH_TOKEN_KEY);
      localStorage.removeItem(CURRENT_USER_KEY);
    }
    this.currentUser.set(null);
  }

  getToken(): string | null {
    return typeof localStorage !== 'undefined' ? localStorage.getItem(AUTH_TOKEN_KEY) : null;
  }

  private persistSession(data: AuthResponse): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUTH_TOKEN_KEY, data.token);
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(data.user));
    }
    this.currentUser.set(data.user);
  }

  private readStoredUser(): AuthUser | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (!raw) {
      return null;
    }
    try {
      return JSON.parse(raw) as AuthUser;
    } catch {
      return null;
    }
  }

  private handleError(error: HttpErrorResponse): Observable<never> {
    let message = 'Đã xảy ra lỗi xác thực. Vui lòng thử lại!';
    if (error.error instanceof ErrorEvent) {
      message = `Lỗi kết nối: ${error.error.message}`;
    } else if (error.error?.message) {
      message = error.error.message;
    } else if (error.status === 0) {
      message = 'Không thể kết nối đến Backend (http://localhost:3000).';
    } else {
      message = `Lỗi máy chủ (${error.status}): ${error.statusText}`;
    }
    return throwError(() => new Error(message));
  }
}
