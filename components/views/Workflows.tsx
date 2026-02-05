import React, { useState, useEffect } from 'react';
import { Icon } from '../Icon';
import api from '../../lib/api';

// --- Types ---
interface Workflow {
  id: number;
  name: string;
  module: string;
  is_active: boolean;
  steps: Step[];
}

interface Step {
  id?: number;
  step_order: number;
  role: string;
  is_final: boolean;
}

interface ApprovalItem {
  id: number;
  module: string;
  request_id: number;
  status: string;
  created_at: string;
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

// --- Sub-Views ---

// 1. Workflow List
const WorkflowList = ({ showToast }: { showToast: (m: string, t: 'success' | 'error') => void }) => {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWorkflows = async () => {
    try {
      const res = await api.get('/workflow/all');
      setWorkflows(res.data);
    } catch (err: any) {
      console.error(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchWorkflows(); }, []);

  const handleAction = async (id: number, action: 'activate' | 'deactivate' | 'delete') => {
    const method = action === 'delete' ? 'delete' : 'post';
    const url = action === 'delete' ? `/workflow/${id}` : `/workflow/${action}/${id}`;

    try {
      await api[method](url);
      showToast(`Workflow ${action}d successfully`, 'success');
      fetchWorkflows();
    } catch (err: any) {
      showToast(err.response?.data?.detail || `Failed to ${action} workflow`, 'error');
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase text-xs">
            <tr>
              <th className="px-6 py-4">Name</th>
              <th className="px-6 py-4">Module</th>
              <th className="px-6 py-4 text-center">Status</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={4} className="p-8 text-center text-gray-500">Loading workflows...</td></tr>
            ) : workflows.length === 0 ? (
              <tr><td colSpan={4} className="p-8 text-center text-gray-500">No workflows found.</td></tr>
            ) : (
              workflows.map((wf) => (
                <tr key={wf.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-bold text-gray-900">{wf.name}</td>
                  <td className="px-6 py-4 capitalize">
                    <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded text-xs font-bold uppercase">{wf.module}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${wf.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}>
                      {wf.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleAction(wf.id, wf.is_active ? 'deactivate' : 'activate')} className={`p-1.5 rounded-md border ${wf.is_active ? 'border-orange-200 text-orange-600 hover:bg-orange-50' : 'border-green-200 text-green-600 hover:bg-green-50'}`} title={wf.is_active ? "Deactivate" : "Activate"}>
                        <Icon name={wf.is_active ? "stop_circle" : "play_circle"} />
                      </button>
                      <button onClick={() => handleAction(wf.id, 'delete')} className="p-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50" title="Delete">
                        <Icon name="trash_2" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// 2. Create Workflow
const WorkflowCreate = ({ showToast }: { showToast: (m: string, t: 'success' | 'error') => void }) => {
  const [name, setName] = useState("");
  const [module, setModule] = useState("leave");
  const [steps, setSteps] = useState<Step[]>([{ step_order: 1, role: "manager", is_final: false }]);
  const [loading, setLoading] = useState(false);

  const addStep = () => {
    setSteps([...steps, { step_order: steps.length + 1, role: "hr", is_final: false }]);
  };

  const removeStep = (idx: number) => {
    if (steps.length === 1) return;
    const newSteps = steps.filter((_, i) => i !== idx).map((s, i) => ({ ...s, step_order: i + 1 }));
    setSteps(newSteps);
  };

  const updateStep = (idx: number, field: keyof Step, value: any) => {
    const copy = [...steps];
    (copy[idx] as any)[field] = value;
    setSteps(copy);
  };

  const handleSave = async () => {
    if (!name.trim()) return showToast("Workflow name is required", "error");
    setLoading(true);
    try {
      await api.post('/workflow/create', { name, module, steps });

      showToast("Workflow created successfully", "success");
      setName("");
      setSteps([{ step_order: 1, role: "manager", is_final: false }]);
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Failed to create workflow", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm p-6">
      <h3 className="text-lg font-bold text-gray-900 mb-6">Design New Workflow</h3>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Workflow Name</label>
          <input
            type="text"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Leave Approval V1"
            className="w-full rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Module</label>
          <select
            value={module}
            onChange={e => setModule(e.target.value)}
            className="w-full rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary"
          >
            <option value="leave">Leave Request</option>
            <option value="payroll">Payroll Process</option>
            <option value="expense">Expense Claim</option>
          </select>
        </div>
      </div>

      <div className="space-y-4 mb-8">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-gray-500 uppercase">Approval Steps</label>
          <button onClick={addStep} className="text-xs font-bold text-primary hover:text-primary-dark flex items-center gap-1">
            <Icon name="add" size={14} /> Add Step
          </button>
        </div>

        <div className="relative border-l-2 border-gray-200 ml-3 space-y-4 pl-6 pb-2">
          {steps.map((s, i) => (
            <div key={i} className="relative bg-gray-50 p-3 rounded-lg border border-gray-200 flex gap-3 items-center">
              <span className="absolute -left-[33px] top-1/2 -translate-y-1/2 size-6 rounded-full bg-white border-2 border-gray-300 flex items-center justify-center text-xs font-bold text-gray-500">
                {s.step_order}
              </span>
              <div className="flex-1">
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Approver Role</label>
                <input
                  type="text"
                  value={s.role}
                  onChange={e => updateStep(i, 'role', e.target.value)}
                  className="w-full rounded-md border-gray-300 text-sm py-1.5 px-2"
                  placeholder="e.g. manager, hr, finance"
                />
              </div>
              <div className="flex flex-col items-center">
                <label className="text-[10px] font-bold text-gray-400 uppercase mb-1">Final?</label>
                <input
                  type="checkbox"
                  checked={s.is_final}
                  onChange={e => updateStep(i, 'is_final', e.target.checked)}
                  className="rounded text-primary focus:ring-primary"
                />
              </div>
              <button onClick={() => removeStep(i)} className="text-gray-400 hover:text-red-500 mt-4">
                <Icon name="trash" size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end pt-4 border-t border-gray-100">
        <button
          onClick={handleSave}
          disabled={loading}
          className="bg-primary hover:bg-primary-dark text-white px-6 py-2 rounded-lg font-bold text-sm shadow-sm transition-colors flex items-center gap-2"
        >
          {loading ? <Icon name="loader_2" className="animate-spin" /> : <Icon name="save" />}
          Save Workflow
        </button>
      </div>
    </div>
  );
};

// 3. Active Preview
const ActiveWorkflowPreview = () => {
  const [module, setModule] = useState("leave");
  const [data, setData] = useState<Workflow | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    setData(null);
    try {
      const res = await api.get(`/workflow/active/${module}`);
      setData(res.data);
    } catch (err: any) {
      console.error(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm mb-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Check Active Workflow</h3>
        <div className="flex gap-4">
          <select
            value={module}
            onChange={e => setModule(e.target.value)}
            className="flex-1 rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary"
          >
            <option value="leave">Leave Request</option>
            <option value="payroll">Payroll Process</option>
          </select>
          <button onClick={fetchData} className="px-4 py-2 bg-gray-900 text-white rounded-lg font-bold text-sm hover:bg-gray-800">
            Check
          </button>
        </div>
      </div>

      {loading && <div className="text-center text-gray-500 py-8">Checking...</div>}

      {data ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden animate-fade-in">
          <div className="p-4 bg-green-50 border-b border-green-100 flex justify-between items-center">
            <div>
              <h4 className="font-bold text-green-900">{data.name}</h4>
              <p className="text-xs text-green-700">Active Configuration</p>
            </div>
            <Icon name="check_circle" className="text-green-600" />
          </div>
          <div className="p-6">
            <div className="relative border-l-2 border-gray-200 ml-4 space-y-6">
              {data.steps.map((s) => (
                <div key={s.id} className="relative pl-8">
                  <span className="absolute -left-[9px] top-0 size-4 rounded-full bg-white border-2 border-primary"></span>
                  <p className="font-bold text-gray-800 uppercase text-sm">Step {s.step_order}</p>
                  <p className="text-gray-600 text-sm">Approver: <span className="font-mono bg-gray-100 px-1 rounded">{s.role}</span></p>
                  {s.is_final && <span className="inline-block mt-1 text-[10px] font-bold text-white bg-blue-600 px-2 py-0.5 rounded-full">Final Approval</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : !loading && (
        <div className="text-center py-8 text-gray-400 bg-gray-50 rounded-xl border border-dashed border-gray-300">
          No active workflow found for this module.
        </div>
      )}
    </div>
  );
};

// 4. Approver Inbox
const ApproverInbox = ({ showToast }: { showToast: (m: string, t: 'success' | 'error') => void }) => {
  const [approverId, setApproverId] = useState(1);
  const [items, setItems] = useState<ApprovalItem[]>([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/workflow/pending/${approverId}`);
      setItems(res.data);
    } catch (err: any) {
      console.error(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (item: ApprovalItem, decision: 'approve' | 'reject') => {
    try {
      await api.post(`/workflow/${item.module}/${item.request_id}/${decision}`, {
        approver_id: approverId,
        remarks: `${decision}d via Dashboard`
      });

      showToast(`Request ${decision}d`, "success");
      load();
    } catch (err: any) {
      showToast(err.response?.data?.detail || "Action failed", "error");
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-4 mb-6 bg-white p-4 rounded-xl border border-gray-200 shadow-sm w-fit">
        <label className="text-sm font-bold text-gray-700">Approver ID:</label>
        <input
          type="number"
          value={approverId}
          onChange={e => setApproverId(Number(e.target.value))}
          className="w-20 rounded-lg border-gray-300 text-sm focus:ring-primary focus:border-primary"
        />
        <button onClick={load} className="px-4 py-2 bg-primary text-white rounded-lg font-bold text-sm hover:bg-primary-dark">
          Load Inbox
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading ? (
          <p className="text-gray-500 col-span-3 text-center">Loading inbox...</p>
        ) : items.length === 0 ? (
          <div className="col-span-3 text-center py-12 text-gray-400 bg-white rounded-xl border border-gray-200 border-dashed">
            <Icon name="inbox" className="text-4xl mb-2 opacity-30" />
            <p>No pending approvals.</p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex flex-col hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start mb-3">
                <span className="bg-purple-50 text-purple-700 px-2 py-1 rounded text-xs font-bold uppercase">{item.module}</span>
                <span className="text-xs text-gray-400 font-mono">#{item.request_id}</span>
              </div>
              <p className="font-bold text-gray-900 mb-1">Request #{item.id}</p>
              <p className="text-xs text-gray-500 mb-6">Submitted: {new Date(item.created_at).toLocaleDateString()}</p>

              <div className="mt-auto grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleDecision(item, 'approve')}
                  className="flex items-center justify-center gap-1 py-2 rounded-lg bg-green-50 text-green-700 font-bold text-xs hover:bg-green-100 transition-colors"
                >
                  <Icon name="check" size={16} /> Approve
                </button>
                <button
                  onClick={() => handleDecision(item, 'reject')}
                  className="flex items-center justify-center gap-1 py-2 rounded-lg bg-red-50 text-red-700 font-bold text-xs hover:bg-red-100 transition-colors"
                >
                  <Icon name="x" size={16} /> Reject
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// --- Main View Component ---

export const Workflows: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'list' | 'create' | 'active' | 'inbox'>('list');
  const [toast, setToast] = useState<ToastState>({ show: false, msg: '', type: 'success' });

  const showToast = (msg: string, type: 'success' | 'error') => {
    setToast({ show: true, msg, type });
    setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
  };

  const tabs = [
    { id: 'list', label: 'All Workflows', icon: 'list' },
    { id: 'create', label: 'Create Workflow', icon: 'add' },
    { id: 'active', label: 'Active Preview', icon: 'eye' },
    { id: 'inbox', label: 'My Approvals', icon: 'inbox' },
  ];

  return (
    <div className="p-6 md:p-8 h-full flex flex-col gap-6 animate-fade-in relative bg-gray-50 min-h-screen">
      <Toast {...toast} />

      <div className="flex flex-col gap-1">
        <h2 className="text-3xl font-black text-gray-900 tracking-tight">Workflow Management</h2>
        <p className="text-gray-500">Configure approval chains and manage pending requests.</p>
      </div>

      <div className="flex border-b border-gray-200 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            {tab.icon && <Icon name={tab.icon} />}
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pb-8">
        {activeTab === 'list' && <WorkflowList showToast={showToast} />}
        {activeTab === 'create' && <WorkflowCreate showToast={showToast} />}
        {activeTab === 'active' && <ActiveWorkflowPreview />}
        {activeTab === 'inbox' && <ApproverInbox showToast={showToast} />}
      </div>
    </div>
  );
};