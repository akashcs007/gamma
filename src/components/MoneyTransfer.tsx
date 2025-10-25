import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { transferService } from '@/lib/transfers';
import { authService } from '@/lib/auth';
import { Transfer } from '@/types';
import { Send, Clock, CheckCircle, XCircle, ArrowLeft } from 'lucide-react';

interface MoneyTransferProps {
  onBalanceUpdate: () => void;
  onBack: () => void;
}

export default function MoneyTransfer({ onBalanceUpdate, onBack }: MoneyTransferProps) {
  const [recipientEmail, setRecipientEmail] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<'coins' | 'cash'>('coins');
  const [description, setDescription] = useState('');
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadTransfers();
  }, []);

  const loadTransfers = () => {
    const userTransfers = transferService.getUserTransfers();
    setTransfers(userTransfers.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ));
  };

  const getMaxBalance = () => {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) return 0;
    
    return currency === 'coins' ? (currentUser.coinBalance || 0) : (currentUser.cashBalance || 0);
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipientEmail || !amount || !description) {
      toast.error('Please fill in all fields');
      return;
    }

    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      toast.error('Please log in first');
      return;
    }

    if (recipientEmail === currentUser.email) {
      toast.error('Cannot transfer to yourself');
      return;
    }

    const transferAmount = parseInt(amount);
    const maxBalance = getMaxBalance();

    if (transferAmount > maxBalance) {
      toast.error(`Insufficient ${currency}. Available: ${maxBalance}`);
      return;
    }

    setLoading(true);
    try {
      await transferService.createTransfer(recipientEmail, transferAmount, currency, description);
      toast.success(`Transfer request sent! ${transferAmount} ${currency} will be transferred when recipient accepts.`);
      setRecipientEmail('');
      setAmount('');
      setDescription('');
      loadTransfers();
      onBalanceUpdate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create transfer');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-red-500" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'bg-green-100 text-green-800';
      case 'rejected': return 'bg-red-100 text-red-800';
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const currentUser = authService.getCurrentUser();
  const maxBalance = getMaxBalance();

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

      {/* Send Money Form */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Send Money
          </CardTitle>
          <CardDescription>
            Transfer coins or cash to other users instantly
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleTransfer} className="space-y-4">
            <div>
              <Label htmlFor="recipient">Recipient Email</Label>
              <Input
                id="recipient"
                type="email"
                placeholder="recipient@example.com"
                value={recipientEmail}
                onChange={(e) => setRecipientEmail(e.target.value)}
                required
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="amount">Amount</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="100"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  min="1"
                  max={maxBalance}
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Available: {maxBalance} {currency}
                </p>
              </div>
              
              <div>
                <Label htmlFor="currency">Currency</Label>
                <Select value={currency} onValueChange={(value: 'coins' | 'cash') => setCurrency(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="coins">Coins ({currentUser.coinBalance || 0} available)</SelectItem>
                    <SelectItem value="cash">Cash (${currentUser.cashBalance || 0} available)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="What's this transfer for?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>
            
            <Button type="submit" disabled={loading || maxBalance === 0} className="w-full">
              {loading ? 'Sending...' : `Send ${currency}`}
            </Button>
            
            {maxBalance === 0 && (
              <p className="text-sm text-red-600 text-center">
                Insufficient {currency} balance. Please convert or receive funds first.
              </p>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Transfer History */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle>Transfer History</CardTitle>
          <CardDescription>
            Your sent and received money transfers
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transfers.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">
              No transfers yet. Send your first transfer above!
            </p>
          ) : (
            <div className="space-y-4">
              {transfers.map((transfer) => {
                const isSender = transfer.fromUserId === currentUser.id;
                
                return (
                  <div key={transfer.id} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className={getStatusColor(transfer.status)}>
                            {getStatusIcon(transfer.status)}
                            {transfer.status.charAt(0).toUpperCase() + transfer.status.slice(1)}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {isSender ? 'To' : 'From'}: {isSender ? transfer.toUserEmail : transfer.fromUserEmail}
                          </span>
                        </div>
                        <p className="font-medium">{transfer.description}</p>
                        <p className="text-sm text-muted-foreground">
                          Amount: {transfer.amount} {transfer.currency} • {new Date(transfer.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className={`text-lg font-semibold ${isSender ? 'text-red-600' : 'text-green-600'}`}>
                          {isSender ? '-' : '+'}{transfer.amount} {transfer.currency}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}