import { User, AuthState } from '@/types';

const USERS_KEY = 'payment_app_users';
const CURRENT_USER_KEY = 'payment_app_current_user';

interface LegacyUser {
  id: string;
  email: string;
  name: string;
  phone?: string;
  coinBalance?: number;
  cashBalance?: number;
  createdAt?: string;
}

export const authService = {
  // Get all users from localStorage
  getUsers(): User[] {
    const users = localStorage.getItem(USERS_KEY);
    return users ? JSON.parse(users) : [];
  },

  // Save users to localStorage
  saveUsers(users: User[]): void {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  // Migrate user to new format if needed
  migrateUser(user: LegacyUser): User {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      coinBalance: user.coinBalance || 1000,
      cashBalance: user.cashBalance !== undefined ? user.cashBalance : 100, // Add default cash balance
      createdAt: user.createdAt || new Date().toISOString()
    };
  },

  // Register new user
  register(email: string, name: string, phone?: string): User {
    const users = this.getUsers();
    
    // Check if user already exists
    if (users.find(u => u.email === email)) {
      throw new Error('User already exists with this email');
    }

    const newUser: User = {
      id: Date.now().toString(),
      email,
      name,
      phone,
      coinBalance: 1000, // Starting balance of 1000 coins
      cashBalance: 100, // Starting balance of $100 cash
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    this.saveUsers(users);
    this.setCurrentUser(newUser);
    
    return newUser;
  },

  // Login user
  login(email: string): User {
    const users = this.getUsers();
    const foundUser = users.find(u => u.email === email);
    
    if (!foundUser) {
      throw new Error('User not found');
    }

    // Migrate user to new format if needed
    const user = this.migrateUser(foundUser);
    
    // Update the user in storage if migration occurred
    if (user.cashBalance !== foundUser.cashBalance) {
      const userIndex = users.findIndex(u => u.email === email);
      if (userIndex !== -1) {
        users[userIndex] = user;
        this.saveUsers(users);
      }
    }

    this.setCurrentUser(user);
    return user;
  },

  // Set current user
  setCurrentUser(user: User): void {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
  },

  // Get current user
  getCurrentUser(): User | null {
    const userData = localStorage.getItem(CURRENT_USER_KEY);
    if (!userData) return null;
    
    const user = JSON.parse(userData);
    // Migrate user to new format if needed
    return this.migrateUser(user);
  },

  // Logout
  logout(): void {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  // Update user balance
  updateUserBalance(userId: string, newCoinBalance: number, newCashBalance?: number): void {
    const users = this.getUsers();
    const userIndex = users.findIndex(u => u.id === userId);
    
    if (userIndex !== -1) {
      const user = this.migrateUser(users[userIndex]);
      user.coinBalance = newCoinBalance;
      if (newCashBalance !== undefined) {
        user.cashBalance = newCashBalance;
      }
      users[userIndex] = user;
      this.saveUsers(users);
      
      // Update current user if it's the same user
      const currentUser = this.getCurrentUser();
      if (currentUser && currentUser.id === userId) {
        currentUser.coinBalance = newCoinBalance;
        if (newCashBalance !== undefined) {
          currentUser.cashBalance = newCashBalance;
        }
        this.setCurrentUser(currentUser);
      }
    }
  },

  // Get user by email
  getUserByEmail(email: string): User | null {
    const users = this.getUsers();
    const foundUser = users.find(u => u.email === email);
    return foundUser ? this.migrateUser(foundUser) : null;
  }
};