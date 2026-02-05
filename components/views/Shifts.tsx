
import React, { useState, useEffect } from 'react';
import { Icon } from '../Icon';
import api from '../../lib/api';

// --- Interfaces ---

interface Shift {
  shift_id: number;
  shift_name: string;
  start_time: string;
  end_time: string;
  is_night_shift: boolean;
  break_start: string | null;
  break_end: string | null;
  break_minutes: number;
  is_active: boolean;
  created_at: string;
}

interface ShiftEmployee {
  employee_id: number;
  name: string;
  department: string;
  role: string;
}

interface EmployeeOption {
  employee_id: number;
  first_name: string;
  last_name: string;
}

interface RosterEntry {
  employee_id: number;
  first_name: string;
  last_name: string;
  department: string;
  designation: string;
  shift_id: number;
  shift_name: string;
  start_time: string;
  end_time: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
}

interface ToastState {
  show: boolean;
  msg: string;
  type: 'success' | 'error';
}

// --- Helper Components ---

const Toast = ({ msg, type, show }: { msg: string, type: 'success' | 'error', show: boolean }) => {
  if (!show) return null;
  return (
    <div className={`fixed top-24 right-6 z-50 px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 animate-slide-in border ${type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
      }`}>
      <Icon name={type === 'success' ? 'check_circle' : 'alert_circle'} className="text-lg" />
      <p className="text-sm font-bold">{msg}</p>
    </div>
  );
};

