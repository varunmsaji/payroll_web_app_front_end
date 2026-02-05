import React, { useState, useEffect, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Search, 
  PieChart, 
  Clock, 
  Lock, 
  AlertTriangle, 
  CheckCircle2, 
  RefreshCw, 
  Calendar as CalendarIcon,
  Moon,
  Sun,
  Loader2
} from 'lucide-react';

// --- Configuration Constants ---

const DEFAULT_API_BASE_URL = "http://localhost:8000/hrms/attendance"; 

const STATUS_STYLES: Record<string, string> = {
  'Present': 'text-green-800 bg-green-100 dark:text-green-200 dark:bg-green-500/20',
  'Absent': 'text-red-800 bg-red-100 dark:text-red-200 dark:bg-red-500/20',
  'Half Day': 'text-yellow-800 bg-yellow-100 dark:text-yellow-200 dark:bg-yellow-500/20',
  'Short Hours': 'text-orange-800 bg-orange-100 dark:text-orange-200 dark:bg-orange-500/20',
  'On Leave': 'text-gray-800 bg-gray-100 dark:text-gray-200 dark:bg-gray-500/20',
  'Week Off': 'text-purple-800 bg-purple-100 dark:text-purple-200 dark:bg-purple-500/20',
  'Holiday': 'text-sky-800 bg-sky-100 dark:text-sky-200 dark:bg-sky-500/20',
  'Locked': 'text-gray-800 bg-gray-200 dark:text-gray-200 dark:bg-gray-600/30',
};

// --- Helper Functions ---

