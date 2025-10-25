import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { authService } from '@/lib/auth';
import { transactionService } from '@/lib/transactions';
import { User, Transaction } from '@/types';


// Components
import AuthForm from '@/components/AuthForm';
import WalletCard from '@/components/WalletCard';
import BusinessPayment from '@/components/BusinessPayment';
import MoneyTransfer from '@/components/MoneyTransfer';
import CoinConverter from '@/components/CoinConverter';
import TransferMonitor from '@/components/TransferMonitor';
import TransactionHistory from '@/components/TransactionHistory';

// Icons
import { 
  ShoppingCart, 
  Send, 
  RefreshCw, 
  Clock, 
  LogOut,
  History,
  Eye,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';

type ActiveView = 'dashboard' | 'business-payment' | 'money-transfer' | 'coin-converter' | 'transfer-monitor' | 'transaction-history';

export default function Index() {
  const [user, setUser] = useState<User | null>(null);
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [recentTransactions, setRecentTransactions] = useState<Transaction[]>([]);
  const [pendingCount, setPendingCount] = useState(0);

  useEffect(() => {
    const currentUser = authService.getCurrentUser();
    if (currentUser) {
      setUser(currentUser);
      loadDashboardData(currentUser);
    }
  }, []);

  const loadDashboardData = (currentUser: User) => {
    // Load recent transactions
    const userTransactions = transactionService.getUserTransactions();
    setRecentTransactions(userTransactions.slice(0, 5).sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    ));

    // Count pending transactions that need user attention
    const pendingTransactions = userTransactions.filter(t => {
      const isBuyer = t.buyerId === currentUser.id;
      const isSeller = t.sellerId === currentUser.id || t.sellerEmail === currentUser.email;
      
      return (
        (t.status === 'pending' && isSeller) || // Seller needs to accept/reject
        (t.status === 'accepted' && isSeller) || // Seller needs to fulfill/cancel
        (t.status === 'fulfilled' && isBuyer) || // Buyer needs to confirm receipt
        (t.status === 'disputed' && (isBuyer || isSeller)) // Both parties can act on disputes
      );
    });
    setPendingCount(pendingTransactions.length);
  };

  const handleAuthSuccess = (authenticatedUser: User) => {
    setUser(authenticatedUser);
    loadDashboardData(authenticatedUser);
    toast.success(`Welcome back, ${authenticatedUser.name}!`);
  };

  const handleBalanceUpdate = () => {
    const updatedUser = authService.getCurrentUser();
    if (updatedUser) {
      setUser(updatedUser);
      loadDashboardData(updatedUser);
    }
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setActiveView('dashboard');
    toast.success('Logged out successfully');
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'pending': 
      case 'accepted': 
      case 'fulfilled': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'disputed': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'rejected': 
      case 'cancelled': 
      case 'refunded': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'accepted': return 'bg-blue-100 text-blue-800';
      case 'fulfilled': return 'bg-purple-100 text-purple-800';
      case 'disputed': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
        <AuthForm onAuthSuccess={handleAuthSuccess} />
      </div>
    );
  }

  if (activeView === 'business-payment') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
        <div className="max-w-4xl mx-auto">
          <BusinessPayment 
            onBalanceUpdate={handleBalanceUpdate}
            onBack={() => setActiveView('dashboard')}
          />
        </div>
      </div>
    );
  }

  if (activeView === 'money-transfer') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
        <div className="max-w-4xl mx-auto">
          <MoneyTransfer 
            onBalanceUpdate={handleBalanceUpdate}
            onBack={() => setActiveView('dashboard')}
          />
        </div>
      </div>
    );
  }

  if (activeView === 'coin-converter') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
        <div className="max-w-4xl mx-auto">
          <CoinConverter 
            onBalanceUpdate={handleBalanceUpdate}
            onBack={() => setActiveView('dashboard')}
          />
        </div>
      </div>
    );
  }

  if (activeView === 'transfer-monitor') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
        <div className="max-w-4xl mx-auto">
          <TransferMonitor 
            onBalanceUpdate={handleBalanceUpdate}
            onBack={() => setActiveView('dashboard')}
          />
        </div>
      </div>
    );
  }

  if (activeView === 'transaction-history') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
        <div className="max-w-6xl mx-auto">
          <TransactionHistory 
            onBack={() => setActiveView('dashboard')}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              PaySecure Dashboard
            </h1>
            <p className="text-muted-foreground">Welcome back, {user.name}</p>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout
          </Button>
        </div>

        {/* Wallet Overview */}
        <WalletCard user={user} />

        {/* Quick Actions */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Access your most used features
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              <Button 
                onClick={() => setActiveView('business-payment')}
                className="h-20 flex flex-col gap-2 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
              >
                <ShoppingCart className="h-6 w-6" />
                <span className="text-sm">Business Payment</span>
              </Button>
              
              <Button 
                onClick={() => setActiveView('money-transfer')}
                className="h-20 flex flex-col gap-2 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
              >
                <Send className="h-6 w-6" />
                <span className="text-sm">Money Transfer</span>
              </Button>
              
              <Button 
                onClick={() => setActiveView('coin-converter')}
                className="h-20 flex flex-col gap-2 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800"
              >
                <RefreshCw className="h-6 w-6" />
                <span className="text-sm">Currency Converter</span>
              </Button>
              
              <Button 
                onClick={() => setActiveView('transfer-monitor')}
                className="h-20 flex flex-col gap-2 bg-gradient-to-r from-orange-600 to-orange-700 hover:from-orange-700 hover:to-orange-800 relative"
              >
                <Clock className="h-6 w-6" />
                <span className="text-sm">Transfer Monitor</span>
                {pendingCount > 0 && (
                  <Badge className="absolute -top-2 -right-2 bg-red-500 text-white px-2 py-1 text-xs">
                    {pendingCount}
                  </Badge>
                )}
              </Button>

              <Button 
                onClick={() => setActiveView('transaction-history')}
                className="h-20 flex flex-col gap-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800"
              >
                <History className="h-6 w-6" />
                <span className="text-sm">Transaction History</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Recent Activity
                </CardTitle>
                <CardDescription>
                  Your latest transactions and activities
                </CardDescription>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setActiveView('transaction-history')}
              >
                <History className="h-4 w-4 mr-2" />
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {recentTransactions.length === 0 ? (
              <div className="text-center py-8">
                <History className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No recent transactions</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Start by creating a business payment or money transfer
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {recentTransactions.map((transaction) => {
                  const isBuyer = transaction.buyerId === user.id;
                  
                  return (
                    <div key={transaction.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(transaction.status)}
                        <div>
                          <p className="font-medium text-sm">{transaction.productDescription}</p>
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className={getStatusColor(transaction.status)}>
                              {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1).replace('_', ' ')}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {isBuyer ? 'to' : 'from'} {isBuyer ? transaction.sellerEmail : transaction.buyerEmail}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`font-semibold ${isBuyer ? 'text-red-600' : 'text-green-600'}`}>
                          {isBuyer ? '-' : '+'}{transaction.amount} coins
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(transaction.updatedAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notifications */}
        {pendingCount > 0 && (
          <Card className="bg-yellow-50 border-yellow-200">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-600" />
                <div className="flex-1">
                  <p className="font-medium text-yellow-800">
                    You have {pendingCount} transaction{pendingCount > 1 ? 's' : ''} requiring your attention
                  </p>
                  <p className="text-sm text-yellow-700">
                    Check your Transfer Monitor to respond to pending payments and confirmations
                  </p>
                </div>
                <Button 
                  size="sm" 
                  onClick={() => setActiveView('transfer-monitor')}
                  className="bg-yellow-600 hover:bg-yellow-700"
                >
                  View Now
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}