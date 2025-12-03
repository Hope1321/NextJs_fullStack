"use client";

import { useState, useEffect } from "react";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { motion, AnimatePresence } from "framer-motion";
import { format, addDays, isBefore, isToday, isTomorrow } from "date-fns";
import { FiPlus, FiTrash2, FiEdit2, FiSun, FiMoon, FiSearch, FiFilter, FiX, FiCheck, FiClock, FiCalendar } from "react-icons/fi";

const PRIORITY = {
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low'
};

const STATUS = {
  ALL: 'all',
  COMPLETED: 'completed',
  PENDING: 'pending'
};

const PRIORITY_COLORS = {
  [PRIORITY.HIGH]: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
  [PRIORITY.MEDIUM]: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-200',
  [PRIORITY.LOW]: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-200'
};

export default function Home() {
  const [darkMode, setDarkMode] = useState(false);
  const [todos, setTodos] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState(STATUS.ALL);
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    priority: PRIORITY.MEDIUM,
    dueDate: format(new Date(), 'yyyy-MM-dd')
  });

  // Toggle dark mode
  useEffect(() => {
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      setDarkMode(true);
    }
  }, []);

  // Fetch todos from backend API
  useEffect(() => {
    const fetchTodos = async () => {
      setIsLoading(true);
      try {
        const res = await fetch("http://localhost:5000/api/todos");
        if (!res.ok) throw new Error("Failed to fetch todos");
        const data = await res.json();
        setTodos(data.map(todo => ({ ...todo, id: todo._id })));
      } catch (error) {
        console.error("Error fetching todos:", error);
        toast.error("Failed to load todos from server");
      } finally {
        setIsLoading(false);
      }
    };
    fetchTodos();
  }, []);

  // Filter and sort todos
  const filteredTodos = todos
    .filter(todo => {
      const matchesSearch = todo.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            todo.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesStatus = filter === STATUS.ALL || 
                            (filter === STATUS.COMPLETED ? todo.status : !todo.status);
      const matchesPriority = priorityFilter === 'all' || todo.priority === priorityFilter;
      return matchesSearch && matchesStatus && matchesPriority;
    })
    .sort((a, b) => {
      const priorityOrder = { high: 3, medium: 2, low: 1 };
      return (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0) || 
             new Date(a.dueDate) - new Date(b.dueDate);
    });

  // Handle form submission
  const onSubmitHandler = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error("Title cannot be empty!");
      return;
    }
    try {
      const response = await fetch('http://localhost:5000/api/todos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      if (!response.ok) throw new Error('Failed to create todo');
      const newTodo = await response.json();
      setTodos(prev => [{ ...newTodo, id: newTodo._id }, ...prev]);
      setFormData({
        title: "",
        description: "",
        priority: PRIORITY.MEDIUM,
        dueDate: format(new Date(), 'yyyy-MM-dd')
      });
      setIsFormOpen(false);
      toast.success("Todo added successfully!");
    } catch (error) {
      console.error('Error creating todo:', error);
      toast.error("Failed to add todo. Please try again.");
    }
  };

  // Toggle todo status
  const toggleComplete = async (id, currentStatus) => {
    try {
      const response = await fetch(`http://localhost:5000/api/todos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: !currentStatus })
      });
      const updatedTodo = await response.json();
      setTodos(todos.map(todo => 
        todo.id === id ? { ...updatedTodo, id: updatedTodo._id } : todo
      ));
    } catch (error) {
      console.error('Error updating todo:', error);
      toast.error("Failed to update todo");
    }
  };

  // Delete todo
  const deleteTodo = async (id) => {
    try {
      await fetch(`http://localhost:5000/api/todos/${id}`, { method: 'DELETE' });
      setTodos(todos.filter(todo => todo.id !== id));
      setShowDeleteConfirm(null);
      toast.success("Todo deleted successfully!");
    } catch (error) {
      console.error('Error deleting todo:', error);
      toast.error("Failed to delete todo");
    }
  };

  // Toggle priority
  const togglePriority = async (id) => {
    const todo = todos.find(t => t.id === id);
    if (!todo) return;
    
    const priorityOrder = [PRIORITY.LOW, PRIORITY.MEDIUM, PRIORITY.HIGH];
    const currentIndex = priorityOrder.indexOf(todo.priority);
    const newPriority = priorityOrder[(currentIndex + 1) % priorityOrder.length];
    
    try {
      const response = await fetch(`http://localhost:5000/api/todos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ priority: newPriority })
      });
      const updatedTodo = await response.json();
      setTodos(todos.map(t => 
        t.id === id ? { ...updatedTodo, id: updatedTodo._id } : t
      ));
    } catch (error) {
      console.error('Error updating priority:', error);
    }
  };

  // Get due date label
  const getDueDateLabel = (dateString) => {
    if (!dateString) return 'No date';
    const date = new Date(dateString);
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    if (isBefore(date, new Date())) return 'Overdue';
    return format(date, 'MMM d, yyyy');
  };

  // Safe display of priority
  const displayPriority = (priority) => (priority || '').charAt(0).toUpperCase() + (priority || '').slice(1);

  return (
    <div className={`min-h-screen transition-colors duration-200 ${darkMode ? 'dark bg-gray-900' : 'bg-gray-50'}`}>
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <header className="mb-8">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
              TaskMaster Pro
            </h1>
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 rounded-full bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors"
            >
              {darkMode ? <FiSun className="w-5 h-5" /> : <FiMoon className="w-5 h-5" />}
            </button>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <FiSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              >
                <option value={STATUS.ALL}>All Tasks</option>
                <option value={STATUS.PENDING}>Pending</option>
                <option value={STATUS.COMPLETED}>Completed</option>
              </select>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              >
                <option value="all">All Priorities</option>
                <option value={PRIORITY.HIGH}>High</option>
                <option value={PRIORITY.MEDIUM}>Medium</option>
                <option value={PRIORITY.LOW}>Low</option>
              </select>
            </div>
          </div>
        </header>

        {/* Add Todo Button */}
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={() => setIsFormOpen(true)}
          className="w-full mb-8 p-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
        >
          <FiPlus className="w-5 h-5" />
          <span>Add New Task</span>
        </motion.button>

        {/* Add Todo Form */}
        <AnimatePresence>
          {isFormOpen && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-8 bg-white dark:bg-gray-800 rounded-xl shadow-lg overflow-hidden"
            >
              <div className="p-1 bg-gradient-to-r from-blue-500 to-purple-600"></div>
              <form onSubmit={onSubmitHandler} className="p-6">
                <div className="flex justify-between items-center mb-4">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Add New Task</h2>
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                  >
                    <FiX className="w-6 h-6" />
                  </button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Title *
                    </label>
                    <input
                      type="text"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({...formData, description: e.target.value})}
                      rows="3"
                      className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    ></textarea>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Due Date
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <FiCalendar className="h-5 w-5 text-gray-400" />
                        </div>
                        <input
                          type="date"
                          value={formData.dueDate}
                          onChange={(e) => setFormData({...formData, dueDate: e.target.value})}
                          min={format(new Date(), 'yyyy-MM-dd')}
                          className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                        Priority
                      </label>
                      <div className="flex space-x-2">
                        {Object.entries(PRIORITY).map(([key, value]) => (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setFormData({...formData, priority: value})}
                            className={`px-3 py-1 rounded-full text-sm font-medium ${
                              formData.priority === value
                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200'
                                : 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                            }`}
                          >
                            {displayPriority(value)}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <div className="mt-6 flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
                  >
                    Add Task
                  </button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Todo List */}
        <div className="space-y-4">
          {isLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500"></div>
            </div>
          ) : filteredTodos.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12 bg-white dark:bg-gray-800 rounded-xl shadow"
            >
              <div className="mx-auto w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mb-4">
                <FiCheck className="w-8 h-8 text-blue-500" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">
                {searchQuery ? 'No tasks found' : 'No tasks yet'}
              </h3>
              <p className="text-gray-500 dark:text-gray-400">
                {searchQuery
                  ? 'Try adjusting your search or filter'
                  : 'Get started by adding a new task'}
              </p>
            </motion.div>
          ) : (
            <AnimatePresence>
              {filteredTodos.map((todo) => (
                <motion.div
                  key={todo.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="group relative bg-white dark:bg-gray-800 rounded-xl shadow hover:shadow-md transition-shadow overflow-hidden"
                >
                  <div className="p-6">
                    <div className="flex items-start space-x-4">
                      {/* Checkbox */}
                      <button
                        onClick={() => toggleComplete(todo.id, todo.status)}
                        className={`mt-1 flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${
                          todo.status
                            ? 'bg-green-500 border-green-500 text-white'
                            : 'border-gray-300 dark:border-gray-600 hover:border-blue-500'
                        }`}
                      >
                        {todo.status && <FiCheck className="w-4 h-4" />}
                      </button>

                      {/* Todo Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h3
                              className={`text-lg font-medium ${
                                todo.status
                                  ? 'line-through text-gray-400 dark:text-gray-500'
                                  : 'text-gray-900 dark:text-white'
                              }`}
                            >
                              {todo.title}
                            </h3>
                            {todo.description && (
                              <p
                                className={`mt-1 text-sm ${
                                  todo.status
                                    ? 'line-through text-gray-400 dark:text-gray-500'
                                    : 'text-gray-600 dark:text-gray-300'
                                }`}
                              >
                                {todo.description}
                              </p>
                            )}
                          </div>

                          {/* Priority Badge */}
                          <button
                            onClick={() => togglePriority(todo.id)}
                            className={`ml-4 px-3 py-1 rounded-full text-xs font-medium ${
                              PRIORITY_COLORS[todo.priority] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
                            }`}
                          >
                            {displayPriority(todo.priority)}
                          </button>
                        </div>

                        {/* Due Date and Actions */}
                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
                            <FiClock className="w-4 h-4" />
                            <span>{getDueDateLabel(todo.dueDate)}</span>
                          </div>

                          <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              onClick={() => {
                                setFormData({
                                  title: todo.title,
                                  description: todo.description || '',
                                  priority: todo.priority || PRIORITY.MEDIUM,
                                  dueDate: todo.dueDate || format(new Date(), 'yyyy-MM-dd')
                                });
                                setIsFormOpen(true);
                              }}
                              className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors"
                              title="Edit"
                            >
                              <FiEdit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setShowDeleteConfirm(todo.id)}
                              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                              title="Delete"
                            >
                              <FiTrash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Delete Confirmation */}
                  <AnimatePresence>
                    {showDeleteConfirm === todo.id && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="bg-red-50 dark:bg-red-900/20 border-t border-red-100 dark:border-red-900/30 overflow-hidden"
                      >
                        <div className="p-4 flex items-center justify-between">
                          <p className="text-sm text-red-700 dark:text-red-300">
                            Are you sure you want to delete this task?
                          </p>
                          <div className="flex space-x-2">
                            <button
                              onClick={() => setShowDeleteConfirm(null)}
                              className="px-3 py-1 text-sm text-gray-700 dark:text-gray-200 bg-gray-100 dark:bg-gray-700 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => deleteTodo(todo.id)}
                              className="px-3 py-1 text-sm text-white bg-red-600 rounded hover:bg-red-700 transition-colors"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>

      <ToastContainer
        position="bottom-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme={darkMode ? "dark" : "light"}
      />
    </div>
  );
}
