import { Transaction } from '@/types';
import { authService } from './auth';

class TransactionService {
  private readonly STORAGE_KEY = 'paySecure_transactions';

  private getTransactions(): Transaction[] {
    const stored = localStorage.getItem(this.STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  }

  private saveTransactions(transactions: Transaction[]): void {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(transactions));
  }

  private generateId(): string {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  async createTransaction(sellerEmail: string, amount: number, productDescription: string): Promise<Transaction> {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }

    if (amount > (currentUser.coinBalance || 0)) {
      throw new Error('Insufficient coin balance');
    }

    // Check if seller exists (for demo purposes, we'll assume they exist)
    const transactions = this.getTransactions();
    
    const transaction: Transaction = {
      id: this.generateId(),
      buyerId: currentUser.id,
      sellerId: 'seller_' + sellerEmail.replace('@', '_').replace('.', '_'),
      buyerEmail: currentUser.email,
      sellerEmail: sellerEmail,
      amount: amount,
      productDescription: productDescription,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    transactions.push(transaction);
    this.saveTransactions(transactions);

    // Deduct coins from buyer (held in escrow)
    const newCoinBalance = (currentUser.coinBalance || 0) - amount;
    authService.updateUserBalance(currentUser.id, newCoinBalance, currentUser.cashBalance || 0);

    return transaction;
  }

  async handleSellerResponse(transactionId: string, action: 'accept' | 'reject' | 'fulfill' | 'cannot_fulfill'): Promise<void> {
    const transactions = this.getTransactions();
    const transaction = transactions.find(t => t.id === transactionId);
    
    if (!transaction) {
      throw new Error('Transaction not found');
    }

    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }

    // For demo purposes, allow any user to act as seller
    // In real app, check if currentUser.email === transaction.sellerEmail

    switch (action) {
      case 'accept':
        if (transaction.status !== 'pending') {
          throw new Error('Transaction cannot be accepted in current state');
        }
        transaction.status = 'accepted';
        break;

      case 'reject':
        if (transaction.status !== 'pending') {
          throw new Error('Transaction cannot be rejected in current state');
        }
        transaction.status = 'rejected';
        // Refund coins to buyer
        this.refundToBuyer(transaction);
        break;

      case 'fulfill':
        if (transaction.status !== 'accepted') {
          throw new Error('Transaction must be accepted first');
        }
        transaction.status = 'fulfilled';
        break;

      case 'cannot_fulfill':
        if (transaction.status !== 'accepted') {
          throw new Error('Transaction must be accepted first');
        }
        transaction.status = 'cancelled';
        // Refund coins to buyer
        this.refundToBuyer(transaction);
        break;
    }

    transaction.updatedAt = new Date().toISOString();
    this.saveTransactions(transactions);
  }

  async handleBuyerResponse(transactionId: string, action: 'received' | 'not_received'): Promise<void> {
    const transactions = this.getTransactions();
    const transaction = transactions.find(t => t.id === transactionId);
    
    if (!transaction) {
      throw new Error('Transaction not found');
    }

    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      throw new Error('User not authenticated');
    }

    // For demo purposes, allow any user to act as buyer
    // In real app, check if currentUser.id === transaction.buyerId

    switch (action) {
      case 'received':
        if (transaction.status !== 'fulfilled') {
          throw new Error('Product must be marked as sent first');
        }
        transaction.status = 'completed';
        // Transfer coins to seller (for demo, we'll just mark as completed)
        // In real app: add coins to seller's balance
        break;

      case 'not_received':
        if (transaction.status !== 'fulfilled') {
          throw new Error('Product must be marked as sent first');
        }
        transaction.status = 'disputed';
        break;
    }

    transaction.updatedAt = new Date().toISOString();
    this.saveTransactions(transactions);
  }

  async handleDisputeResponse(transactionId: string, action: 'product_returned' | 'product_not_returned' | 'confirm_return' | 'deny_return'): Promise<void> {
    const transactions = this.getTransactions();
    const transaction = transactions.find(t => t.id === transactionId);
    
    if (!transaction) {
      throw new Error('Transaction not found');
    }

    if (transaction.status !== 'disputed') {
      throw new Error('Transaction must be in disputed state');
    }

    switch (action) {
      case 'product_returned':
        // Buyer initiates return
        transaction.status = 'disputed'; // Keep in disputed state, waiting for seller confirmation
        break;

      case 'confirm_return':
        // Seller confirms receiving returned product
        transaction.status = 'refunded';
        this.refundToBuyer(transaction);
        break;

      case 'deny_return':
      case 'product_not_returned':
        // Seller denies receiving return OR claims product not returned
        transaction.status = 'query_raised';
        break;
    }

    transaction.updatedAt = new Date().toISOString();
    this.saveTransactions(transactions);
  }

  private refundToBuyer(transaction: Transaction): void {
    // For demo purposes, find any user and add coins back
    // In real app, this would refund to the actual buyer
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      const newCoinBalance = (currentUser.coinBalance || 0) + transaction.amount;
      authService.updateUserBalance(currentUser.id, newCoinBalance, currentUser.cashBalance || 0);
    }
  }

  getUserTransactions(): Transaction[] {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      return [];
    }

    const transactions = this.getTransactions();
    // Return transactions where user is either buyer or seller
    return transactions.filter(t => 
      t.buyerId === currentUser.id || 
      t.buyerEmail === currentUser.email ||
      t.sellerEmail === currentUser.email
    );
  }

  getTransactionById(id: string): Transaction | null {
    const transactions = this.getTransactions();
    return transactions.find(t => t.id === id) || null;
  }

  // Legacy method for backward compatibility
  async respondToPayment(transactionId: string, response: 'accept' | 'reject'): Promise<void> {
    return this.handleSellerResponse(transactionId, response);
  }
}

export const transactionService = new TransactionService();