export const Shifts: React.FC = () => {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0 });
  const [employeesList, setEmployeesList] = useState<EmployeeOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'definitions' | 'roster'>('definitions');
  const [toast, setToast] = useState<ToastState>({ show: false, msg: '', type: 'success' });

  // Roster State
  const [rosterDate, setRosterDate] = useState(new Date().toISOString().split('T')[0]);
  const [rosterData, setRosterData] = useState<Record<string, RosterEntry[]>>({});

  // Drawer State
  const [selectedShift, setSelectedShift] = useState<Shift | null>(null);
  const [shiftEmployees, setShiftEmployees] = useState<ShiftEmployee[]>([]);
  const [isLoadingEmployees, setIsLoadingEmployees] = useState(false);
  const [showEmployeesDrawer, setShowEmployeesDrawer] = useState(false);

  // Modal State
  const [isShiftModalOpen, setIsShiftModalOpen] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');

  const [shiftForm, setShiftForm] = useState({
    shift_id: 0,
    shift_name: '',
    start_time: '',
    end_time: '',
    is_night_shift: false,
    break_start: '',
    break_end: '',
    break_minutes: 0
  });

  const [assignForm, setAssignForm] = useState({
    employee_id: '',
    shift_id: '',
    effective_from: new Date().toISOString().split('T')[0]
  });

  // --- Effects ---

  useEffect(() => {
    fetchShifts();
    fetchEmployeesList();
  }, []);

  useEffect(() => {
    if (activeTab === 'roster') {
      fetchRoster();
    }
  }, [rosterDate, activeTab]);

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ show: true, msg, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
  };

  // --- API Calls ---

  const fetchShifts = async (page = 1) => {
    setIsLoading(true);

    try {
      const res = await api.get('/hrms/shifts/', {
        params: { page, limit: 20, include_inactive: true }
      });
      const data = res.data;
      setShifts(data.data || []);
      setPagination({ page: data.page, limit: data.limit, total: data.total });
    } catch (error: any) {
      console.error("Error fetching shifts:", error.response?.data?.detail || error.message);
      showToast("Failed to load shifts", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchEmployeesList = async () => {
    try {
      const res = await api.get('/hrms/employees');
      setEmployeesList(res.data.data || []);
    } catch (error: any) {
      console.error("Error fetching employees list:", error.response?.data?.detail || error.message);
    }
  };

  const fetchRoster = async () => {
    setIsLoading(true);
    try {
      const res = await api.get('/hrms/shifts/roster', { params: { date_: rosterDate } });
      const data: RosterEntry[] = res.data;

      const grouped = data.reduce((acc, entry) => {
        const { shift_name } = entry;
        if (!acc[shift_name]) {
          acc[shift_name] = [];
        }
        acc[shift_name].push(entry);
        return acc;
      }, {} as Record<string, RosterEntry[]>);

      setRosterData(grouped);
    } catch (error: any) {
      console.error("Error fetching roster:", error.response?.data?.detail || error.message);
      showToast("Failed to load daily roster", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchShiftEmployees = async (shiftId: number) => {
    setIsLoadingEmployees(true);
    try {
      const res = await api.get(`/hrms/shifts/${shiftId}/employees`);
      setShiftEmployees(res.data.map((e: any) => ({
        employee_id: e.employee_id,
        name: `${e.first_name} ${e.last_name}`,
        department: e.department,
        role: e.designation
      })));
    } catch (error: any) {
      console.error("Error fetching shift employees:", error.response?.data?.detail || error.message);
    } finally {
      setIsLoadingEmployees(false);
    }
  };

  // --- Handlers ---

  const openShiftModal = (mode: 'create' | 'edit', shift: Shift | null = null) => {
    setModalMode(mode);
    if (mode === 'edit' && shift) {
      setShiftForm({
        shift_id: shift.shift_id,
        shift_name: shift.shift_name,
        start_time: shift.start_time,
        end_time: shift.end_time,
        is_night_shift: shift.is_night_shift,
        break_start: shift.break_start || '',
        break_end: shift.break_end || '',
        break_minutes: shift.break_minutes || 0
      });
    } else {
      setShiftForm({
        shift_id: 0,
        shift_name: '',
        start_time: '',
        end_time: '',
        is_night_shift: false,
        break_start: '',
        break_end: '',
        break_minutes: 0
      });
    }
    setIsShiftModalOpen(true);
  };

  // ✅ Updated Create/Update Logic
  const handleSaveShift = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = modalMode === 'create' ? 'post' : 'put';
    const url = modalMode === 'create' ? '/hrms/shifts/' : `/hrms/shifts/${shiftForm.shift_id}`;

    // Prepare payload (exclude shift_id for CREATE)
    const payload = modalMode === 'create'
      ? {
        shift_name: shiftForm.shift_name,
        start_time: shiftForm.start_time,
        end_time: shiftForm.end_time,
        is_night_shift: shiftForm.is_night_shift,
        break_start: shiftForm.break_start || null,
        break_end: shiftForm.break_end || null,
        break_minutes: Number(shiftForm.break_minutes)
      }
      : shiftForm;

    try {
      await api[method](url, payload);

      setIsShiftModalOpen(false);
      fetchShifts();
      showToast(modalMode === 'create' ? "Shift created successfully" : "Shift updated successfully", "success");
    } catch (error: any) {
      console.error("Error saving shift:", error);
      showToast(error.response?.data?.detail || "Failed to save shift", "error");
    }
  };

  const handleDeleteShift = async (id: number) => {
    if (!window.confirm("Are you sure you want to archive this shift?")) return;
    try {
      await api.delete(`/hrms/shifts/${id}`);
      fetchShifts(pagination.page);
      showToast("Shift archived successfully", "success");
    } catch (error: any) {
      console.error("Error deleting shift:", error);
      showToast(error.response?.data?.detail || "Failed to archive shift", "error");
    }
  };

  // ✅ Updated Assign Shift Logic
  const handleAssignShift = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!assignForm.employee_id || !assignForm.shift_id || !assignForm.effective_from) {
      showToast("Please fill all fields", "error");
      return;
    }

    try {
      await api.post('/hrms/shifts/assign', {
        employee_id: Number(assignForm.employee_id),
        shift_id: Number(assignForm.shift_id),
        effective_from: assignForm.effective_from
      });

      setIsAssignModalOpen(false);
      setAssignForm({
        employee_id: '',
        shift_id: '',
        effective_from: new Date().toISOString().split('T')[0]
      });
      showToast("Shift assigned successfully", "success");
      if (activeTab === 'roster') fetchRoster(); // Refresh roster if active
    } catch (error: any) {
      console.error("Error assigning shift:", error);
      showToast(error.response?.data?.detail || "Failed to assign shift", "error");
    }
  };

  const handleViewRoster = (shift: Shift) => {
    setSelectedShift(shift);
    setShowEmployeesDrawer(true);
    fetchShiftEmployees(shift.shift_id);
  };

  return (
    <div className="p-6 md:p-8 h-full flex flex-col gap-6 animate-fade-in relative">
      <Toast {...toast} />

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-gray-900 tracking-tight">Shift Management</h2>
          <p className="text-gray-500 mt-1">Define work schedules and view daily employee rosters.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => openShiftModal('create')} className="bg-primary hover:bg-primary-dark text-white px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-colors shadow-sm">
            <Icon name="add" /> Create Shift
          </button>
          <button onClick={() => setIsAssignModalOpen(true)} className="bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg font-bold text-sm flex items-center gap-2 transition-colors shadow-sm">
            <Icon name="person_add" /> Assign Shift
          </button>
        </div>
      </div>

      <div className="flex border-b border-gray-200">
        <button onClick={() => setActiveTab('definitions')} className={`px-6 py-3 text-sm font-medium border-b-2 ${activeTab === 'definitions' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          Shift Definitions
        </button>
        <button onClick={() => setActiveTab('roster')} className={`px-6 py-3 text-sm font-medium border-b-2 ${activeTab === 'roster' ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}>
          Daily Roster
        </button>
      </div>

      {activeTab === 'definitions' && (
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden flex-1 flex flex-col">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase text-xs">
                <tr>
                  <th className="px-6 py-4">Shift Name</th>
                  <th className="px-6 py-4">Timings</th>
                  <th className="px-6 py-4">Break</th>
                  <th className="px-6 py-4 text-center">Type</th>
                  <th className="px-6 py-4 text-center">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {isLoading ? <tr><td colSpan={6} className="p-8 text-center text-gray-400">Loading shifts...</td></tr> :
                  shifts.map(shift => (
                    <tr key={shift.shift_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 font-bold text-gray-900">{shift.shift_name}</td>
                      <td className="px-6 py-4 font-mono">{shift.start_time.substring(0, 5)} - {shift.end_time.substring(0, 5)}</td>
                      <td className="px-6 py-4 font-mono text-gray-500">{shift.break_minutes}m ({shift.break_start?.substring(0, 5)}-{shift.break_end?.substring(0, 5)})</td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase ${shift.is_night_shift ? 'bg-indigo-100 text-indigo-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {shift.is_night_shift ? 'Night' : 'Day'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase ${shift.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                          {shift.is_active ? 'Active' : 'Archived'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => handleViewRoster(shift)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500" title="View Assigned Employees"><Icon name="groups" /></button>
                          <button onClick={() => openShiftModal('edit', shift)} className="p-1.5 rounded-md hover:bg-gray-100 text-gray-500" title="Edit Shift"><Icon name="edit" /></button>
                          <button onClick={() => handleDeleteShift(shift.shift_id)} className="p-1.5 rounded-md hover:bg-red-50 text-red-500" title="Archive Shift"><Icon name="archive" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'roster' && (
        <div className="flex-1 flex flex-col gap-4">
          <div className="bg-white p-3 rounded-xl border border-gray-200 shadow-sm w-fit self-start">
            <label className="text-sm font-bold text-gray-700 mr-2">Select Roster Date:</label>
            <input type="date" value={rosterDate} onChange={e => setRosterDate(e.target.value)} className="rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary" />
          </div>
          {isLoading ? <div className="text-center py-10">Loading Roster...</div> :
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {Object.keys(rosterData).map(shiftName => (
                <div key={shiftName} className="bg-white rounded-xl border border-gray-200 shadow-sm">
                  <div className="p-4 bg-gray-50 border-b border-gray-200">
                    <h4 className="font-bold text-gray-800">{shiftName}</h4>
                    {rosterData[shiftName][0] && (
                      <p className="text-xs text-gray-500">{rosterData[shiftName][0].start_time.substring(0, 5)} - {rosterData[shiftName][0].end_time.substring(0, 5)}</p>
                    )}
                  </div>
                  <div className="p-4 space-y-3">
                    {rosterData[shiftName].map(emp => (
                      <div key={emp.employee_id} className="flex gap-3 items-center p-2 rounded-lg bg-gray-50">
                        <img src={`https://ui-avatars.com/api/?name=${emp.first_name}+${emp.last_name}&background=random`} className="size-8 rounded-full" alt="" />
                        <div>
                          <p className="text-sm font-bold text-gray-900">{emp.first_name} {emp.last_name}</p>
                          <p className="text-xs text-gray-500">{emp.designation} • {emp.department}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {Object.keys(rosterData).length === 0 && (
                <div className="col-span-full text-center py-12 text-gray-400">
                  No employees assigned to shifts for this date.
                </div>
              )}
            </div>
          }
        </div>
      )}

      {/* --- CREATE / EDIT SHIFT MODAL --- */}
      {isShiftModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden animate-slide-up">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-900">{modalMode === 'create' ? 'Create New Shift' : 'Edit Shift'}</h3>
              <button onClick={() => setIsShiftModalOpen(false)} className="text-gray-400 hover:text-gray-600"><Icon name="close" /></button>
            </div>
            <form onSubmit={handleSaveShift} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Shift Name</label>
                <input required type="text" value={shiftForm.shift_name} onChange={e => setShiftForm({ ...shiftForm, shift_name: e.target.value })} className="w-full rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary" placeholder="e.g. Morning Shift" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Start Time</label>
                  <input required type="time" value={shiftForm.start_time} onChange={e => setShiftForm({ ...shiftForm, start_time: e.target.value })} step="1" className="w-full rounded-lg border-gray-300 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1">End Time</label>
                  <input required type="time" value={shiftForm.end_time} onChange={e => setShiftForm({ ...shiftForm, end_time: e.target.value })} step="1" className="w-full rounded-lg border-gray-300 text-sm" />
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-3">
                <p className="text-xs font-bold text-gray-500 uppercase">Break Configuration</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Break Start</label>
                    <input type="time" value={shiftForm.break_start} onChange={e => setShiftForm({ ...shiftForm, break_start: e.target.value })} className="w-full rounded-lg border-gray-300 text-xs" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-500 mb-1">Break End</label>
                    <input type="time" value={shiftForm.break_end} onChange={e => setShiftForm({ ...shiftForm, break_end: e.target.value })} className="w-full rounded-lg border-gray-300 text-xs" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Total Break Duration (minutes)</label>
                  <input type="number" value={shiftForm.break_minutes} onChange={e => setShiftForm({ ...shiftForm, break_minutes: Number(e.target.value) })} className="w-full rounded-lg border-gray-300 text-xs" />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input type="checkbox" id="nightShift" checked={shiftForm.is_night_shift} onChange={e => setShiftForm({ ...shiftForm, is_night_shift: e.target.checked })} className="rounded text-primary focus:ring-primary" />
                <label htmlFor="nightShift" className="text-sm font-medium text-gray-700">Is Night Shift?</label>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsShiftModalOpen(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary-dark">Save Shift</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- ASSIGN SHIFT MODAL --- */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-slide-up">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center bg-gray-50">
              <h3 className="text-lg font-bold text-gray-900">Assign Shift</h3>
              <button onClick={() => setIsAssignModalOpen(false)} className="text-gray-400 hover:text-gray-600"><Icon name="close" /></button>
            </div>
            <form onSubmit={handleAssignShift} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Select Employee</label>
                <select
                  required
                  value={assignForm.employee_id}
                  onChange={e => setAssignForm({ ...assignForm, employee_id: e.target.value })}
                  className="w-full rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary"
                >
                  <option value="">-- Choose Employee --</option>
                  {employeesList.map(emp => (
                    <option key={emp.employee_id} value={emp.employee_id}>{emp.first_name} {emp.last_name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Select Shift</label>
                <select
                  required
                  value={assignForm.shift_id}
                  onChange={e => setAssignForm({ ...assignForm, shift_id: e.target.value })}
                  className="w-full rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary"
                >
                  <option value="">-- Choose Shift --</option>
                  {shifts.filter(s => s.is_active).map(shift => (
                    <option key={shift.shift_id} value={shift.shift_id}>{shift.shift_name} ({shift.start_time.substring(0, 5)} - {shift.end_time.substring(0, 5)})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Effective From</label>
                <input
                  required
                  type="date"
                  value={assignForm.effective_from}
                  onChange={e => setAssignForm({ ...assignForm, effective_from: e.target.value })}
                  className="w-full rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary"
                />
              </div>
              <div className="pt-4 flex justify-end gap-3">
                <button type="button" onClick={() => setIsAssignModalOpen(false)} className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-bold text-gray-700 hover:bg-gray-50">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-primary text-white rounded-lg text-sm font-bold hover:bg-primary-dark">Assign</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- SIDE DRAWER: SHIFT ROSTER --- */}
      {showEmployeesDrawer && selectedShift && (
        <div className="absolute inset-y-0 right-0 w-full md:w-96 bg-white shadow-2xl border-l border-gray-200 z-20 flex flex-col animate-slide-in">
          <div className="p-6 border-b border-gray-200 bg-gray-50 flex justify-between items-start">
            <div>
              <h3 className="text-lg font-bold text-gray-900">{selectedShift.shift_name}</h3>
              <p className="text-sm text-gray-500">{selectedShift.start_time.substring(0, 5)} - {selectedShift.end_time.substring(0, 5)}</p>
            </div>
            <button onClick={() => setShowEmployeesDrawer(false)} className="text-gray-400 hover:text-gray-600"><Icon name="close" /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-2">
            <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">Assigned Employees</h4>
            {isLoadingEmployees ? <p className="text-center text-gray-400">Loading...</p> :
              shiftEmployees.length === 0 ? <p className="text-center text-gray-400 italic">No employees assigned.</p> :
                shiftEmployees.map(emp => (
                  <div key={emp.employee_id} className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 hover:bg-gray-50">
                    <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                      {emp.name?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-900">{emp.name}</p>
                      <p className="text-xs text-gray-500">{emp.role} • {emp.department}</p>
                    </div>
                  </div>
                ))
            }
          </div>
        </div>
      )}

    </div>
  );
};
