import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { transactionService } from '@/lib/transactions';
import { authService } from '@/lib/auth';
import { Transaction } from '@/types';
import { 
  ShoppingCart, 
  ArrowLeft, 
  Clock, 
  CheckCircle, 
  XCircle, 
  Package, 
  AlertTriangle,
  RefreshCw,
  MessageSquare
} from 'lucide-react';

interface BusinessPaymentProps {
  onBalanceUpdate: () => void;
  onBack: () => void;
}

export default function BusinessPayment({ onBalanceUpdate, onBack }: BusinessPaymentProps) {
  const [sellerEmail, setSellerEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [productDescription, setProductDescription] = useState('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTransactions();
  }, []);

  const loadTransactions = () => {
    const userTransactions = transactionService.getUserTransactions();
    setTransactions(userTransactions.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ));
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

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sellerEmail || !amount || !productDescription) {
      toast.error('Please fill in all fields');
      return;
    }

    if (sellerEmail === currentUser.email) {
      toast.error('Cannot create payment to yourself');
      return;
    }

    const paymentAmount = parseInt(amount);
    if (paymentAmount > (currentUser.coinBalance || 0)) {
      toast.error(`Insufficient coins. Available: ${currentUser.coinBalance || 0}`);
      return;
    }

    setLoading(true);
    try {
      await transactionService.createTransaction(sellerEmail, paymentAmount, productDescription);
      toast.success(`Payment request sent! ${paymentAmount} coins are held in escrow until seller accepts.`);
      setSellerEmail('');
      setAmount('');
      setProductDescription('');
      loadTransactions();
      onBalanceUpdate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create payment');
    } finally {
      setLoading(false);
    }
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
      loadTransactions();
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
      loadTransactions();
      onBalanceUpdate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed');
    }
  };

  const handleDisputeResponse = async (transactionId: string, action: 'product_returned' | 'product_not_returned' | 'confirm_return' | 'deny_return') => {
    try {
      await transactionService.handleDisputeResponse(transactionId, action);
      
      const messages = {
        product_returned: 'Product return initiated. Waiting for seller confirmation.',
        product_not_returned: 'Dispute escalated. Query raised for resolution.',
        confirm_return: 'Product return confirmed. Coins have been refunded to buyer.',
        deny_return: 'Product return denied. Query raised for resolution.'
      };
      
      toast.success(messages[action]);
      loadTransactions();
      onBalanceUpdate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Action failed');
    }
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

  const renderTransactionActions = (transaction: Transaction) => {
    const isBuyer = transaction.buyerId === currentUser.id;
    const isSeller = transaction.sellerId === currentUser.id;

    if (isSeller) {
      // Seller actions
      if (transaction.status === 'pending') {
        return (
          <div className="flex gap-2">
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => handleSellerResponse(transaction.id, 'accept')}
              className="text-green-600 border-green-300 hover:bg-green-50"
            >
              Accept Payment
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => handleSellerResponse(transaction.id, 'reject')}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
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
              variant="outline" 
              onClick={() => handleSellerResponse(transaction.id, 'fulfill')}
              className="text-green-600 border-green-300 hover:bg-green-50"
            >
              Yes, Send Product
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => handleSellerResponse(transaction.id, 'cannot_fulfill')}
              className="text-red-600 border-red-300 hover:bg-red-50"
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
              variant="outline" 
              onClick={() => handleDisputeResponse(transaction.id, 'confirm_return')}
              className="text-green-600 border-green-300 hover:bg-green-50"
            >
              Product Received
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => handleDisputeResponse(transaction.id, 'deny_return')}
              className="text-red-600 border-red-300 hover:bg-red-50"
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
              variant="outline" 
              onClick={() => handleBuyerResponse(transaction.id, 'received')}
              className="text-green-600 border-green-300 hover:bg-green-50"
            >
              Product Received
            </Button>
            <Button 
              size="sm" 
              variant="outline" 
              onClick={() => handleBuyerResponse(transaction.id, 'not_received')}
              className="text-red-600 border-red-300 hover:bg-red-50"
            >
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
              variant="outline" 
              onClick={() => handleDisputeResponse(transaction.id, 'product_returned')}
              className="text-blue-600 border-blue-300 hover:bg-blue-50"
            >
              Return Product
            </Button>
          </div>
        );
      }
    }

    return null;
  };

  const getStatusDescription = (status: string, isBuyer: boolean) => {
    const descriptions = {
      pending: isBuyer ? 'Waiting for seller to accept payment' : 'Payment request received - please respond',
      accepted: isBuyer ? 'Payment accepted - seller confirming order' : 'Payment accepted - can you fulfill this order?',
      fulfilled: isBuyer ? 'Product sent - please confirm receipt' : 'Product marked as sent - waiting for buyer confirmation',
      completed: 'Transaction completed successfully',
      rejected: 'Payment rejected by seller',
      cancelled: 'Order cancelled - coins refunded',
      refunded: 'Transaction refunded',
      disputed: isBuyer ? 'Dispute initiated - please return product if received' : 'Buyer disputes delivery - check return status',
      query_raised: 'Dispute escalated - awaiting resolution'
    };
    return descriptions[status as keyof typeof descriptions] || status;
  };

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

      {/* Create Payment Form */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Create Business Payment
          </CardTitle>
          <CardDescription>
            Send secure payments with escrow protection for product purchases
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreatePayment} className="space-y-4">
            <div>
              <Label htmlFor="seller">Seller Email</Label>
              <Input
                id="seller"
                type="email"
                placeholder="seller@example.com"
                value={sellerEmail}
                onChange={(e) => setSellerEmail(e.target.value)}
                required
              />
            </div>
            
            <div>
              <Label htmlFor="amount">Amount (Coins)</Label>
              <Input
                id="amount"
                type="number"
                placeholder="100"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                min="1"
                max={currentUser.coinBalance || 0}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Available: {currentUser.coinBalance || 0} coins
              </p>
            </div>
            
            <div>
              <Label htmlFor="product">Product Description</Label>
              <Textarea
                id="product"
                placeholder="Describe the product or service you're purchasing..."
                value={productDescription}
                onChange={(e) => setProductDescription(e.target.value)}
                required
              />
            </div>
            
            <Button type="submit" disabled={loading || (currentUser.coinBalance || 0) === 0} className="w-full">
              {loading ? 'Creating Payment...' : 'Create Escrow Payment'}
            </Button>
            
            {(currentUser.coinBalance || 0) === 0 && (
              <p className="text-sm text-red-600 text-center">
                Insufficient coin balance. Please convert cash to coins first.
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Transaction History */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Transaction History
          </CardTitle>
          <CardDescription>
            Track your business payments and escrow transactions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No transactions yet. Create your first business payment above!
            </p>
          ) : (
            <div className="space-y-4">
              {transactions.map((transaction) => {
                const isBuyer = transaction.buyerId === currentUser.id;
                const isSeller = transaction.sellerId === currentUser.id;
                
                return (
                  <div key={transaction.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={getStatusColor(transaction.status)}>
                            {getStatusIcon(transaction.status)}
                            {transaction.status.charAt(0).toUpperCase() + transaction.status.slice(1).replace('_', ' ')}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {isBuyer ? 'To' : 'From'}: {isBuyer ? transaction.sellerEmail : transaction.buyerEmail}
                          </span>
                        </div>
                        <p className="font-medium">{transaction.productDescription}</p>
                        <p className="text-sm text-muted-foreground">
                          {getStatusDescription(transaction.status, isBuyer)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Created: {new Date(transaction.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right space-y-2">
                        <div className="text-lg font-semibold text-blue-600">
                          {transaction.amount} coins
                        </div>
                        {renderTransactionActions(transaction)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Workflow Info */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="text-blue-800">How Escrow Protection Works</CardTitle>
        </CardHeader>
        <CardContent className="text-sm text-blue-700 space-y-2">
          <p><strong>1. Payment:</strong> Buyer sends coins to escrow (held securely)</p>
          <p><strong>2. Acceptance:</strong> Seller accepts/rejects payment request</p>
          <p><strong>3. Fulfillment:</strong> Seller confirms ability to fulfill order</p>
          <p><strong>4. Delivery:</strong> Seller ships product and marks as sent</p>
          <p><strong>5. Confirmation:</strong> Buyer confirms receipt to release coins</p>
          <p><strong>6. Disputes:</strong> If issues arise, return/refund process available</p>
        </CardContent>
      </Card>
    </div>
  );
}