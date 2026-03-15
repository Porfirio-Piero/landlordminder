'use client';

import { useState, useEffect } from 'react';
import { Home, Wrench, DollarSign, Bell, Plus, Check, Clock, AlertTriangle, Trash2, Edit2, X, Save } from 'lucide-react';

// Types
interface Property {
  id: string;
  name: string;
  address: string;
  units: number;
  createdAt: string;
}

interface MaintenanceTask {
  id: string;
  propertyId: string;
  name: string;
  category: 'hvac' | 'plumbing' | 'electrical' | 'exterior' | 'safety' | 'other';
  frequency: 'monthly' | 'quarterly' | 'semiannually' | 'annually';
  nextDue: string;
  lastCompleted: string | null;
  estimatedCost: number;
  notes: string;
}

interface Expense {
  id: string;
  taskId: string;
  propertyId: string;
  amount: number;
  date: string;
  vendor: string;
  notes: string;
}

// Task Templates
const TASK_TEMPLATES: Omit<MaintenanceTask, 'id' | 'propertyId' | 'nextDue' | 'lastCompleted'>[] = [
  { name: 'Replace HVAC air filter', category: 'hvac', frequency: 'quarterly', estimatedCost: 25, notes: 'Check filter size before purchasing' },
  { name: 'Schedule HVAC inspection', category: 'hvac', frequency: 'annually', estimatedCost: 150, notes: 'Professional inspection recommended' },
  { name: 'Clean gutters', category: 'exterior', frequency: 'semiannually', estimatedCost: 0, notes: 'Spring and fall' },
  { name: 'Test smoke detectors', category: 'safety', frequency: 'quarterly', estimatedCost: 0, notes: 'Press test button on all detectors' },
  { name: 'Replace smoke detector batteries', category: 'safety', frequency: 'annually', estimatedCost: 15, notes: 'Use 9V batteries' },
  { name: 'Flush water heater', category: 'plumbing', frequency: 'annually', estimatedCost: 0, notes: 'Drain and flush to remove sediment' },
  { name: 'Check carbon monoxide detectors', category: 'safety', frequency: 'quarterly', estimatedCost: 0, notes: 'Test and check expiration date' },
  { name: 'Inspect fire extinguisher', category: 'safety', frequency: 'annually', estimatedCost: 0, notes: 'Check pressure gauge and expiration' },
  { name: 'Clean dryer vents', category: 'safety', frequency: 'annually', estimatedCost: 0, notes: 'Prevent fire hazard' },
  { name: 'Check caulk/grout', category: 'plumbing', frequency: 'annually', estimatedCost: 25, notes: 'Re-caulk if cracked' },
];

// Storage helpers
const STORAGE_KEYS = {
  properties: 'landlordminder_properties',
  tasks: 'landlordminder_tasks',
  expenses: 'landlordminder_expenses',
  settings: 'landlordminder_settings',
};

function loadFromStorage<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function calculateNextDue(lastCompleted: string | null, frequency: string): string {
  const base = lastCompleted ? new Date(lastCompleted) : new Date();
  const next = new Date(base);
  
  switch (frequency) {
    case 'monthly': next.setMonth(next.getMonth() + 1); break;
    case 'quarterly': next.setMonth(next.getMonth() + 3); break;
    case 'semiannually': next.setMonth(next.getMonth() + 6); break;
    case 'annually': next.setFullYear(next.getFullYear() + 1); break;
  }
  
  return next.toISOString().split('T')[0];
}

