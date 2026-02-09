import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { Dashboard } from './components/views/Dashboard';
import { Employees } from './components/views/Employees';
import { Attendance } from './components/views/Attendance';
import { Leaves } from './components/views/Leaves';
import { Payroll } from './components/views/Payroll';
import { Shifts } from './components/views/Shifts';
import { PayrollPolicyView, AttendancePolicyView } from './components/views/Settings';
import { Workflows } from './components/views/Workflows';
import { AttendanceReconciliation } from './components/views/attendanceReconciliation';
import { Login } from './components/views/Login';
import { ViewState } from './types';
import { Icon } from './components/Icon';
import { useAuth } from './lib/auth';
import { usePermissions } from './lib/permissions';

// Employee views
import { EmployeeDashboard, MyAttendanceView, MyPayslipsView, MyLeavesView, Profile } from './components/views/employee';

const App: React.FC = () => {
  const { isAuthenticated, isLoading, user } = useAuth();
  const permissions = usePermissions();

  // Set default view based on role
  const getDefaultView = (): ViewState => 'dashboard';
  const [currentView, setCurrentView] = useState<ViewState>(getDefaultView());
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Reset to default view when role changes
  useEffect(() => {
    setCurrentView(getDefaultView());
  }, [user?.role]);

  // Show loading state while auth is being restored
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background-light">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="size-12 rounded-full bg-gray-200"></div>
          <div className="h-4 w-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  // Show login page if not authenticated
  if (!isAuthenticated) {
    return <Login />;
  }

  const renderView = () => {
    // Employee-specific views
    if (permissions.isEmployee) {
      switch (currentView) {
        case 'dashboard':
          return <EmployeeDashboard />;
        case 'my-attendance':
          return <MyAttendanceView />;
        case 'my-payslips':
          return <MyPayslipsView />;
        case 'my-leaves':
          return <MyLeavesView />;
        case 'profile':
          return <Profile />;
        default:
          return <EmployeeDashboard />;
      }
    }

    // Admin/HR views
    switch (currentView) {
      case 'dashboard':
        return <Dashboard />;
      case 'employees':
        return <Employees />;
      case 'shifts':
        return <Shifts />;
      case 'attendance':
        return <Attendance />;
      case 'leaves':
        return <Leaves />;
      case 'payroll':
        return <Payroll />;
      case 'payroll-policy':
        return <PayrollPolicyView />;
      case 'attendance-policy':
        return <AttendancePolicyView />;
      case 'workflows':
        return <Workflows />;
      case 'attendance-reconciliation':
        return <AttendanceReconciliation />;
      default:
        return (
          <div className="p-8 flex flex-col items-center justify-center text-center h-full bg-gray-50 rounded-xl m-8 border border-gray-200">
            <Icon name="construction" className="text-6xl text-gray-300 mb-4" />
            <h2 className="text-2xl font-bold text-gray-700">Under Development</h2>
            <p className="text-gray-500 mt-2 max-w-md">The requested feature is currently being built. Please check back later.</p>
          </div>
        );
    }
  };

  const getTitle = () => {
    // Employee-specific titles
    if (permissions.isEmployee) {
      switch (currentView) {
        case 'dashboard': return 'My Dashboard';
        case 'my-attendance': return 'My Attendance';
        case 'my-payslips': return 'My Payslips';
        case 'my-leaves': return 'My Leaves';
        case 'profile': return 'Profile & Settings';
        default: return 'PayrollPro';
      }
    }

    // Admin/HR titles
    switch (currentView) {
      case 'dashboard': return 'Dashboard';
      case 'employees': return 'Employee Management';
      case 'shifts': return 'Shift Management';
      case 'attendance': return 'Attendance Tracker';
      case 'leaves': return 'Leave Management';
      case 'payroll': return 'Payroll System';
      case 'reports': return 'Reports & Analytics';
      case 'payroll-policy': return 'Payroll Policy Settings';
      case 'attendance-policy': return 'Attendance Policy Settings';
      case 'workflows': return 'Workflow Management';
      case 'attendance-reconciliation': return 'Attendance Reconciliation';
      default: return 'PayrollPro';
    }
  }

  return (
    <div className="flex h-screen w-full bg-background-light overflow-hidden">
      <Sidebar
        currentView={currentView}
        onChangeView={setCurrentView}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      <div className="flex flex-1 flex-col h-full overflow-hidden relative">
        <TopBar title={getTitle()} onMenuClick={() => setIsSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto scroll-smooth">
          {renderView()}
        </main>
      </div>
    </div>
  );
};

export default App;