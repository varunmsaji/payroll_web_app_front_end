
import React from 'react';
import { ViewState } from '../types';
import { Icon } from './Icon';
import { useAuth } from '../lib/auth';
import { usePermissions } from '../lib/permissions';

interface SidebarProps {
  currentView: ViewState;
  onChangeView: (view: ViewState) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, isOpen, onClose }) => {
  const { user, logout } = useAuth();
  const permissions = usePermissions();

  // Admin/HR menu items
  const adminMenuItems: { id: ViewState; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'employees', label: 'Employees', icon: 'group' },
    { id: 'shifts', label: 'Shifts', icon: 'schedule' },
    { id: 'attendance', label: 'Attendance', icon: 'calendar_month' },
    { id: 'leaves', label: 'Leaves', icon: 'flight_takeoff' },
    { id: 'payroll', label: 'Payroll', icon: 'wallet' },
    { id: 'reports', label: 'Reports', icon: 'bar_chart' },
  ];

  // Employee menu items (self-service)
  const employeeMenuItems: { id: ViewState; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
    { id: 'my-attendance', label: 'My Attendance', icon: 'calendar_month' },
    { id: 'my-payslips', label: 'My Payslips', icon: 'wallet' },
    { id: 'my-leaves', label: 'My Leaves', icon: 'flight_takeoff' },
    { id: 'profile', label: 'Profile', icon: 'person' },
  ];

  // Settings items (admin only)
  const settingsItems: { id: ViewState; label: string; icon: string }[] = [
    { id: 'payroll-policy', label: 'Payroll Policy', icon: 'receipt_long' },
    { id: 'attendance-policy', label: 'Attendance Policy', icon: 'rule_settings' },
    { id: 'workflows', label: 'Workflows', icon: 'account_tree' },
    { id: 'attendance-reconciliation', label: 'Attendance Reconciliation', icon: 'fact_check' },
  ];

  // Get menu items based on role
  const menuItems = permissions.isEmployee ? employeeMenuItems : adminMenuItems;

  // Get role display name
  const getRoleDisplay = () => {
    switch (user?.role) {
      case 'admin': return 'Administrator';
      case 'hr': return 'HR Manager';
      case 'employee': return 'Employee';
      default: return 'User';
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`
        fixed lg:static inset-y-0 left-0 z-30
        flex h-full w-64 flex-col bg-white border-r border-gray-200 
        transform transition-transform duration-200 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div className="flex flex-col gap-4 p-4 h-full">
          {/* Logo */}
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="flex items-center justify-center size-10 rounded-xl bg-primary text-white">
              <Icon name="change_history" className="text-2xl" />
            </div>
            <div className="flex flex-col">
              <h1 className="text-gray-900 text-lg font-bold leading-tight">PayrollPro</h1>
              <p className="text-gray-500 text-xs font-medium">{getRoleDisplay()}</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex flex-col gap-1 mt-4 flex-1">
            {menuItems.map((item) => {
              const isActive = currentView === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    onChangeView(item.id);
                    onClose();
                  }}
                  className={`
                    flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                    ${isActive
                      ? 'bg-primary/10 text-primary'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}
                  `}
                >
                  <Icon name={item.icon} filled={isActive} className={isActive ? 'text-primary' : ''} />
                  {item.label}
                </button>
              );
            })}

            {/* Configuration Section - Admin only */}
            {permissions.canManageSettings && (
              <div className="mt-4 pt-4 border-t border-gray-100">
                <h3 className="px-3 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Configuration</h3>
                {settingsItems.map((item) => {
                  const isActive = currentView === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        onChangeView(item.id);
                        onClose();
                      }}
                      className={`
                        flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors
                        ${isActive
                          ? 'bg-primary/10 text-primary'
                          : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'}
                      `}
                    >
                      <Icon name={item.icon} filled={isActive} className={isActive ? 'text-primary' : ''} />
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </nav>

          {/* Bottom Actions */}
          <div className="mt-auto border-t border-gray-100 pt-2">
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors"
            >
              <Icon name="logout" />
              Log Out
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
