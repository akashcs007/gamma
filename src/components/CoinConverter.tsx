import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { authService } from '@/lib/auth';
import { RefreshCw, ArrowLeft, Coins, DollarSign, ArrowRightLeft } from 'lucide-react';

interface CoinConverterProps {
  onBalanceUpdate: () => void;
  onBack: () => void;
}

export default function CoinConverter({ onBalanceUpdate, onBack }: CoinConverterProps) {
  const [amount, setAmount] = useState('');
  const [conversionType, setConversionType] = useState<'coins-to-cash' | 'cash-to-coins'>('coins-to-cash');
  const [loading, setLoading] = useState(false);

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

  const getMaxAmount = () => {
    if (conversionType === 'coins-to-cash') {
      return currentUser.coinBalance || 0;
    } else {
      return currentUser.cashBalance || 0;
    }
  };

  const handleConversion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) {
      toast.error('Please enter an amount');
      return;
    }

    const convertAmount = parseInt(amount);
    const maxAmount = getMaxAmount();

    if (convertAmount <= 0) {
      toast.error('Amount must be greater than 0');
      return;
    }

    if (convertAmount > maxAmount) {
      toast.error(`Insufficient balance. Available: ${maxAmount}`);
      return;
    }

    setLoading(true);
    try {
      if (conversionType === 'coins-to-cash') {
        // Convert coins to cash
        const newCoinBalance = (currentUser.coinBalance || 0) - convertAmount;
        const newCashBalance = (currentUser.cashBalance || 0) + convertAmount;
        authService.updateUserBalance(currentUser.id, newCoinBalance, newCashBalance);
        toast.success(`Converted ${convertAmount} coins to $${convertAmount} cash`);
      } else {
        // Convert cash to coins
        const newCashBalance = (currentUser.cashBalance || 0) - convertAmount;
        const newCoinBalance = (currentUser.coinBalance || 0) + convertAmount;
        authService.updateUserBalance(currentUser.id, newCoinBalance, newCashBalance);
        toast.success(`Converted $${convertAmount} cash to ${convertAmount} coins`);
      }

      setAmount('');
      onBalanceUpdate();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Conversion failed');
    } finally {
      setLoading(false);
    }
  };

  const switchConversionType = () => {
    setConversionType(conversionType === 'coins-to-cash' ? 'cash-to-coins' : 'coins-to-cash');
    setAmount('');
  };

  const maxAmount = getMaxAmount();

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

      {/* Current Balances */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Current Balances
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Coins className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-medium text-blue-600">Coins</span>
              </div>
              <div className="text-2xl font-bold text-blue-600">{currentUser.coinBalance || 0}</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="flex items-center justify-center gap-2 mb-2">
                <DollarSign className="h-5 w-5 text-green-600" />
                <span className="text-sm font-medium text-green-600">Cash</span>
              </div>
              <div className="text-2xl font-bold text-green-600">${currentUser.cashBalance || 0}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Currency Converter */}
      <Card className="bg-white/80 backdrop-blur-sm border-0 shadow-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Currency Converter
          </CardTitle>
          <CardDescription>
            Convert between coins and cash at 1:1 rate with no fees
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Conversion Type Selector */}
          <div className="mb-6">
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                {conversionType === 'coins-to-cash' ? (
                  <>
                    <div className="flex items-center gap-2">
                      <Coins className="h-5 w-5 text-blue-600" />
                      <span className="font-medium">Coins</span>
                    </div>
                    <ArrowRightLeft className="h-4 w-4 text-gray-400" />
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-green-600" />
                      <span className="font-medium">Cash</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-5 w-5 text-green-600" />
                      <span className="font-medium">Cash</span>
                    </div>
                    <ArrowRightLeft className="h-4 w-4 text-gray-400" />
                    <div className="flex items-center gap-2">
                      <Coins className="h-5 w-5 text-blue-600" />
                      <span className="font-medium">Coins</span>
                    </div>
                  </>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={switchConversionType}
                className="hover:bg-white"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Switch
              </Button>
            </div>
          </div>

          <form onSubmit={handleConversion} className="space-y-4">
            <div>
              <Label htmlFor="amount">
                Amount to Convert
              </Label>
              <Input
                id="amount"
                type="number"
                placeholder="Enter amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                min="1"
                max={maxAmount}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Available: {maxAmount} {conversionType === 'coins-to-cash' ? 'coins' : 'cash'}
              </p>
            </div>

            {/* Conversion Preview */}
            {amount && parseInt(amount) > 0 && (
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h4 className="font-semibold text-blue-800 mb-2">Conversion Preview</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>You pay:</span>
                    <span className="font-medium">
                      {amount} {conversionType === 'coins-to-cash' ? 'coins' : 'cash'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>You receive:</span>
                    <span className="font-medium text-green-600">
                      {amount} {conversionType === 'coins-to-cash' ? 'cash' : 'coins'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Exchange rate:</span>
                    <span className="font-medium">1:1</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Fees:</span>
                    <span className="font-medium text-green-600">$0 (Free!)</span>
                  </div>
                </div>
              </div>
            )}

            <Button 
              type="submit" 
              disabled={loading || maxAmount === 0 || !amount} 
              className="w-full"
            >
              {loading ? 'Converting...' : `Convert ${amount || 0} ${conversionType === 'coins-to-cash' ? 'Coins to Cash' : 'Cash to Coins'}`}
            </Button>

            {maxAmount === 0 && (
              <p className="text-sm text-red-600 text-center">
                Insufficient {conversionType === 'coins-to-cash' ? 'coins' : 'cash'} balance for conversion.
              </p>
            )}
          </form>

          {/* Info Box */}
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <h4 className="font-semibold text-gray-800 mb-2">How Currency Conversion Works:</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Exchange rate is always 1:1 (1 coin = $1 cash)</li>
              <li>• No fees or commissions charged</li>
              <li>• Instant conversion with immediate balance update</li>
              <li>• Convert as much or as little as you want</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}