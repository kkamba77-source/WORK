'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Task, Event, Contact } from '@/lib/mock-db';
import { LayoutList, Calendar as CalendarIcon, CheckCircle2, Circle, Clock, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSession } from 'next-auth/react';

type ViewMode = 'list' | 'calendar';

export default function TasksPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const queryClient = useQueryClient();
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedEventId, setSelectedEventId] = useState<string>('ALL');

  const { data: tasks, isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ['tasks', selectedEventId],
    queryFn: () => {
      const url = selectedEventId === 'ALL' ? '/api/tasks' : `/api/tasks?event_id=${selectedEventId}`;
      return fetch(url).then(res => res.json());
    },
  });

  const { data: events } = useQuery<Event[]>({
    queryKey: ['events'],
    queryFn: () => fetch('/api/events').then(res => res.json()),
  });

  const { data: contacts } = useQuery<Contact[]>({
    queryKey: ['contacts'],
    queryFn: () => fetch('/api/contacts').then(res => res.json()),
  });

  // Optimistic UI for toggling task status
  const toggleMutation = useMutation({
    mutationFn: (task: Task) => {
      const newStatus = task.status === 'TODO' ? 'DONE' : 'TODO';
      const completedAt = newStatus === 'DONE' ? new Date().toISOString() : null;
      return fetch(`/api/tasks/${task.task_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, completed_at: completedAt }),
      }).then(res => res.json());
    },
    onMutate: async (toggledTask) => {
      await queryClient.cancelQueries({ queryKey: ['tasks', selectedEventId] });
      const previousTasks = queryClient.getQueryData<Task[]>(['tasks', selectedEventId]);
      
      queryClient.setQueryData<Task[]>(['tasks', selectedEventId], old => 
        old?.map(t => 
          t.task_id === toggledTask.task_id 
            ? { ...t, status: t.status === 'TODO' ? 'DONE' : 'TODO' }
            : t
        )
      );
      return { previousTasks };
    },
    onError: (err, newTodo, context) => {
      queryClient.setQueryData(['tasks', selectedEventId], context?.previousTasks);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks', selectedEventId] });
      // Update dashboard query as well
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const handleToggle = (task: Task) => {
    if (!isAdmin) return;
    toggleMutation.mutate(task);
  };

  const getContactName = (id: string) => contacts?.find(c => c.contact_id === id)?.name || 'Unknown';
  const getEventName = (id: string) => events?.find(e => e.event_id === id)?.event_name || 'Unknown';

  const todoTasks = tasks?.filter(t => t.status === 'TODO') || [];
  const doneTasks = tasks?.filter(t => t.status === 'DONE') || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">할 일 / 일정</h1>
          <p className="mt-1 text-sm text-gray-500">행사별 업무 체크리스트를 관리하세요.</p>
        </div>
        
        <div className="flex items-center gap-3 bg-white p-1 rounded-xl border border-gray-200 shadow-sm">
          <button 
            onClick={() => setViewMode('list')}
            className={cn("flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all", viewMode === 'list' ? "bg-gray-100 text-gray-900" : "text-gray-500 hover:text-gray-700")}
          >
            <LayoutList className="w-4 h-4" /> 리스트 뷰
          </button>
          <button 
            onClick={() => setViewMode('calendar')}
            className={cn("flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-all", viewMode === 'calendar' ? "bg-gray-100 text-gray-900" : "text-gray-500 hover:text-gray-700")}
          >
            <CalendarIcon className="w-4 h-4" /> 달력 뷰
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4 bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <label className="text-sm font-medium text-gray-700">행사 필터:</label>
        <select 
          value={selectedEventId}
          onChange={(e) => setSelectedEventId(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500 bg-white"
        >
          <option value="ALL">전체 행사</option>
          {events?.map(e => (
            <option key={e.event_id} value={e.event_id}>{e.event_name}</option>
          ))}
        </select>
      </div>

      {tasksLoading ? (
        <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>
      ) : viewMode === 'list' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* TODO List */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                진행 중 <span className="px-2 py-0.5 rounded-full bg-gray-200 text-gray-700 text-xs">{todoTasks.length}</span>
              </h2>
            </div>
            <div className="flex-1 p-5 space-y-3">
              {todoTasks.map(task => (
                <div key={task.task_id} className="flex gap-4 p-4 rounded-xl border border-gray-100 hover:border-primary-200 hover:shadow-sm transition-all group bg-white">
                  <button 
                    onClick={() => handleToggle(task)}
                    disabled={!isAdmin}
                    className="mt-0.5 text-gray-300 hover:text-primary-500 disabled:opacity-50 disabled:hover:text-gray-300 transition-colors"
                  >
                    <Circle className="w-6 h-6" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 mb-1">{task.title}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                      <span className="bg-gray-100 px-2 py-1 rounded-md max-w-[120px] truncate">{getEventName(task.event_id)}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> {task.due_date}</span>
                      <span>담당: {getContactName(task.assignee_id)}</span>
                    </div>
                  </div>
                </div>
              ))}
              {todoTasks.length === 0 && <p className="text-sm text-gray-500 text-center py-8">진행 중인 업무가 없습니다.</p>}
            </div>
          </div>

          {/* DONE List */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col">
            <div className="p-5 border-b border-gray-100 bg-gray-50/50">
              <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                완료됨 <span className="px-2 py-0.5 rounded-full bg-primary-100 text-primary-700 text-xs">{doneTasks.length}</span>
              </h2>
            </div>
            <div className="flex-1 p-5 space-y-3">
              {doneTasks.map(task => (
                <div key={task.task_id} className="flex gap-4 p-4 rounded-xl border border-gray-100 bg-gray-50 opacity-80 hover:opacity-100 transition-all">
                  <button 
                    onClick={() => handleToggle(task)}
                    disabled={!isAdmin}
                    className="mt-0.5 text-primary-600 hover:text-gray-400 disabled:opacity-50 transition-colors"
                    title={isAdmin ? "진행 중으로 복구" : ""}
                  >
                    <CheckCircle2 className="w-6 h-6" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-500 line-through mb-1">{task.title}</p>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
                      <span className="bg-white px-2 py-1 rounded-md border border-gray-200">{getEventName(task.event_id)}</span>
                      <span>담당: {getContactName(task.assignee_id)}</span>
                    </div>
                  </div>
                </div>
              ))}
              {doneTasks.length === 0 && <p className="text-sm text-gray-500 text-center py-8">완료된 업무가 없습니다.</p>}
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white p-12 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center justify-center text-gray-500">
          <CalendarIcon className="w-12 h-12 text-gray-300 mb-4" />
          <p>달력 뷰는 현재 준비 중입니다.</p>
          <p className="text-sm mt-2">일정 라이브러리 연동 후 제공될 예정입니다.</p>
        </div>
      )}
    </div>
  );
}
