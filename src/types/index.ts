/* src/types/index.ts */

export interface Child {
    id: string;
    parent_id: string | null;
    first_name: string;
    middle_name: string | null;
    last_name: string;
    dob: string;
    sex: string;
    registered_by: string;
    created_at: string;
    province: string;
    district: string;
    sector: string;
    cell: string | null;
    village: string;
    national_id?: string | null;
    phone_number?: string | null;
    email?: string | null;
    updated_at?: string | null;
    full_name?: string;
}

export interface Parent {
    id: string;
    full_name: string;
    email?: string;
    phone_number?: string;
    province?: string;
    district?: string;
    sector?: string;
    cell?: string;
    village?: string;
    national_id?: string;
    status?: string;
    created_at: string;
    updated_at?: string;
}

export interface Advisor {
    id: string;
    full_name: string;
    email: string;
    sector: string;
    district: string;
    village?: string;
    phone?: string;
    province?: string;
    created_at: string;
    updated_at?: string;
}

export interface UserProfile {
    id: string;
    email: string;
    full_name: string;
    role: 'admin' | 'advisor' | 'parent';
    phone?: string;
    village?: string;
    sector?: string;
    district?: string;
    province?: string;
    created_at: string;
    updated_at?: string;
}

export interface Measurement {
    id: string;
    child_id: string;
    weight?: number;
    height?: number;
    status: string;
    recorded_at: string;
    notes?: string;
}

export interface ChildWithDetails extends Child {
    profiles?: {
        full_name: string;
        email?: string;
        phone_number?: string;
    };
    measurements?: Measurement[];
    parent_name?: string;
    parent_phone?: string;
    parent_email?: string;
}