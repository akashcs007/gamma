export interface User {
  id: string;
  email: string;
  name: string;
  coinBalance: number;
  cashBalance: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  buyerId: string;
  sellerId: string;
  buyerEmail: string;
  sellerEmail: string;
  amount: number;
  productDescription: string;
  status: 'pending' | 'accepted' | 'rejected' | 'fulfilled' | 'completed' | 'cancelled' | 'refunded' | 'disputed' | 'query_raised';
  createdAt: string;
  updatedAt: string;
}

export interface Transfer {
  id: string;
  fromUserId: string;
  toUserId: string;
  fromUserEmail: string;
  toUserEmail: string;
  amount: number;
  currency: 'coins' | 'cash';
  description: string;
  status: 'pending' | 'completed' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface TransferFormData {
  email: string;
  amount: number;
  currency: 'coins' | 'cash';
  description: string;
}