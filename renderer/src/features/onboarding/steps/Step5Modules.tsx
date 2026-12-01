import React, { useState } from 'react';
import { useOnboarding } from '../context/OnboardingContext';
import StepLayout from '../components/StepLayout';
import { Package, ShoppingCart, Truck, Landmark, Users, Briefcase, BarChart3, Lock } from 'lucide-react';

const MODULES = [
  { id: 'inventory', name: 'Inventory & Warehouse', desc: 'Stock tracking, transfers, warehouse', icon: Package },
  { id: 'sales', name: 'Sales & POS', desc: 'Invoicing, POS, quotations, orders', icon: ShoppingCart },
  { id: 'fleet', name: 'Fleet Management', desc: 'Vehicles, GPS tracking, trips & dispatch', icon: Truck },
  { id: 'purchasing', name: 'Purchasing & Bills', desc: 'Purchase orders, suppliers, bills', icon: Briefcase },
  { id: 'accounting', name: 'Finance & Accounts', desc: 'Expenses, payments, creditors', icon: Landmark },
  { id: 'crm', name: 'CRM & Customers', desc: 'Customer profiles, credit approvals', icon: Users },
  { id: 'reports', name: 'Reports & Analytics', desc: 'KPI dashboards, audit logs, exports', icon: BarChart3 },
  { id: 'admin', name: 'Admin & Roles', desc: 'Users, roles, branch pricing, access', icon: Lock },
];

export default function Step5Modules() {
  const { data, setData, goNext, goBack } = useOnboarding();
  const [error, setError] = useState('');

  const handleContinue = () => {
    if (data.modules.length === 0) { setError('Please select at least one module'); return; }
    goNext();
  };

  const toggleModule = (id: string) => {
    const nextModules = data.modules.includes(id)
      ? data.modules.filter((m) => m !== id)
      : [...data.modules, id];
    setData({ modules: nextModules });
    if (nextModules.length > 0) setError('');
  };

  return (
    <StepLayout
      title="Select your modules"
      subtitle="Pick what your business needs. You can always add more later."
      onContinue={handleContinue}
      onBack={goBack}
    >
      <div className="grid grid-cols-2 gap-2.5 mt-1">
        {MODULES.map((m) => {
          const isSelected = data.modules.includes(m.id);
          const Icon = m.icon;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggleModule(m.id)}
              className={`relative flex flex-col items-start p-3 rounded-xl border-2 text-left transition-all ${
                isSelected
                  ? 'border-primary bg-primary/5'
                  : 'border-border bg-card hover:border-primary/40 hover:bg-accent/50'
              }`}
            >
              <div className={`flex items-center justify-center w-8 h-8 rounded-lg mb-2 ${isSelected ? 'bg-primary/10' : 'bg-muted'}`}>
                <Icon size={16} className={isSelected ? 'text-primary' : 'text-muted-foreground'} />
              </div>
              <span className="text-xs font-semibold text-foreground leading-tight">{m.name}</span>
              <span className="text-xs text-muted-foreground mt-0.5 leading-snug">{m.desc}</span>
              {isSelected && (
                <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-primary flex items-center justify-center">
                  <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                    <path d="M1.5 4l2 2L6.5 2" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              )}
            </button>
          );
        })}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </StepLayout>
  );
}
