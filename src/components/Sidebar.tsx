'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Receipt,
  BookOpen,
  Scale,
  Users,
  UserCheck,
  FileText,
  Upload,
  FileSpreadsheet,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Transactions', href: '/transactions', icon: Receipt },
  { name: 'Chart of Accounts', href: '/chart-of-accounts', icon: BookOpen },
  { name: 'Bank Reconciliation', href: '/reconciliation', icon: Scale },
  { name: 'Vendors', href: '/vendors', icon: Users },
  { name: 'Customers', href: '/customers', icon: UserCheck },
  { name: 'Reports', href: '/reports', icon: FileText },
  { name: 'Journal Entries', href: '/journal-entries', icon: FileSpreadsheet },
  { name: 'Import / Export', href: '/import-export', icon: Upload },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-64 bg-gray-900 text-white min-h-screen flex flex-col">
      <div className="p-6 border-b border-gray-700">
        <h1 className="text-xl font-bold tracking-tight">MediaKit</h1>
        <p className="text-xs text-gray-400 mt-1">Bookkeeping Platform</p>
      </div>
      <nav className="flex-1 py-4">
        {navigation.map((item) => {
          const isActive = pathname === item.href ||
            (item.href !== '/' && pathname.startsWith(item.href));
          return (
            <Link
              key={item.name}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-6 py-2.5 text-sm transition-colors',
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              )}
            >
              <item.icon size={18} />
              {item.name}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-gray-700 text-xs text-gray-500">
        Data stored locally in your browser
      </div>
    </aside>
  );
}
