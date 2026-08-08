export interface AdminDoctor {
  userId: string;
  doctorProfileId: string;
  fullName: string;
  email: string;
  role: string;
  phoneNumber: string | null;
  licenseNumber: string | null;
  specialization: string | null;
  isActive: boolean;
}

export interface AdminDoctorCreateRequest {
  fullName: string;
  email: string;
  password: string;
  phoneNumber: string | null;
  licenseNumber: string | null;
  specialization: string | null;
}

export interface AdminDoctorUpdateRequest {
  fullName: string;
  phoneNumber: string | null;
  licenseNumber: string | null;
  specialization: string | null;
  isActive: boolean;
}

export interface AdminDoctorQueryRequest {
  keyword?: string;
  page?: number;
  pageSize?: number;
}
