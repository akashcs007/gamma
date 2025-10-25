import { MoneyTransfer, CoinConversion, TransferFormData, User } from '@/types';
import { authService } from './auth';

const TRANSFERS_KEY = 'payment_app_transfers';
const CONVERSIONS_KEY = 'payment_app_conversions';

export const transferService = {
  // Get all transfers
  getTransfers(): MoneyTransfer[] {
    const transfers = localStorage.getItem(TRANSFERS_KEY);
    return transfers ? JSON.parse(transfers) : [];
  },

  // Save transfers
  saveTransfers(transfers: MoneyTransfer[]): void {
    localStorage.setItem(TRANSFERS_KEY, JSON.stringify(transfers));
  },

  // Create money transfer
  createTransfer(fromUser: User, formData: TransferFormData): MoneyTransfer {
    const transfers = this.getTransfers();
    
    // Check if sender has sufficient balance
    const requiredBalance = formData.currency === 'coins' ? fromUser.coinBalance : fromUser.cashBalance;
    if (requiredBalance < formData.amount) {
      throw new Error(`Insufficient ${formData.currency} balance`);
    }

    // Find recipient by email
    const recipient = authService.getUserByEmail(formData.email);
    if (!recipient) {
      throw new Error('Recipient not found with this email');
    }

    if (recipient.id === fromUser.id) {
      throw new Error('Cannot transfer to yourself');
    }

    const newTransfer: MoneyTransfer = {
      id: Date.now().toString(),
      fromUserId: fromUser.id,
      toUserId: recipient.id,
      fromUserEmail: fromUser.email,
      toUserEmail: recipient.email,
      amount: formData.amount,
      currency: formData.currency,
      description: formData.description,
      status: 'completed',
      createdAt: new Date().toISOString()
    };

    // Process the transfer immediately
    if (formData.currency === 'coins') {
      // Deduct from sender's coins
      authService.updateUserBalance(fromUser.id, fromUser.coinBalance - formData.amount, fromUser.cashBalance);
      // Add to recipient's coins
      authService.updateUserBalance(recipient.id, recipient.coinBalance + formData.amount, recipient.cashBalance);
    } else {
      // Deduct from sender's cash
      authService.updateUserBalance(fromUser.id, fromUser.coinBalance, fromUser.cashBalance - formData.amount);
      // Add to recipient's cash
      authService.updateUserBalance(recipient.id, recipient.coinBalance, recipient.cashBalance + formData.amount);
    }

    transfers.push(newTransfer);
    this.saveTransfers(transfers);

    return newTransfer;
  },

  // Get transfers for a user
  getUserTransfers(userId: string): MoneyTransfer[] {
    const transfers = this.getTransfers();
    return transfers.filter(t => t.fromUserId === userId || t.toUserId === userId);
  }
};

export const conversionService = {
  // Exchange rate: 1 coin = $1 USD
  EXCHANGE_RATE: 1,

  // Get all conversions
  getConversions(): CoinConversion[] {
    const conversions = localStorage.getItem(CONVERSIONS_KEY);
    return conversions ? JSON.parse(conversions) : [];
  },

  // Save conversions
  saveConversions(conversions: CoinConversion[]): void {
    localStorage.setItem(CONVERSIONS_KEY, JSON.stringify(conversions));
  },

  // Convert coins to cash
  convertCoinsToMoney(user: User, coinAmount: number): CoinConversion {
    if (coinAmount <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    if (user.coinBalance < coinAmount) {
      throw new Error('Insufficient coin balance');
    }

    const conversions = this.getConversions();
    const cashAmount = coinAmount * this.EXCHANGE_RATE;

    const newConversion: CoinConversion = {
      id: Date.now().toString(),
      userId: user.id,
      type: 'coins_to_cash',
      amount: coinAmount,
      convertedAmount: cashAmount,
      exchangeRate: this.EXCHANGE_RATE,
      status: 'completed',
      createdAt: new Date().toISOString()
    };

    // Process the conversion
    authService.updateUserBalance(
      user.id, 
      user.coinBalance - coinAmount, 
      user.cashBalance + cashAmount
    );

    conversions.push(newConversion);
    this.saveConversions(conversions);

    return newConversion;
  },

  // Convert cash to coins
  convertMoneyToCoins(user: User, cashAmount: number): CoinConversion {
    if (cashAmount <= 0) {
      throw new Error('Amount must be greater than 0');
    }

    if (user.cashBalance < cashAmount) {
      throw new Error('Insufficient cash balance');
    }

    const conversions = this.getConversions();
    const coinAmount = cashAmount / this.EXCHANGE_RATE;

    const newConversion: CoinConversion = {
      id: Date.now().toString(),
      userId: user.id,
      type: 'cash_to_coins',
      amount: cashAmount,
      convertedAmount: coinAmount,
      exchangeRate: this.EXCHANGE_RATE,
      status: 'completed',
      createdAt: new Date().toISOString()
    };

    // Process the conversion
    authService.updateUserBalance(
      user.id, 
      user.coinBalance + coinAmount, 
      user.cashBalance - cashAmount
    );

    conversions.push(newConversion);
    this.saveConversions(conversions);

    return newConversion;
  },

  // Get conversions for a user
  getUserConversions(userId: string): CoinConversion[] {
    const conversions = this.getConversions();
    return conversions.filter(c => c.userId === userId);
  }
};