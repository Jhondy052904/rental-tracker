// ==========================================
// Database Enums
// ==========================================
export type ItemCategory = 'digicam' | 'phone';
export type ItemStatus = 'available' | 'maintenance' | 'retired';
export type RentalStatus = 'reserved' | 'active' | 'returned' | 'overdue' | 'cancelled';
export type NotificationType = 'upcoming_return' | 'overdue';

// ==========================================
// Table Row Types
// ==========================================
export type Item = {
  id: string;
  name: string;
  brand: string;
  model: string;
  category: ItemCategory;
  serial_number: string | null;
  daily_rate: number;
  deposit_amount: number;
  status: ItemStatus;
  image_url: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Renter = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string;
  address: string | null;
  id_type: string | null;
  id_number: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Rental = {
  id: string;
  item_id: string;
  renter_id: string;
  start_date: string;
  end_date: string;
  actual_return_date: string | null;
  daily_rate: number;
  total_amount: number;
  deposit_paid: number;
  status: RentalStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type Notification = {
  id: string;
  rental_id: string;
  type: NotificationType;
  message: string;
  is_read: boolean;
  sent_at: string;
  created_at: string;
};

// ==========================================
// Insert & Update Types
// ==========================================
export type ItemInsert = {
  id?: string;
  name: string;
  brand: string;
  model: string;
  category: ItemCategory;
  serial_number?: string | null;
  daily_rate: number;
  deposit_amount?: number;
  status?: ItemStatus;
  image_url?: string | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ItemUpdate = Partial<ItemInsert>;

export type RenterInsert = {
  id?: string;
  full_name: string;
  email?: string | null;
  phone: string;
  address?: string | null;
  id_type?: string | null;
  id_number?: string | null;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type RenterUpdate = Partial<RenterInsert>;

export type RentalInsert = {
  id?: string;
  item_id: string;
  renter_id: string;
  start_date: string;
  end_date: string;
  actual_return_date?: string | null;
  daily_rate: number;
  total_amount: number;
  deposit_paid?: number;
  status?: RentalStatus;
  notes?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type RentalUpdate = Partial<RentalInsert>;

export type NotificationInsert = {
  id?: string;
  rental_id: string;
  type: NotificationType;
  message: string;
  is_read?: boolean;
  sent_at?: string;
  created_at?: string;
};

export type NotificationUpdate = Partial<NotificationInsert>;

// ==========================================
// Supabase Database Schema Type
// ==========================================
export type Database = {
  public: {
    Tables: {
      items: {
        Row: Item;
        Insert: ItemInsert;
        Update: ItemUpdate;
        Relationships: [];
      };
      renters: {
        Row: Renter;
        Insert: RenterInsert;
        Update: RenterUpdate;
        Relationships: [];
      };
      rentals: {
        Row: Rental;
        Insert: RentalInsert;
        Update: RentalUpdate;
        Relationships: [
          {
            foreignKeyName: 'rentals_item_id_fkey';
            columns: ['item_id'];
            isOneToOne: false;
            referencedRelation: 'items';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'rentals_renter_id_fkey';
            columns: ['renter_id'];
            isOneToOne: false;
            referencedRelation: 'renters';
            referencedColumns: ['id'];
          }
        ];
      };
      notifications: {
        Row: Notification;
        Insert: NotificationInsert;
        Update: NotificationUpdate;
        Relationships: [
          {
            foreignKeyName: 'notifications_rental_id_fkey';
            columns: ['rental_id'];
            isOneToOne: false;
            referencedRelation: 'rentals';
            referencedColumns: ['id'];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      process_rental_notifications: {
        Args: Record<string, never>;
        Returns: undefined;
      };
    };
    Enums: {
      item_category: ItemCategory;
      item_status: ItemStatus;
      rental_status: RentalStatus;
      notification_type: NotificationType;
    };
    CompositeTypes: Record<string, never>;
  };
};
