import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Coins, DollarSign, TrendingUp } from 'lucide-react';
import { User } from '@/types';

interface WalletCardProps {
  user: User;
}

export default function WalletCard({ user }: WalletCardProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {/* Coins Balance */}
      <Card className="bg-gradient-to-br from-blue-600 to-purple-600 text-white border-0 shadow-xl">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium opacity-90">
            Coin Balance
          </CardTitle>
          <Coins className="h-4 w-4 opacity-90" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold mb-1">
            {user.coinBalance.toLocaleString()} Coins
          </div>
          <div className="flex items-center text-xs opacity-80">
            <TrendingUp className="h-3 w-3 mr-1" />
            <span>1 Coin = $1 USD</span>
          </div>
        </CardContent>
      </Card>

      {/* Cash Balance */}
      <Card className="bg-gradient-to-br from-green-600 to-emerald-600 text-white border-0 shadow-xl">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium opacity-90">
            Cash Balance
          </CardTitle>
          <DollarSign className="h-4 w-4 opacity-90" />
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold mb-1">
            ${user.cashBalance.toLocaleString()}
          </div>
          <div className="flex items-center text-xs opacity-80">
            <TrendingUp className="h-3 w-3 mr-1" />
            <span>USD Currency</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}