const formatTime = (isoString?: string | null): string => {
  if (!isoString) return '';
  if (isoString.includes('T') || isoString.includes(' ')) {
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  return isoString.substring(0, 5); 
};

// --- Sub-Components ---

const StatusBadge = ({ status }: {status: string}) => (
  <span className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${STATUS_STYLES[status] || STATUS_STYLES['Present']}`}>
    {status}
  </span>
);

const CalendarCell = ({ day, isSelected, onClick }: {day: any, isSelected: boolean, onClick: ()=>void}) => {
  const getBgColor = () => {
    if (!day.isCurrentMonth) return 'bg-[#f6f7f8] dark:bg-[#111921]';
    if (day.isLocked) return 'bg-gray-100 dark:bg-gray-800/50';
    if (day.status === 'Week Off') return 'bg-purple-50 dark:bg-purple-900/20';
    if (day.status === 'Holiday') return 'bg-sky-50 dark:bg-sky-900/20';
    return 'bg-white dark:bg-[#0D131A]';
  };

  const getTextColor = () => {
    if (!day.isCurrentMonth) return 'text-gray-400 dark:text-gray-600';
    if (day.isLocked) return 'text-gray-500 dark:text-gray-400';
    return 'text-gray-900 dark:text-gray-100';
  };

  return (
    <div 
      onClick={onClick}
      className={`
        relative flex flex-col p-2 cursor-pointer min-h-[100px] transition-all
        ${getBgColor()} 
        ${getTextColor()} 
        ${isSelected ? 'ring-2 ring-inset ring-[#197fe6] z-10' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}
      `}
    >
      <div className="flex justify-between items-start">
        <span className="text-sm font-medium">{day.date}</span>
        {day.isLocked && <Lock className="w-3 h-3 text-gray-400" />}
      </div>
      
      {day.isCurrentMonth && day.status && (
        <div className="mt-2 flex flex-col gap-1">
          <StatusBadge status={day.status} />
          {day.checkIn && (
            <div className="flex items-center gap-1 mt-1">
              <Clock className="w-3 h-3 opacity-50" />
              <span className="text-[10px] opacity-70">
                {formatTime(day.checkIn)} - {day.checkOut ? formatTime(day.checkOut) : '...'}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const EditPanel = ({ day, employee, onRecalculate, onSave }: {day:any, employee: any, onRecalculate:()=>void, onSave: (data: any) => void}) => {
  const [formData, setFormData] = useState({
    check_in: '',
    check_out: '',
    status: 'Present',
    net_hours: 0
  });

  useEffect(() => {
    setFormData({
      check_in: day.checkIn ? formatTime(day.checkIn) : '',
      check_out: day.checkOut ? formatTime(day.checkOut) : '',
      status: day.status || 'Absent',
      net_hours: day.netHours || 0
    });
  }, [day]);

  return (
     <div className="flex h-full flex-col p-6">
        <div className="mb-6">
           <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
             Edit Attendance
           </h3>
           <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              {employee.name} • <span className="font-medium text-[#197fe6]">{day.fullDate}</span>
           </p>
        </div>

        {day.isLocked && (
           <div className="mb-6 rounded-lg bg-yellow-50 dark:bg-yellow-500/10 border border-yellow-200 dark:border-yellow-500/20 p-4 flex gap-3 items-start">
              <AlertTriangle className="w-5 h-5 text-yellow-600 dark:text-yellow-500 shrink-0 mt-0.5" />
              <div>
                 <h4 className="text-sm font-bold text-yellow-800 dark:text-yellow-400">Attendance Locked</h4>
                 <p className="text-xs text-yellow-700 dark:text-yellow-500/80 mt-1">
                    This date has been processed for payroll. Edits are disabled.
                 </p>
              </div>
           </div>
        )}

        <div className={`space-y-6 ${day.isLocked ? 'opacity-60 pointer-events-none' : ''}`}>
           <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                 <label className="text-xs font-semibold text-gray-500 uppercase">Check In</label>
                 <div className="relative">
                    <input 
                      type="time" 
                      value={formData.check_in}
                      onChange={(e) => setFormData({...formData, check_in: e.target.value})}
                      className="block w-full rounded-lg border-gray-300 dark:border-gray-700 bg-white dark:bg-[#0D131A] text-gray-900 dark:text-white shadow-sm focus:border-[#197fe6] focus:ring-[#197fe6] text-sm py-2.5"
                    />
                 </div>
              </div>
              <div className="space-y-1.5">
                 <label className="text-xs font-semibold text-gray-500 uppercase">Check Out</label>
                 <div className="relative">
                    <input 
                      type="time" 
                      value={formData.check_out}
                      onChange={(e) => setFormData({...formData, check_out: e.target.value})}
                      className="block w-full rounded-lg border-gray-300 dark:border-gray-700 bg-white dark:bg-[#0D131A] text-gray-900 dark:text-white shadow-sm focus:border-[#197fe6] focus:ring-[#197fe6] text-sm py-2.5"
                    />
                 </div>
              </div>
           </div>

           <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-500 uppercase">Status</label>
              <select 
                value={formData.status}
                onChange={(e) => setFormData({...formData, status: e.target.value})}
                className="block w-full rounded-lg border-gray-300 dark:border-gray-700 bg-white dark:bg-[#0D131A] text-gray-900 dark:text-white shadow-sm focus:border-[#197fe6] focus:ring-[#197fe6] text-sm py-2.5"
              >
                 {Object.keys(STATUS_STYLES).filter(s => s !== 'Locked').map(status => (
                    <option key={status} value={status}>{status}</option>
                 ))}
              </select>
           </div>

           <div className="rounded-xl bg-white dark:bg-[#0D131A] p-4 border border-gray-200 dark:border-gray-700/50 shadow-sm flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-500/10 flex items-center justify-center text-[#197fe6]">
                    <Clock className="w-5 h-5" />
                 </div>
                 <div>
                    <p className="text-xs text-gray-500">Net Hours</p>
                    <input 
                      type="number"
                      step="0.5"
                      value={formData.net_hours}
                      onChange={(e) => setFormData({...formData, net_hours: parseFloat(e.target.value)})}
                      className="text-sm font-bold text-gray-900 dark:text-white w-20 bg-transparent border-b border-gray-200 focus:outline-none focus:border-[#197fe6]"
                    />
                 </div>
              </div>
              <button onClick={onRecalculate} className="text-xs font-semibold text-[#197fe6] hover:underline flex items-center gap-1">
                 <RefreshCw className="w-3 h-3" /> Recalc
              </button>
           </div>
        </div>

        <div className="mt-auto pt-8 space-y-3">
           <button 
              disabled={day.isLocked}
              onClick={() => onSave(formData)}
              className={`w-full h-11 rounded-lg font-bold text-sm shadow-md transition-all flex items-center justify-center gap-2
              ${day.isLocked 
                 ? 'bg-gray-300 text-gray-500 cursor-not-allowed dark:bg-gray-800 dark:text-gray-600' 
                 : 'bg-[#197fe6] text-white hover:bg-blue-600 hover:shadow-blue-500/20'}`
              }
           >
              <CheckCircle2 className="w-4 h-4" />
              Save Changes
           </button>
           <button className="w-full h-11 rounded-lg font-bold text-sm text-gray-700 dark:text-gray-300 bg-white dark:bg-[#0D131A] border border-gray-300 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
              Cancel
           </button>
        </div>
     </div>
  );
};

// --- Main Exported Component ---

export const AttendanceReconciliation: React.FC<{ 
  apiBaseUrl?: string;
  className?: string;
}> = ({ 
  apiBaseUrl = DEFAULT_API_BASE_URL,
  className = "" 
}) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<any | null>(null);
  const [selectedDay, setSelectedDay] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [attendanceData, setAttendanceData] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0); 

  // --- API Integrations ---

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const res = await fetch(`${apiBaseUrl}/employees`);
        if (!res.ok) throw new Error("Failed to fetch employees");
        const data = await res.json();
        
        const formattedEmployees = data.map((emp: any, index: number) => ({
          id: emp.employee_id,
          renderKey: `${emp.employee_id}_${index}`, 
          name: `${emp.first_name} ${emp.last_name}`,
          role: `${emp.department || 'General'}, ${emp.shift_name || 'Standard'}`,
          status: 'active',
          img: `https://ui-avatars.com/api/?name=${emp.first_name}+${emp.last_name}&background=random`
        }));
        
        setEmployees(formattedEmployees);
        if (formattedEmployees.length > 0) {
          setSelectedEmployee(formattedEmployees[0]);
        }
      } catch (error) {
        console.error("Error fetching employees:", error);
      }
    };
    fetchEmployees();
  }, [apiBaseUrl]);

  useEffect(() => {
    if (!selectedEmployee) return;

    const fetchAttendance = async () => {
      setLoading(true);
      const year = currentDate.getFullYear();
      const month = currentDate.getMonth() + 1;
      
      const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
      const daysInMonth = new Date(year, month, 0).getDate();
      const endDate = `${year}-${String(month).padStart(2, '0')}-${daysInMonth}`;

      try {
        const res = await fetch(`${apiBaseUrl}/calendar/${selectedEmployee.id}?start_date=${startDate}&end_date=${endDate}`);
        const data = await res.json();
        
        const dataMap: Record<string, any> = {};
        if (Array.isArray(data)) {
          data.forEach(record => {
             const dateStr = typeof record.date === 'string' ? record.date : new Date(record.date).toISOString().split('T')[0];
             dataMap[dateStr] = record;
          });
        }
        setAttendanceData(dataMap);
      } catch (error) {
        console.error("Error fetching attendance:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAttendance();
  }, [currentDate, selectedEmployee, refreshTrigger, apiBaseUrl]);

  const calendarGrid = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = new Date(year, month, 1).getDay(); // 0 = Sunday
    
    const days = [];
    
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      days.push({ date: prevMonthDays - i, isCurrentMonth: false, fullDate: null });
    }
    
    for (let i = 1; i <= daysInMonth; i++) {
      const fullDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const record = attendanceData[fullDate];

      days.push({ 
        date: i, 
        isCurrentMonth: true, 
        fullDate,
        status: record?.status || null, 
        checkIn: record?.check_in,
        checkOut: record?.check_out,
        netHours: record?.net_hours || 0,
        isLocked: record?.is_payroll_locked || false,
        rawRecord: record 
      });
    }

    const remainingCells = 42 - days.length;
    for (let i = 1; i <= remainingCells; i++) {
      days.push({ date: i, isCurrentMonth: false, fullDate: null });
    }
    
    return days;
  }, [currentDate, attendanceData]);

  const handleRecalculate = async () => {
    if (!selectedEmployee || !selectedDay) return;
    try {
      setLoading(true);
      await fetch(`${apiBaseUrl}/recalculate/${selectedEmployee.id}?dt=${selectedDay.fullDate}`, {
        method: 'POST'
      });
      setRefreshTrigger(prev => prev + 1); 
    } catch (e) {
      console.error(e);
      alert("Recalculation failed");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (updatedData: any) => {
    if (!selectedEmployee || !selectedDay) return;
    try {
      setLoading(true);
      const res = await fetch(`${apiBaseUrl}/override/${selectedEmployee.id}?dt=${selectedDay.fullDate}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedData)
      });
      
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Update failed");
      }
      
      setRefreshTrigger(prev => prev + 1); 
    } catch (e: any) {
      console.error(e);
      alert(`Error: ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handlePrevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  const handleNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const monthName = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });

  const filteredEmployees = employees.filter(emp => 
    emp.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className={`h-full w-full flex flex-col font-sans text-gray-800 dark:text-gray-200 bg-[#f6f7f8] dark:bg-[#111921] ${isDarkMode ? 'dark' : ''} ${className}`}>
      
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between border-b border-gray-200 dark:border-gray-700/50 bg-[#f6f7f8] dark:bg-[#111921] px-6 py-3">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-[#197fe6] rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
             <PieChart className="w-6 h-6" />
          </div>
          <div>
             <h1 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">Attendance Manager</h1>
             <p className="text-xs text-gray-500 dark:text-gray-400">HR Operations Portal</p>
          </div>
        </div>

        <div className="flex items-center gap-4 bg-white dark:bg-[#0D131A] rounded-lg p-1 border border-gray-200 dark:border-gray-700 shadow-sm">
           <button onClick={handlePrevMonth} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
             <ChevronLeft className="w-5 h-5 text-gray-500" />
           </button>
           <span className="min-w-[140px] text-center text-sm font-semibold text-gray-900 dark:text-white">{monthName}</span>
           <button onClick={handleNextMonth} className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
             <ChevronRight className="w-5 h-5 text-gray-500" />
           </button>
        </div>

        <div className="flex items-center gap-4">
          <button onClick={() => setIsDarkMode(!isDarkMode)} className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-gray-800 text-gray-500 transition-colors">
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold">
            AD
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden relative">
        
        {loading && (
          <div className="absolute inset-0 bg-white/50 dark:bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm">
             <Loader2 className="w-8 h-8 text-[#197fe6] animate-spin" />
          </div>
        )}

        {/* Employee List */}
        <aside className="flex w-80 shrink-0 flex-col border-r border-gray-200 dark:border-gray-700/50 bg-[#f6f7f8] dark:bg-[#111921]">
          <div className="p-4">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="w-5 h-5 text-gray-400 group-focus-within:text-[#197fe6]" />
              </div>
              <input
                className="block w-full rounded-lg border-0 bg-white dark:bg-[#0D131A] py-2.5 pl-10 pr-3 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:ring-2 focus:ring-[#197fe6] shadow-sm transition-all"
                placeholder="Search Employees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
          
          <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-1">
            {filteredEmployees.map(employee => (
              <button
                key={employee.renderKey} 
                onClick={() => setSelectedEmployee(employee)}
                className={`flex w-full items-center gap-4 rounded-xl px-3 py-3 text-left transition-all duration-200 border border-transparent
                  ${selectedEmployee?.id === employee.id 
                    ? 'bg-white dark:bg-[#0D131A] shadow-md border-gray-100 dark:border-gray-800' 
                    : 'hover:bg-white/50 dark:hover:bg-white/5'
                  }
                `}
              >
                <div className="relative shrink-0">
                  <img src={employee.img} alt="" className="h-10 w-10 rounded-full object-cover bg-gray-200" />
                  <span className={`absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-[#f6f7f8] dark:ring-[#111921] ${employee.status === 'active' ? 'bg-green-500' : 'bg-gray-400'}`} />
                </div>
                <div className="flex flex-col overflow-hidden">
                  <span className={`truncate text-sm font-semibold ${selectedEmployee?.id === employee.id ? 'text-[#197fe6]' : 'text-gray-900 dark:text-white'}`}>
                    {employee.name}
                  </span>
                  <span className="truncate text-xs text-gray-500 dark:text-gray-400">
                    {employee.role}
                  </span>
                </div>
              </button>
            ))}
          </nav>
        </aside>

        {/* Calendar Grid */}
        <main className="flex flex-1 flex-col bg-white dark:bg-[#0D131A] border-l border-r border-gray-200 dark:border-gray-700/50">
          <div className="grid grid-cols-7 text-center text-[11px] font-bold text-gray-400 uppercase tracking-wider bg-white dark:bg-[#0D131A] border-b border-gray-200 dark:border-gray-700/50">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="py-3">{day}</div>
            ))}
          </div>
          
          <div className="grid flex-1 grid-cols-7 grid-rows-6 gap-px bg-gray-200 dark:bg-gray-700/50 overflow-hidden">
             {calendarGrid.map((day, idx) => (
                <CalendarCell
                   key={idx}
                   day={day}
                   isSelected={selectedDay && selectedDay.date === day.date && day.isCurrentMonth}
                   onClick={() => day.isCurrentMonth && setSelectedDay(day)}
                />
             ))}
          </div>
        </main>

        {/* Edit Panel */}
        <aside className="flex w-96 shrink-0 flex-col bg-[#f6f7f8] dark:bg-[#111921] overflow-y-auto">
          {selectedDay && selectedDay.isCurrentMonth && selectedEmployee ? (
             <EditPanel 
                day={selectedDay} 
                employee={selectedEmployee} 
                onRecalculate={handleRecalculate}
                onSave={handleSave}
             />
          ) : (
             <div className="flex-1 flex flex-col items-center justify-center text-gray-400 p-8 text-center opacity-50">
                <CalendarIcon className="w-16 h-16 mb-4 text-gray-300 dark:text-gray-700" />
                <p className="font-medium">Select a date to view details</p>
             </div>
          )}
        </aside>
      </div>
    </div>
  );
};
