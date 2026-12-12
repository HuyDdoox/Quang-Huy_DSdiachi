export interface UserOption {
  _id: string;
  fullName: string;
  email: string;
  createdAt?: string;
}

export interface Address {
  _id: string;
  userId: string;
  fullName: string;
  phone: string;
  detailAddress: string;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface AddressPayload {
  fullName: string;
  phone: string;
  detailAddress: string;
  isDefault: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: string[];
}

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}
