'use client'

import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

interface Todo {
  id: string
  title: string
  completed: boolean
  user_email: string
  created_at: string
}

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([])
  const [newTodo, setNewTodo] = useState<string>('')
  const [userEmail, setUserEmail] = useState<string>('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingText, setEditingText] = useState<string>('')
  const [editingPrompt, setEditingPrompt] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(true)

  // Get user email on first load
  useEffect(() => {
    const email = localStorage.getItem('userEmail')
    if (!email) {
      const userEmail = prompt('Please enter your email to continue:')
      if (userEmail) {
        localStorage.setItem('userEmail', userEmail)
        setUserEmail(userEmail)
      }
    } else {
      setUserEmail(email)
    }
  }, [])

  // Load todos when user email is set
  useEffect(() => {
    if (userEmail) {
      loadTodos()
    }
  }, [userEmail])

  const loadTodos = async () => {
    try {
      const { data, error } = await supabase
        .from('todos')
        .select('*')
        .eq('user_email', userEmail)
        .order('created_at', { ascending: false })

      if (error) throw error
      setTodos(data || [])
    } catch (error) {
      console.error('Error loading todos:', error)
      alert('Error loading todos')
    } finally {
      setLoading(false)
    }
  }

  const addTodo = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!newTodo.trim()) return

    try {
      const { data, error } = await supabase
        .from('todos')
        .insert([
          { title: newTodo.trim(), user_email: userEmail }
        ])
        .select()

      if (error) throw error
      if (data && data[0]) {
        setTodos([data[0], ...todos])
        setNewTodo('')
      }
    } catch (error) {
      console.error('Error adding todo:', error)
      alert('Error adding todo')
    }
  }

  const toggleComplete = async (id: string, completed: boolean) => {
    try {
      const { error } = await supabase
        .from('todos')
        .update({ completed: !completed })
        .eq('id', id)

      if (error) throw error
      setTodos(todos.map(todo => 
        todo.id === id ? { ...todo, completed: !completed } : todo
      ))
    } catch (error) {
      console.error('Error updating todo:', error)
      alert('Error updating todo')
    }
  }

  const startEditing = (id: string, title: string) => {
    setEditingId(id)
    setEditingText(title)
    setEditingPrompt('') // Reset prompt for AI enhancement
  }

  const saveEdit = async (id: string) => {
    if (!editingText.trim()) return

    try {
      const { error } = await supabase
        .from('todos')
        .update({ title: editingText.trim() })
        .eq('id', id)

      if (error) throw error
      setTodos(todos.map(todo => 
        todo.id === id ? { ...todo, title: editingText.trim() } : todo
      ))
      setEditingId(null)
      setEditingText('')
    } catch (error) {
      console.error('Error updating todo:', error)
      alert('Error updating todo')
    }
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditingText('')
    setEditingPrompt('')
  }

  const deleteTodo = async (id: string) => {
    if (!confirm('Are you sure you want to delete this todo?')) return

    try {
      const { error } = await supabase
        .from('todos')
        .delete()
        .eq('id', id)

      if (error) throw error
      setTodos(todos.filter(todo => todo.id !== id))
    } catch (error) {
      console.error('Error deleting todo:', error)
      alert('Error deleting todo')
    }
  }

  if (!userEmail) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Setting up your account...</h1>
          <p>Please refresh if the prompt didn't appear.</p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Loading your todos...</h1>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-400 via-red-500 to-red-600 py-8">
      <div className="max-w-md mx-auto px-4">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">Buy Coffee</h1>
        </div>

        {/* Tasks Section */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">Tasks</h2>
            <button className="text-white text-xl">⋮</button>
          </div>

          {/* Todo list */}
          <div className="space-y-3 mb-4">
            {todos.map(todo => (
              <div key={todo.id}>
                {editingId === todo.id ? (
                  // Expanded Edit Modal
                  <div className="bg-white rounded-lg p-6 shadow-lg">
                    {/* Title Input */}
                    <div className="mb-4">
                      <input
                        type="text"
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        className="w-full text-xl font-semibold border-none outline-none bg-transparent"
                        placeholder="Task title..."
                        autoFocus
                      />
                    </div>

                    {/* AI Prompt Section */}
                    <div className="mb-4">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Act / Eat Pomodoros
                      </label>
                      
                      <textarea
                        value={editingPrompt}
                        onChange={(e) => setEditingPrompt(e.target.value)}
                        placeholder="describe it better
give a step by step"
                        className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm resize-none"
                        rows={3}
                      />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-between items-center">
                      <button
                        onClick={() => deleteTodo(todo.id)}
                        className="text-red-500 hover:text-red-700"
                      >
                        🗑️
                      </button>
                      <div className="flex gap-2">
                        <button
                          onClick={cancelEdit}
                          className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => saveEdit(todo.id)}
                          className="px-4 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 transition-colors"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  // Collapsed Task Card
                  <div 
                    className="bg-white/90 backdrop-blur-sm rounded-lg p-4 shadow-sm cursor-pointer hover:bg-white transition-colors"
                    onClick={() => startEditing(todo.id, todo.title)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <input
                          type="checkbox"
                          checked={todo.completed}
                          onChange={(e) => {
                            e.stopPropagation() // Prevent opening edit modal
                            toggleComplete(todo.id, todo.completed)
                          }}
                          className="w-5 h-5 text-red-600 rounded focus:ring-red-500"
                        />
                        <span className={`text-gray-800 ${todo.completed ? 'line-through opacity-60' : ''}`}>
                          {todo.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500">0/1</span>
                        <button 
                          onClick={(e) => {
                            e.stopPropagation()
                            // Add any additional quick actions here
                          }}
                          className="text-gray-400 text-lg"
                        >
                          ⋮
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
            
            {todos.length === 0 && (
              <div className="bg-white/90 backdrop-blur-sm rounded-lg p-4 shadow-sm text-center text-gray-500">
                No tasks yet. Add one below!
              </div>
            )}
          </div>

          {/* Add Task Button */}
          <form onSubmit={addTodo}>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                placeholder="Enter new task..."
                className="flex-1 px-4 py-3 rounded-lg border-0 bg-white/20 text-white placeholder-white/70 focus:outline-none focus:ring-2 focus:ring-white/50"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-white/20 backdrop-blur-sm text-white py-4 rounded-lg font-semibold border border-white/30 hover:bg-white/30 transition-all duration-200"
            >
              ➕ Add Task
            </button>
          </form>
        </div>

        {/* Pomodoro Section */}
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-6 text-center border border-white/20">
          <div className="text-white">
            <div className="flex justify-center items-center gap-4 mb-2">
              <span className="text-sm">Pomodoro</span>
              <span className="text-2xl font-bold">0/2</span>
              <span className="text-sm">Finish At</span>
              <span className="text-2xl font-bold">10:48</span>
              <span className="text-xs opacity-70">(0.9h)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}