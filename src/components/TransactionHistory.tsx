import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { transactionService } from '@/lib/transactions';
import { authService } from '@/lib/auth';
import { Transaction } from '@/types';
import { 
  ArrowLeft, 
  History, 
  Search, 
  Filter, 
  Download,
  Clock, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Package,
  MessageSquare,
  Calendar,
  DollarSign
} from 'lucide-react';

interface TransactionHistoryProps {
  onBack: () => void;
}

export default function TransactionHistory({ onBack }: TransactionHistoryProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);

  useEffect(() => {
    loadTransactions();
  }, []);

  useEffect(() => {
    filterTransactions();
  }, [transactions, searchTerm, statusFilter, roleFilter]);

  const loadTransactions = () => {
    const userTransactions = transactionService.getUserTransactions();
    setTransactions(userTransactions.sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    ));
  };

  const filterTransactions = () => {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) return;

    let filtered = transactions;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(t => 
        t.productDescription.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.buyerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.sellerEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.id.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter(t => t.status === statusFilter);
    }

    // Filter by role
    if (roleFilter !== 'all') {
      if (roleFilter === 'buyer') {
        filtered = filtered.filter(t => t.buyerId === currentUser.id);
      } else if (roleFilter === 'seller') {
        filtered = filtered.filter(t => t.sellerId === currentUser.id || t.sellerEmail === currentUser.email);
      }
    }

    setFilteredTransactions(filtered);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'accepted': return <CheckCircle className="h-4 w-4 text-blue-500" />;
      case 'fulfilled': return <Package className="h-4 w-4 text-purple-500" />;
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'rejected': 
      case 'cancelled': 
      case 'refunded': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'disputed': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      case 'query_raised': return <MessageSquare className="h-4 w-4 text-red-600" />;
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
      case 'query_raised': return 'bg-red-100 text-red-900';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const exportTransactions = () => {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) return;

    const csvContent = [
      ['Date', 'Transaction ID', 'Type', 'Amount', 'Status', 'Description', 'Other Party'].join(','),
      ...filteredTransactions.map(t => {
        const isBuyer = t.buyerId === currentUser.id;
        return [
          new Date(t.createdAt).toLocaleDateString(),
          t.id,
          isBuyer ? 'Purchase' : 'Sale',
          `${t.amount} coins`,
          t.status,
          `"${t.productDescription}"`,
          isBuyer ? t.sellerEmail : t.buyerEmail
        ].join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transaction-history-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const currentUser = authService.getCurrentUser();

  // Safety check - if no user, show loading or redirect
  if (!currentUser) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Loading user data...</p>
        </div>
      </div>
    );
  }

  if (selectedTransaction) {
    return (
      <div className="space-y-6">
        {/* Back Button */}
        <Button 
          variant="ghost" 
          onClick={() => setSelectedTransaction(null)}
          className="mb-4 hover:bg-white/20"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to History
        </Button>

        {/* Transaction Details */}
        <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Transaction Details
            </CardTitle>
            <CardDescription>
              Complete information for transaction #{selectedTransaction.id}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Status and Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Status</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="outline" className={getStatusColor(selectedTransaction.status)}>
                      {getStatusIcon(selectedTransaction.status)}
                      {selectedTransaction.status.charAt(0).toUpperCase() + selectedTransaction.status.slice(1).replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Transaction ID</Label>
                  <p className="font-mono text-sm mt-1">{selectedTransaction.id}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Amount</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <DollarSign className="h-4 w-4 text-blue-600" />
                    <span className="font-semibold text-lg">{selectedTransaction.amount} coins</span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-3">
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Created</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>{new Date(selectedTransaction.createdAt).toLocaleString()}</span>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Last Updated</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <span>{new Date(selectedTransaction.updatedAt).toLocaleString()}</span>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium text-muted-foreground">Your Role</Label>
                  <p className="mt-1">
                    <Badge variant="secondary">
                      {selectedTransaction.buyerId === currentUser.id ? 'Buyer' : 'Seller'}
                    </Badge>
                  </p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Parties Involved */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Buyer</Label>
                <p className="mt-1">{selectedTransaction.buyerEmail}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Seller</Label>
                <p className="mt-1">{selectedTransaction.sellerEmail}</p>
              </div>
            </div>

            <Separator />

            {/* Product Description */}
            <div>
              <Label className="text-sm font-medium text-muted-foreground">Product/Service Description</Label>
              <div className="mt-2 p-3 bg-gray-50 rounded-lg border">
                <p className="text-sm">{selectedTransaction.productDescription}</p>
              </div>
            </div>

            <Separator />

            {/* Timeline */}
            <div>
              <Label className="text-sm font-medium text-muted-foreground mb-3 block">Transaction Timeline</Label>
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-muted-foreground">Created:</span>
                  <span>{new Date(selectedTransaction.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-muted-foreground">Last Updated:</span>
                  <span>{new Date(selectedTransaction.updatedAt).toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <div className={`w-2 h-2 rounded-full ${
                    selectedTransaction.status === 'completed' ? 'bg-green-500' : 
                    selectedTransaction.status === 'refunded' || selectedTransaction.status === 'rejected' ? 'bg-red-500' :
                    'bg-yellow-500'
                  }`}></div>
                  <span className="text-muted-foreground">Current Status:</span>
                  <span className="capitalize">{selectedTransaction.status.replace('_', ' ')}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button 
        variant="ghost" 
        onClick={onBack}
        className="mb-4 hover:bg-white/20"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Dashboard
      </Button>

      {/* Header and Filters */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Transaction History
          </CardTitle>
          <CardDescription>
            View and manage all your business payment transactions
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            {/* Search */}
            <div className="md:col-span-2">
              <Label htmlFor="search">Search Transactions</Label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="Search by description, email, or ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            {/* Status Filter */}
            <div>
              <Label htmlFor="status">Filter by Status</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="fulfilled">Fulfilled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                  <SelectItem value="disputed">Disputed</SelectItem>
                  <SelectItem value="query_raised">Query Raised</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Role Filter */}
            <div>
              <Label htmlFor="role">Filter by Role</Label>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Roles" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Transactions</SelectItem>
                  <SelectItem value="buyer">My Purchases</SelectItem>
                  <SelectItem value="seller">My Sales</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Export Button */}
          <div className="flex justify-between items-center mb-4">
            <p className="text-sm text-muted-foreground">
              Showing {filteredTransactions.length} of {transactions.length} transactions
            </p>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={exportTransactions}
              disabled={filteredTransactions.length === 0}
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Transaction List */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardContent className="p-0">
          {filteredTransactions.length === 0 ? (
            <div className="text-center py-12">
              <History className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">
                {transactions.length === 0 
                  ? 'No transactions found. Create your first business payment!'
                  : 'No transactions match your filters. Try adjusting your search criteria.'
                }
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {filteredTransactions.map((transaction) => {
                const isBuyer = transaction.buyerId === currentUser.id;
                
                return (
                  <div 
                    key={transaction.id} 
                    className="p-4 hover:bg-gray-50 cursor-pointer transition-colors"
                    onClick={() => setSelectedTransaction(transaction)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={getStatusColor(transaction.status)}>
                            {getStatusIcon(transaction.status)}
                            {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1).replace('_', ' ')}
                          </Badge>
                          <Badge variant="secondary">
                            {isBuyer ? 'Purchase' : 'Sale'}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {isBuyer ? 'from' : 'to'} {isBuyer ? transaction.sellerEmail : transaction.buyerEmail}
                          </span>
                        </div>
                        <p className="font-medium">{transaction.productDescription}</p>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span>Amount: {transaction.amount} coins</span>
                          <span>•</span>
                          <span>{new Date(transaction.updatedAt).toLocaleDateString()}</span>
                          <span>•</span>
                          <span>ID: {transaction.id.slice(-8)}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className={`text-lg font-semibold ${
                          isBuyer ? 'text-red-600' : 'text-green-600'
                        }`}>
                          {isBuyer ? '-' : '+'}{transaction.amount} coins
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                          Click for details
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Stats */}
      {transactions.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-blue-600">
                {transactions.length}
              </div>
              <p className="text-sm text-blue-600">Total Transactions</p>
            </CardContent>
          </Card>
          
          <Card className="bg-green-50 border-green-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-green-600">
                {transactions.filter(t => t.status === 'completed').length}
              </div>
              <p className="text-sm text-green-600">Completed</p>
            </CardContent>
          </Card>
          
          <Card className="bg-yellow-50 border-yellow-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-yellow-600">
                {transactions.filter(t => ['pending', 'accepted', 'fulfilled'].includes(t.status)).length}
              </div>
              <p className="text-sm text-yellow-600">In Progress</p>
            </CardContent>
          </Card>
          
          <Card className="bg-purple-50 border-purple-200">
            <CardContent className="p-4 text-center">
              <div className="text-2xl font-bold text-purple-600">
                {transactions.reduce((sum, t) => sum + t.amount, 0)}
              </div>
              <p className="text-sm text-purple-600">Total Volume (Coins)</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}