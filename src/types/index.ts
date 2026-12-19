export type Profile = {
  id: number;
  name: string;
};

export type Medicine = {
  id: number;
  profile_id: number;
  name: string;
  dose: string;
  stock: number;
  low_stock_threshold: number;
  expiry_date: string | null; // 'YYYY-MM-DD'
  notes: string | null;
};

export type Schedule = {
  id: number;
  medicine_id: number;
  time: string; // 'HH:mm'
  days_of_week: string; // '1,2,3,4,5,6,7' (1 = Monday)
  notification_id: string | null;
};

export type DoseStatus = "taken" | "skipped" | "missed";

export type DoseLog = {
  id: number;
  medicine_id: number;
  scheduled_at: string; // ISO date-time
  status: DoseStatus;
};
