'use client';

import { useQuery } from '@tanstack/react-query';
import { Event, Task } from '@/lib/mock-db';
import { Calendar, CheckCircle2, Clock } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function DashboardPage() {
  const { data: events, isLoading: eventsLoading } = useQuery<Event[]>({
    queryKey: ['events'],
    queryFn: () => fetch('/api/events').then(res => res.json()),
  });

  const { data: tasks, isLoading: tasksLoading } = useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: () => fetch('/api/tasks').then(res => res.json()),
  });

  if (eventsLoading || tasksLoading) {
    return <div className="animate-pulse flex space-x-4">Loading dashboard...</div>;
  }

  const activeEvents = events?.filter(e => e.status === '진행') || [];
  const todoTasks = tasks?.filter(t => t.status === 'TODO') || [];
  
  // Calculate D-7 tasks
  const today = new Date();
  const d7 = new Date();
  d7.setDate(today.getDate() + 7);
  
  const upcomingTasks = todoTasks.filter(t => {
    const due = new Date(t.due_date);
    return due >= today && due <= d7;
  });

  const progress = events?.length 
    ? Math.round((events.filter(e => e.status === '완료').length / events.length) * 100) 
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">대시보드</h1>
        <p className="mt-1 text-sm text-gray-500">행사 진행 현황과 오늘의 할 일을 한눈에 확인하세요.</p>
      </div>

      {/* Top Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="p-3 bg-red-50 text-red-600 rounded-xl">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">마감 임박 (D-7)</p>
            <p className="text-2xl font-bold text-gray-900">{upcomingTasks.length}건</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
          <div className="flex justify-between items-center mb-2">
            <p className="text-sm font-medium text-gray-500">전체 행사 진행률</p>
            <span className="text-sm font-bold text-primary-600">{progress}%</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2.5">
            <div className="bg-primary-600 h-2.5 rounded-full" style={{ width: `${progress}%` }}></div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4">
          <div className="p-3 bg-primary-50 text-primary-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">남은 할 일</p>
            <p className="text-2xl font-bold text-gray-900">{todoTasks.length}건</p>
          </div>
        </div>
      </div>

      {/* 2-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Tasks */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h3 className="text-lg font-semibold text-gray-900">오늘 마감인 할 일</h3>
            <Link href="/tasks" className="text-sm font-medium text-primary-600 hover:text-primary-700">전체보기</Link>
          </div>
          <div className="divide-y divide-gray-100">
            {todoTasks.slice(0, 5).map(task => (
              <div key={task.task_id} className="p-6 hover:bg-gray-50 transition-colors flex items-center justify-between group">
                <div className="flex items-start space-x-4">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">{task.title}</p>
                    <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                      <Calendar className="w-3 h-3" /> {task.due_date}
                    </p>
                  </div>
                </div>
                <button className="flex items-center justify-center w-8 h-8 rounded-full border border-gray-300 text-gray-400 hover:border-primary-500 hover:text-primary-500 hover:bg-primary-50 transition-all">
                  <CheckCircle2 className="w-5 h-5" />
                </button>
              </div>
            ))}
            {todoTasks.length === 0 && (
              <div className="p-6 text-center text-sm text-gray-500">오늘 마감인 할 일이 없습니다. 🎉</div>
            )}
          </div>
        </div>

        {/* Right: Events */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h3 className="text-lg font-semibold text-gray-900">진행 중인 행사</h3>
            <Link href="/events" className="text-sm font-medium text-primary-600 hover:text-primary-700">전체보기</Link>
          </div>
          <div className="divide-y divide-gray-100">
            {activeEvents.slice(0, 5).map(event => (
              <div key={event.event_id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex justify-between items-start mb-2">
                  <p className="text-sm font-bold text-gray-900">{event.event_name}</p>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {event.status}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-gray-500">
                  <span>{event.client}</span>
                  <span>{event.start_date} ~ {event.end_date}</span>
                </div>
              </div>
            ))}
            {activeEvents.length === 0 && (
              <div className="p-6 text-center text-sm text-gray-500">현재 진행 중인 행사가 없습니다.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
