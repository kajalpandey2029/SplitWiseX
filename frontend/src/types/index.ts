export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url?: string | null;
  currency: string;
  theme: 'light' | 'dark' | 'system';
  date_format: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export type GroupCategory = 'Trip' | 'Roommates' | 'Hostel' | 'Family' | 'Friends' | 'Event' | 'Other';

export interface GroupMember {
  id: number;
  user_id: number;
  name: string;
  email: string;
  avatar_url?: string | null;
  role: 'admin' | 'member';
  joined_at: string;
}

export interface Group {
  id: number;
  name: string;
  description?: string | null;
  category: GroupCategory;
  avatar_url?: string | null;
  invite_code: string;
  created_by: number;
  created_at: string;
  member_count: number;
  total_expenses: number;
  your_balance: number;
  members: GroupMember[];
}

export type ExpenseCategory =
  | 'Food'
  | 'Groceries'
  | 'Travel'
  | 'Transport'
  | 'Accommodation'
  | 'Shopping'
  | 'Entertainment'
  | 'Utilities'
  | 'Rent'
  | 'Healthcare'
  | 'Education'
  | 'Other';

export type SplitMethod = 'equal' | 'custom' | 'percentage' | 'shares' | 'itemized';

export interface ExpenseParticipant {
  id: number;
  user_id: number;
  user_name: string;
  user_email: string;
  share_amount: number;
  share_percentage?: number | null;
  share_units?: number | null;
}

export interface ExpenseItem {
  id?: number;
  name: string;
  unit_price: number;
  quantity: number;
  tax: number;
  discount: number;
  assigned_user_ids: number[];
}

export interface Expense {
  id: number;
  group_id?: number | null;
  group_name?: string | null;
  title: string;
  description?: string | null;
  notes?: string | null;
  category: ExpenseCategory;
  amount: number;
  currency: string;
  paid_by: number;
  payer_name: string;
  created_by: number;
  split_method: SplitMethod;
  expense_date: string;
  receipt_id?: number | null;
  created_at: string;
  updated_at: string;
  participants: ExpenseParticipant[];
  items: ExpenseItem[];
}

export interface PaginatedExpenses {
  items: Expense[];
  total: number;
  page: number;
  page_size: number;
}

export interface MemberBalance {
  user_id: number;
  name: string;
  email: string;
  total_paid: number;
  total_share: number;
  net_balance: number;
}

export interface SuggestedTransfer {
  from_user_id: number;
  from_user_name: string;
  to_user_id: number;
  to_user_name: string;
  amount: number;
}

export interface GroupBalances {
  group_id: number;
  group_name: string;
  currency: string;
  balances: MemberBalance[];
  suggested_settlements: SuggestedTransfer[];
  is_settled: boolean;
}

export type PaymentMethod = 'Cash' | 'UPI' | 'Bank Transfer' | 'Other';
export type SettlementStatus = 'pending' | 'completed' | 'cancelled';

export interface Settlement {
  id: number;
  group_id: number;
  group_name: string;
  payer_id: number;
  payer_name: string;
  receiver_id: number;
  receiver_name: string;
  amount: number;
  currency: string;
  status: SettlementStatus;
  payment_method: PaymentMethod;
  notes?: string | null;
  created_by: number;
  confirmed_by?: number | null;
  settled_at?: string | null;
  created_at: string;
}

export interface ExtractedReceiptData {
  merchant?: string | null;
  receipt_date?: string | null;
  total_amount?: number | null;
  tax_amount?: number | null;
  suggested_category: ExpenseCategory;
  confidence_note: string;
  line_items: Array<{
    name: string;
    quantity: number;
    unit_price: number;
    total_price: number;
  }>;
}

export interface Receipt {
  id: number;
  user_id: number;
  original_filename: string;
  content_type: string;
  file_size: number;
  raw_ocr_text?: string | null;
  extracted_data?: ExtractedReceiptData | null;
  ocr_status: string;
  created_at: string;
}

export interface AnalyticsOverview {
  total_expenses_this_month: number;
  total_paid_by_user: number;
  total_owed_to_user: number;
  total_user_owes: number;
  net_balance: number;
  average_expense: number;
  total_transactions: number;
  personal_spending: number;
  shared_spending: number;
  top_category: string;
  currency: string;
}

export interface CategorySpend {
  category: string;
  amount: number;
  count: number;
  percentage: number;
}

export interface TrendPoint {
  period: string;
  total_spent: number;
  personal_spent: number;
  shared_spent: number;
  transaction_count: number;
}

export interface GroupSpend {
  group_id: number;
  group_name: string;
  total_spent: number;
  your_share: number;
  transaction_count: number;
}

export interface NotificationItem {
  id: number;
  type: string;
  title: string;
  message: string;
  entity_type?: string | null;
  entity_id?: number | null;
  is_read: boolean;
  created_at: string;
}