function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getDaysUntil(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

function getTaskStatus(daysUntil: number): 'overdue' | 'soon' | 'upcoming' | 'ok' {
  if (daysUntil < 0) return 'overdue';
  if (daysUntil <= 7) return 'soon';
  if (daysUntil <= 30) return 'upcoming';
  return 'ok';
}

// Components
function Badge({ children, variant = 'default' }: { children: React.ReactNode; variant?: 'default' | 'overdue' | 'soon' | 'upcoming' | 'success' }) {
  const colors = {
    default: 'bg-gray-100 text-gray-800',
    overdue: 'bg-red-100 text-red-800',
    soon: 'bg-yellow-100 text-yellow-800',
    upcoming: 'bg-blue-100 text-blue-800',
    success: 'bg-green-100 text-green-800',
  };
  
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${colors[variant]}`}>
      {children}
    </span>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>
      {children}
    </div>
  );
}

function Button({ children, onClick, variant = 'primary', size = 'md', disabled = false, className = '' }: { 
  children: React.ReactNode; 
  onClick?: () => void; 
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
}) {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2';
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
    ghost: 'text-gray-600 hover:bg-gray-100 focus:ring-gray-500',
  };
  const sizes = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base',
  };
  
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </button>
  );
}

function Modal({ isOpen, onClose, title, children }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  if (!isOpen) return null;
  
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen px-4 pt-4 pb-20 text-center sm:p-0">
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose} />
        <div className="inline-block w-full max-w-md p-6 my-8 overflow-hidden text-left align-middle transition-all transform bg-white shadow-xl rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

export default function LandlordMinder() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'properties' | 'tasks' | 'expenses'>('dashboard');
  const [showPropertyModal, setShowPropertyModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string>('');
  const [completingTask, setCompletingTask] = useState<MaintenanceTask | null>(null);
  
  // Form states
  const [propertyForm, setPropertyForm] = useState({ name: '', address: '', units: 1 });
  const [taskForm, setTaskForm] = useState({ 
    name: '', 
    category: 'hvac' as MaintenanceTask['category'], 
    frequency: 'quarterly' as MaintenanceTask['frequency'],
    estimatedCost: 0,
    notes: ''
  });
  const [expenseForm, setExpenseForm] = useState({ amount: 0, vendor: '', notes: '' });
  const [selectedTemplates, setSelectedTemplates] = useState<string[]>([]);

  // Load data from localStorage
  useEffect(() => {
    setProperties(loadFromStorage(STORAGE_KEYS.properties, []));
    setTasks(loadFromStorage(STORAGE_KEYS.tasks, []));
    setExpenses(loadFromStorage(STORAGE_KEYS.expenses, []));
  }, []);

  // Save data to localStorage
  useEffect(() => {
    saveToStorage(STORAGE_KEYS.properties, properties);
  }, [properties]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.tasks, tasks);
  }, [tasks]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.expenses, expenses);
  }, [expenses]);

  // Property CRUD
  const handleAddProperty = () => {
    if (!propertyForm.name.trim()) return;
    const newProperty: Property = {
      id: generateId(),
      ...propertyForm,
      createdAt: new Date().toISOString(),
    };
    setProperties([...properties, newProperty]);
    setPropertyForm({ name: '', address: '', units: 1 });
    setShowPropertyModal(false);
  };

  const handleUpdateProperty = () => {
    if (!editingProperty) return;
    setProperties(properties.map(p => p.id === editingProperty.id ? { ...editingProperty, ...propertyForm } : p));
    setEditingProperty(null);
    setPropertyForm({ name: '', address: '', units: 1 });
    setShowPropertyModal(false);
  };

  const handleDeleteProperty = (id: string) => {
    setProperties(properties.filter(p => p.id !== id));
    setTasks(tasks.filter(t => t.propertyId !== id));
    setExpenses(expenses.filter(e => e.propertyId !== id));
  };

  // Task CRUD
  const handleAddTask = () => {
    if (!taskForm.name.trim() || !selectedPropertyId) return;
    const newTask: MaintenanceTask = {
      id: generateId(),
      propertyId: selectedPropertyId,
      ...taskForm,
      nextDue: calculateNextDue(null, taskForm.frequency),
      lastCompleted: null,
    };
    setTasks([...tasks, newTask]);
    setTaskForm({ name: '', category: 'hvac', frequency: 'quarterly', estimatedCost: 0, notes: '' });
    setShowTaskModal(false);
  };

  const handleAddTemplateTasks = () => {
    if (!selectedPropertyId || selectedTemplates.length === 0) return;
    const newTasks = selectedTemplates.map(templateName => {
      const template = TASK_TEMPLATES.find(t => t.name === templateName);
      if (!template) return null;
      return {
        id: generateId(),
        propertyId: selectedPropertyId,
        ...template,
        nextDue: calculateNextDue(null, template.frequency),
        lastCompleted: null,
      };
    }).filter(Boolean) as MaintenanceTask[];
    
    setTasks([...tasks, ...newTasks]);
    setSelectedTemplates([]);
    setShowTaskModal(false);
  };

  const handleDeleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const handleCompleteTask = () => {
    if (!completingTask) return;
    const now = new Date().toISOString();
    setTasks(tasks.map(t => 
      t.id === completingTask.id 
        ? { ...t, lastCompleted: now, nextDue: calculateNextDue(now, t.frequency) }
        : t
    ));
    
    if (expenseForm.amount > 0) {
      const newExpense: Expense = {
        id: generateId(),
        taskId: completingTask.id,
        propertyId: completingTask.propertyId,
        ...expenseForm,
        date: now,
      };
      setExpenses([...expenses, newExpense]);
    }
    
    setCompletingTask(null);
    setExpenseForm({ amount: 0, vendor: '', notes: '' });
  };

  // Calculations
  const overdueTasks = tasks.filter(t => getDaysUntil(t.nextDue) < 0);
  const upcomingTasks = tasks.filter(t => {
    const days = getDaysUntil(t.nextDue);
    return days >= 0 && days <= 7;
  });
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  
  const getPropertyTaskStatus = (propertyId: string) => {
    const propertyTasks = tasks.filter(t => t.propertyId === propertyId);
    if (propertyTasks.some(t => getDaysUntil(t.nextDue) < 0)) return 'overdue';
    if (propertyTasks.some(t => getDaysUntil(t.nextDue) <= 7)) return 'soon';
    return 'ok';
  };

  const getPropertyExpenses = (propertyId: string) => {
    return expenses.filter(e => e.propertyId === propertyId).reduce((sum, e) => sum + e.amount, 0);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <Home className="w-8 h-8 text-blue-600" />
              <h1 className="text-xl font-bold text-gray-900">LandlordMinder</h1>
            </div>
            <div className="flex items-center gap-4">
              {overdueTasks.length > 0 && (
                <div className="flex items-center gap-1 text-red-600">
                  <AlertTriangle className="w-5 h-5" />
                  <span className="text-sm font-medium">{overdueTasks.length} overdue</span>
                </div>
              )}
              <Bell className="w-5 h-5 text-gray-400" />
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: Home },
              { id: 'properties', label: 'Properties', icon: Home },
              { id: 'tasks', label: 'Tasks', icon: Wrench },
              { id: 'expenses', label: 'Expenses', icon: DollarSign },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Properties</p>
                    <p className="text-2xl font-bold text-gray-900">{properties.length}</p>
                  </div>
                  <Home className="w-8 h-8 text-blue-100" />
                </div>
              </Card>
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Total Tasks</p>
                    <p className="text-2xl font-bold text-gray-900">{tasks.length}</p>
                  </div>
                  <Wrench className="w-8 h-8 text-green-100" />
                </div>
              </Card>
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Overdue</p>
                    <p className="text-2xl font-bold text-red-600">{overdueTasks.length}</p>
                  </div>
                  <AlertTriangle className="w-8 h-8 text-red-100" />
                </div>
              </Card>
              <Card>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">YTD Expenses</p>
                    <p className="text-2xl font-bold text-gray-900">${totalExpenses.toLocaleString()}</p>
                  </div>
                  <DollarSign className="w-8 h-8 text-yellow-100" />
                </div>
              </Card>
            </div>

            {/* Overdue Tasks Alert */}
            {overdueTasks.length > 0 && (
              <Card className="border-l-4 border-red-500">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  <h3 className="font-semibold text-red-800">Overdue Tasks</h3>
                </div>
                <div className="space-y-2">
                  {overdueTasks.map(task => {
                    const property = properties.find(p => p.id === task.propertyId);
                    const days = Math.abs(getDaysUntil(task.nextDue));
                    return (
                      <div key={task.id} className="flex items-center justify-between py-2 border-b border-red-100 last:border-0">
                        <div>
                          <p className="font-medium text-gray-900">{task.name}</p>
                          <p className="text-sm text-gray-500">{property?.name} • {days} days overdue</p>
                        </div>
                        <Button variant="danger" size="sm" onClick={() => {
                          setCompletingTask(task);
                          setShowExpenseModal(true);
                        }}>
                          Complete
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            {/* Upcoming Tasks */}
            {upcomingTasks.length > 0 && (
              <Card className="border-l-4 border-yellow-500">
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-5 h-5 text-yellow-500" />
                  <h3 className="font-semibold text-yellow-800">Due This Week</h3>
                </div>
                <div className="space-y-2">
                  {upcomingTasks.map(task => {
                    const property = properties.find(p => p.id === task.propertyId);
                    const days = getDaysUntil(task.nextDue);
                    return (
                      <div key={task.id} className="flex items-center justify-between py-2 border-b border-yellow-100 last:border-0">
                        <div>
                          <p className="font-medium text-gray-900">{task.name}</p>
                          <p className="text-sm text-gray-500">{property?.name} • Due in {days} days</p>
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => {
                          setCompletingTask(task);
                          setShowExpenseModal(true);
                        }}>
                          Complete
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </Card>
            )}

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <h3 className="font-semibold text-gray-900 mb-4">Quick Actions</h3>
                <div className="flex gap-3">
                  <Button onClick={() => {
                    setEditingProperty(null);
                    setPropertyForm({ name: '', address: '', units: 1 });
                    setShowPropertyModal(true);
                  }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Property
                  </Button>
                  <Button variant="secondary" onClick={() => {
                    if (properties.length === 0) {
                      alert('Please add a property first');
                      return;
                    }
                    setSelectedPropertyId(properties[0].id);
                    setShowTaskModal(true);
                  }}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Task
                  </Button>
                </div>
              </Card>
              <Card>
                <h3 className="font-semibold text-gray-900 mb-4">Getting Started</h3>
                {properties.length === 0 ? (
                  <p className="text-gray-500">Start by adding your first property to track maintenance tasks.</p>
                ) : tasks.length === 0 ? (
                  <p className="text-gray-500">Great! Now add maintenance tasks for your properties.</p>
                ) : (
                  <p className="text-gray-500">You have {tasks.length} tasks scheduled. Keep up the good work!</p>
                )}
              </Card>
            </div>
          </div>
        )}

        {/* Properties Tab */}
        {activeTab === 'properties' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Your Properties</h2>
              <Button onClick={() => {
                setEditingProperty(null);
                setPropertyForm({ name: '', address: '', units: 1 });
                setShowPropertyModal(true);
              }}>
                <Plus className="w-4 h-4 mr-2" />
                Add Property
              </Button>
            </div>

            {properties.length === 0 ? (
              <Card>
                <div className="text-center py-12">
                  <Home className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No properties yet</h3>
                  <p className="text-gray-500 mb-4">Add your first property to start tracking maintenance</p>
                  <Button onClick={() => setShowPropertyModal(true)}>
                    Add Your First Property
                  </Button>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {properties.map(property => {
                  const status = getPropertyTaskStatus(property.id);
                  const taskCount = tasks.filter(t => t.propertyId === property.id).length;
                  const expenseTotal = getPropertyExpenses(property.id);
                  
                  return (
                    <Card key={property.id}>
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h3 className="font-semibold text-gray-900">{property.name}</h3>
                          <p className="text-sm text-gray-500">{property.address}</p>
                          <p className="text-sm text-gray-400">{property.units} unit{property.units > 1 ? 's' : ''}</p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => {
                              setEditingProperty(property);
                              setPropertyForm({ name: property.name, address: property.address, units: property.units });
                              setShowPropertyModal(true);
                            }}
                            className="p-1 text-gray-400 hover:text-gray-600"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm('Delete this property? This will also delete all associated tasks.')) {
                                handleDeleteProperty(property.id);
                              }
                            }}
                            className="p-1 text-gray-400 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Tasks</span>
                          <span className="font-medium">{taskCount}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">Expenses</span>
                          <span className="font-medium">${expenseTotal.toLocaleString()}</span>
                        </div>
                        <div className="pt-2">
                          {status === 'overdue' && <Badge variant="overdue">Overdue tasks</Badge>}
                          {status === 'soon' && <Badge variant="soon">Tasks due soon</Badge>}
                          {status === 'ok' && <Badge variant="success">Up to date</Badge>}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tasks Tab */}
        {activeTab === 'tasks' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Maintenance Tasks</h2>
              <Button onClick={() => {
                if (properties.length === 0) {
                  alert('Please add a property first');
                  return;
                }
                setSelectedPropertyId(properties[0].id);
                setShowTaskModal(true);
              }}>
                <Plus className="w-4 h-4 mr-2" />
                Add Task
              </Button>
            </div>

            {tasks.length === 0 ? (
              <Card>
                <div className="text-center py-12">
                  <Wrench className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No tasks scheduled</h3>
                  <p className="text-gray-500 mb-4">Add maintenance tasks to track recurring work</p>
                  {properties.length > 0 && (
                    <Button onClick={() => {
                      setSelectedPropertyId(properties[0].id);
                      setShowTaskModal(true);
                    }}>
                      Add Your First Task
                    </Button>
                  )}
                </div>
              </Card>
            ) : (
              <div className="space-y-3">
                {tasks.map(task => {
                  const property = properties.find(p => p.id === task.propertyId);
                  const days = getDaysUntil(task.nextDue);
                  const status = getTaskStatus(days);
                  
                  return (
                    <Card key={task.id} className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-gray-900">{task.name}</h3>
                          <Badge variant={status === 'overdue' ? 'overdue' : status === 'soon' ? 'soon' : status === 'upcoming' ? 'upcoming' : 'default'}>
                            {status === 'overdue' ? `${Math.abs(days)} days overdue` : status === 'soon' ? `Due in ${days} days` : formatDate(task.nextDue)}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-500">
                          {property?.name} • {task.frequency} • Est. ${task.estimatedCost}
                        </p>
                        {task.notes && <p className="text-xs text-gray-400 mt-1">{task.notes}</p>}
                      </div>
                      <div className="flex gap-2">
                        <Button variant="secondary" size="sm" onClick={() => {
                          setCompletingTask(task);
                          setShowExpenseModal(true);
                        }}>
                          <Check className="w-4 h-4 mr-1" />
                          Complete
                        </Button>
                        <button
                          onClick={() => {
                            if (confirm('Delete this task?')) {
                              handleDeleteTask(task.id);
                            }
                          }}
                          className="p-2 text-gray-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Expenses Tab */}
        {activeTab === 'expenses' && (
          <div className="space-y-6">
            <h2 className="text-lg font-semibold text-gray-900">Maintenance Expenses</h2>
            
            {expenses.length === 0 ? (
              <Card>
                <div className="text-center py-12">
                  <DollarSign className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No expenses logged</h3>
                  <p className="text-gray-500">Expenses are logged when you complete maintenance tasks</p>
                </div>
              </Card>
            ) : (
              <>
                <Card>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Total YTD Expenses</span>
                    <span className="text-2xl font-bold text-gray-900">${totalExpenses.toLocaleString()}</span>
                  </div>
                </Card>
                <div className="space-y-3">
                  {expenses.map(expense => {
                    const task = tasks.find(t => t.id === expense.taskId);
                    const property = properties.find(p => p.id === expense.propertyId);
                    
                    return (
                      <Card key={expense.id}>
                        <div className="flex justify-between items-start">
                          <div>
                            <p className="font-medium text-gray-900">${expense.amount.toLocaleString()}</p>
                            <p className="text-sm text-gray-500">{task?.name || 'Unknown task'}</p>
                            <p className="text-sm text-gray-400">{property?.name || 'Unknown property'}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm text-gray-500">{formatDate(expense.date)}</p>
                            {expense.vendor && <p className="text-sm text-gray-400">{expense.vendor}</p>}
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </main>

      {/* Property Modal */}
      <Modal
        isOpen={showPropertyModal}
        onClose={() => {
          setShowPropertyModal(false);
          setEditingProperty(null);
          setPropertyForm({ name: '', address: '', units: 1 });
        }}
        title={editingProperty ? 'Edit Property' : 'Add Property'}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Property Name</label>
            <input
              type="text"
              value={propertyForm.name}
              onChange={(e) => setPropertyForm({ ...propertyForm, name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., 123 Main St Apartment"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
            <input
              type="text"
              value={propertyForm.address}
              onChange={(e) => setPropertyForm({ ...propertyForm, address: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., 123 Main St, City, State"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Number of Units</label>
            <input
              type="number"
              value={propertyForm.units}
              onChange={(e) => setPropertyForm({ ...propertyForm, units: parseInt(e.target.value) || 1 })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              min="1"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <Button variant="secondary" onClick={() => {
              setShowPropertyModal(false);
              setEditingProperty(null);
              setPropertyForm({ name: '', address: '', units: 1 });
            }}>
              Cancel
            </Button>
            <Button onClick={editingProperty ? handleUpdateProperty : handleAddProperty}>
              {editingProperty ? 'Save Changes' : 'Add Property'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Task Modal */}
      <Modal
        isOpen={showTaskModal}
        onClose={() => {
          setShowTaskModal(false);
          setTaskForm({ name: '', category: 'hvac', frequency: 'quarterly', estimatedCost: 0, notes: '' });
          setSelectedTemplates([]);
        }}
        title="Add Maintenance Task"
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Property</label>
            <select
              value={selectedPropertyId}
              onChange={(e) => setSelectedPropertyId(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select a property</option>
              {properties.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="border-t pt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Quick Add from Templates</label>
            <div className="grid grid-cols-1 gap-2 max-h-48 overflow-y-auto">
              {TASK_TEMPLATES.map((template, idx) => (
                <label key={idx} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedTemplates.includes(template.name)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedTemplates([...selectedTemplates, template.name]);
                      } else {
                        setSelectedTemplates(selectedTemplates.filter(t => t !== template.name));
                      }
                    }}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm">{template.name}</span>
                  <span className="text-xs text-gray-400">({template.frequency})</span>
                </label>
              ))}
            </div>
            {selectedTemplates.length > 0 && (
              <Button
                variant="secondary"
                className="w-full mt-2"
                onClick={handleAddTemplateTasks}
                disabled={!selectedPropertyId}
              >
                Add {selectedTemplates.length} Template{selectedTemplates.length > 1 ? 's' : ''}
              </Button>
            )}
          </div>

          <div className="border-t pt-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">Or Create Custom Task</label>
            <div className="space-y-3">
              <input
                type="text"
                value={taskForm.name}
                onChange={(e) => setTaskForm({ ...taskForm, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Task name"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={taskForm.category}
                  onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value as MaintenanceTask['category'] })}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="hvac">HVAC</option>
                  <option value="plumbing">Plumbing</option>
                  <option value="electrical">Electrical</option>
                  <option value="exterior">Exterior</option>
                  <option value="safety">Safety</option>
                  <option value="other">Other</option>
                </select>
                <select
                  value={taskForm.frequency}
                  onChange={(e) => setTaskForm({ ...taskForm, frequency: e.target.value as MaintenanceTask['frequency'] })}
                  className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="semiannually">Semiannually</option>
                  <option value="annually">Annually</option>
                </select>
              </div>
              <div className="flex gap-2">
                <span className="text-sm text-gray-500 self-center">$</span>
                <input
                  type="number"
                  value={taskForm.estimatedCost}
                  onChange={(e) => setTaskForm({ ...taskForm, estimatedCost: parseFloat(e.target.value) || 0 })}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Est. cost"
                />
              </div>
              <textarea
                value={taskForm.notes}
                onChange={(e) => setTaskForm({ ...taskForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Notes (optional)"
                rows={2}
              />
              <Button
                onClick={handleAddTask}
                disabled={!taskForm.name.trim() || !selectedPropertyId}
                className="w-full"
              >
                Add Custom Task
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Complete Task Modal */}
      <Modal
        isOpen={showExpenseModal}
        onClose={() => {
          setShowExpenseModal(false);
          setCompletingTask(null);
          setExpenseForm({ amount: 0, vendor: '', notes: '' });
        }}
        title="Complete Task"
      >
        {completingTask && (
          <div className="space-y-4">
            <div className="p-3 bg-gray-50 rounded-md">
              <p className="font-medium text-gray-900">{completingTask.name}</p>
              <p className="text-sm text-gray-500">
                {properties.find(p => p.id === completingTask.propertyId)?.name}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expense Amount (optional)</label>
              <div className="flex items-center">
                <span className="text-gray-500 mr-2">$</span>
                <input
                  type="number"
                  value={expenseForm.amount}
                  onChange={(e) => setExpenseForm({ ...expenseForm, amount: parseFloat(e.target.value) || 0 })}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0"
                  min="0"
                  step="0.01"
                />
              </div>
            </div>
            {expenseForm.amount > 0 && (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Vendor (optional)</label>
                  <input
                    type="text"
                    value={expenseForm.vendor}
                    onChange={(e) => setExpenseForm({ ...expenseForm, vendor: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., ABC Plumbing"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
                  <textarea
                    value={expenseForm.notes}
                    onChange={(e) => setExpenseForm({ ...expenseForm, notes: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={2}
                    placeholder="Any notes about this expense"
                  />
                </div>
              </>
            )}
            <div className="flex gap-3 pt-4">
              <Button variant="secondary" onClick={() => {
                setShowExpenseModal(false);
                setCompletingTask(null);
                setExpenseForm({ amount: 0, vendor: '', notes: '' });
              }}>
                Cancel
              </Button>
              <Button onClick={handleCompleteTask}>
                <Check className="w-4 h-4 mr-2" />
                Mark Complete
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}