import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { transactionService } from '@/lib/transactions';
import { authService } from '@/lib/auth';
import { Transaction } from '@/types';
import { Clock, CheckCircle, XCircle, AlertTriangle, ArrowLeft, ShoppingCart, Send } from 'lucide-react';

interface TransferMonitorProps {
  onBalanceUpdate: () => void;
  onBack: () => void;
}

export default function TransferMonitor({ onBalanceUpdate, onBack }: TransferMonitorProps) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) return;

    // Load business payment transactions that need attention
    const userTransactions = transactionService.getUserTransactions();
    const pendingTransactions = userTransactions.filter(t => {
      const isBuyer = t.buyerId === currentUser.id;
      const isSeller = t.sellerId === currentUser.id || t.sellerEmail === currentUser.email;
      
      // Show transactions that need user action
      return (
        (t.status === 'pending' && isSeller) || // Seller needs to accept/reject
        (t.status === 'accepted' && isSeller) || // Seller needs to fulfill/cancel
        (t.status === 'fulfilled' && isBuyer) || // Buyer needs to confirm receipt
        (t.status === 'disputed' && (isBuyer || isSeller)) // Both parties can act on disputes
      );
    });

    setTransactions(pendingTransactions.sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    ));
  };

  const handleSellerResponse = async (transactionId: string, action: 'accept' | 'reject' | 'fulfill' | 'cannot_fulfill') => {
    try {
      await transactionService.handleSellerResponse(transactionId, action);
      
      const messages = {
        accept: 'Payment accepted! Please confirm if you can fulfill this order.',
        reject: 'Payment rejected. Coins have been refunded to buyer.',
        fulfill: 'Order confirmed! Product has been marked as sent.',
        cannot_fulfill: 'Order cancelled. Coins have been refunded to buyer.'
      };
      
      toast.success(messages[action]);
      loadData();
      onBalanceUpdate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed');
    }
  };

  const handleBuyerResponse = async (transactionId: string, action: 'received' | 'not_received') => {
    try {
      await transactionService.handleBuyerResponse(transactionId, action);
      
      const messages = {
        received: 'Product confirmed received! Coins have been transferred to seller.',
        not_received: 'Dispute initiated. Please return the product or contact seller.'
      };
      
      toast.success(messages[action]);
      loadData();
      onBalanceUpdate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed');
    }
  };

  const handleDisputeResponse = async (transactionId: string, action: 'product_returned' | 'confirm_return' | 'deny_return') => {
    try {
      await transactionService.handleDisputeResponse(transactionId, action);
      
      const messages = {
        product_returned: 'Product return initiated. Waiting for seller confirmation.',
        confirm_return: 'Product return confirmed. Coins have been refunded to buyer.',
        deny_return: 'Product return denied. Query raised for resolution.'
      };
      
      toast.success(messages[action]);
      loadData();
      onBalanceUpdate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed');
    }
  };

  const getTransactionStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'accepted': return <CheckCircle className="h-4 w-4 text-blue-500" />;
      case 'fulfilled': return <Send className="h-4 w-4 text-purple-500" />;
      case 'disputed': return <AlertTriangle className="h-4 w-4 text-orange-500" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getTransactionStatusText = (status: string, isBuyer: boolean) => {
    const descriptions = {
      pending: isBuyer ? 'Waiting for seller response' : 'Payment request received - please respond',
      accepted: isBuyer ? 'Payment accepted - seller confirming order' : 'Payment accepted - can you fulfill this order?',
      fulfilled: isBuyer ? 'Product sent - please confirm receipt' : 'Product marked as sent - waiting for buyer confirmation',
      disputed: isBuyer ? 'Dispute initiated - please return product if received' : 'Buyer disputes delivery - check return status'
    };
    return descriptions[status as keyof typeof descriptions] || status;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'accepted': return 'bg-blue-100 text-blue-800';
      case 'fulfilled': return 'bg-purple-100 text-purple-800';
      case 'disputed': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const renderActionButtons = (transaction: Transaction) => {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) return null;

    const isBuyer = transaction.buyerId === currentUser.id;
    const isSeller = transaction.sellerId === currentUser.id || transaction.sellerEmail === currentUser.email;

    if (isSeller) {
      // Seller actions
      if (transaction.status === 'pending') {
        return (
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => handleSellerResponse(transaction.id, 'accept')}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Accept Payment
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => handleSellerResponse(transaction.id, 'reject')}
            >
              <XCircle className="h-4 w-4 mr-2" />
              Reject Payment
            </Button>
          </div>
        );
      }
      
      if (transaction.status === 'accepted') {
        return (
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => handleSellerResponse(transaction.id, 'fulfill')}
              className="bg-green-600 hover:bg-green-700"
            >
              Yes, Send Product
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => handleSellerResponse(transaction.id, 'cannot_fulfill')}
            >
              No, Cannot Fulfill
            </Button>
          </div>
        );
      }

      if (transaction.status === 'disputed') {
        return (
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => handleDisputeResponse(transaction.id, 'confirm_return')}
              className="bg-green-600 hover:bg-green-700"
            >
              Product Received
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => handleDisputeResponse(transaction.id, 'deny_return')}
            >
              Product Not Received
            </Button>
          </div>
        );
      }
    }

    if (isBuyer) {
      // Buyer actions
      if (transaction.status === 'fulfilled') {
        return (
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => handleBuyerResponse(transaction.id, 'received')}
              className="bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Product Received
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => handleBuyerResponse(transaction.id, 'not_received')}
            >
              <XCircle className="h-4 w-4 mr-2" />
              Product Not Received
            </Button>
          </div>
        );
      }

      if (transaction.status === 'disputed') {
        return (
          <div className="flex gap-2">
            <Button
              size="sm"
              onClick={() => handleDisputeResponse(transaction.id, 'product_returned')}
              className="bg-blue-600 hover:bg-blue-700"
            >
              Return Product
            </Button>
          </div>
        );
      }
    }

    return null;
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

      {/* Transaction Monitor */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Transaction Monitor
          </CardTitle>
          <CardDescription>
            Monitor and respond to pending business transactions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">No pending transactions requiring your attention</p>
              <p className="text-sm text-muted-foreground mt-2">
                All your transactions are either completed or waiting for other parties to respond
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {transactions.map((transaction) => {
                const isBuyer = transaction.buyerId === currentUser.id;
                
                return (
                  <div key={transaction.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={getStatusColor(transaction.status)}>
                            {getTransactionStatusIcon(transaction.status)}
                            {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1).replace('_', ' ')}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {isBuyer ? 'To' : 'From'}: {isBuyer ? transaction.sellerEmail : transaction.buyerEmail}
                          </span>
                        </div>
                        <p className="font-medium">{transaction.productDescription}</p>
                        <p className="text-sm text-muted-foreground">
                          {getTransactionStatusText(transaction.status, isBuyer)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Amount: {transaction.amount} coins • Updated: {new Date(transaction.updatedAt).toLocaleString()}
                        </p>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2">
                      {renderActionButtons(transaction)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Info Card */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800 text-sm">How Transaction Monitor Works</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-blue-700 space-y-2">
          <p>• <strong>Sellers:</strong> Accept/reject payments and confirm order fulfillment</p>
          <p>• <strong>Buyers:</strong> Confirm product receipt or initiate disputes</p>
          <p>• <strong>Disputes:</strong> Handle product returns and refund requests</p>
          <p>• <strong>Real-time:</strong> All actions are processed immediately with notifications</p>
        </CardContent>
      </Card>
    </div>
  );
}