'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Event } from '@/lib/mock-db';
import { Plus, Edit2, Trash2, X, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSession } from 'next-auth/react';

export default function EventsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const queryClient = useQueryClient();
  const [isSlideOpen, setIsSlideOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);

  const { data: events, isLoading } = useQuery<Event[]>({
    queryKey: ['events'],
    queryFn: () => fetch('/api/events').then(res => res.json()),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/events/${id}`, { method: 'DELETE' }),
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: ['events'] });
      const previousEvents = queryClient.getQueryData<Event[]>(['events']);
      queryClient.setQueryData<Event[]>(['events'], old => 
        old?.filter(e => e.event_id !== deletedId)
      );
      return { previousEvents };
    },
    onError: (err, variables, context) => {
      queryClient.setQueryData(['events'], context?.previousEvents);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
    },
  });

  const saveMutation = useMutation({
    mutationFn: (newEvent: Partial<Event>) => {
      const url = newEvent.event_id ? `/api/events/${newEvent.event_id}` : '/api/events';
      const method = newEvent.event_id ? 'PUT' : 'POST';
      return fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEvent),
      }).then(res => res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      setIsSlideOpen(false);
      setEditingEvent(null);
    },
  });

  const handleDelete = (id: string) => {
    if (confirm('정말 삭제하시겠습니까? (소프트 삭제)')) {
      deleteMutation.mutate(id);
    }
  };

  const handleEdit = (event: Event) => {
    setEditingEvent(event);
    setIsSlideOpen(true);
  };

  const handleCreate = () => {
    setEditingEvent(null);
    setIsSlideOpen(true);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const eventData = {
      event_id: editingEvent?.event_id,
      event_name: formData.get('event_name') as string,
      client: formData.get('client') as string,
      start_date: formData.get('start_date') as string,
      end_date: formData.get('end_date') as string,
      status: formData.get('status') as any,
    };
    saveMutation.mutate(eventData);
  };

  return (
    <div className="space-y-6 relative h-full">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">행사 관리</h1>
          <p className="mt-1 text-sm text-gray-500">모든 행사를 조회하고 관리합니다.</p>
        </div>
        {isAdmin && (
          <button
            onClick={handleCreate}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-xl hover:bg-primary-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            새 행사 등록
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left text-gray-500">
            <thead className="text-xs text-gray-700 uppercase bg-gray-50 border-b border-gray-100">
              <tr>
                <th scope="col" className="px-6 py-4 font-semibold">행사명</th>
                <th scope="col" className="px-6 py-4 font-semibold">주최기관</th>
                <th scope="col" className="px-6 py-4 font-semibold">일정</th>
                <th scope="col" className="px-6 py-4 font-semibold">상태</th>
                {isAdmin && <th scope="col" className="px-6 py-4 font-semibold text-right">액션</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} className="px-6 py-8 text-center text-gray-400">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                    데이터를 불러오는 중...
                  </td>
                </tr>
              ) : events?.map((event) => (
                <tr key={event.event_id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 font-medium text-gray-900">{event.event_name}</td>
                  <td className="px-6 py-4">{event.client}</td>
                  <td className="px-6 py-4">{event.start_date} ~ {event.end_date}</td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-medium",
                      event.status === '준비' && "bg-yellow-100 text-yellow-800",
                      event.status === '진행' && "bg-blue-100 text-blue-800",
                      event.status === '완료' && "bg-green-100 text-green-800",
                      event.status === '보류' && "bg-gray-100 text-gray-800"
                    )}>
                      {event.status}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleEdit(event)} className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => handleDelete(event.event_id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
              {events?.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} className="px-6 py-8 text-center text-gray-500">
                    등록된 행사가 없습니다.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-in Panel Overlay */}
      {isSlideOpen && (
        <div 
          className="fixed inset-0 bg-black/20 z-40 transition-opacity" 
          onClick={() => setIsSlideOpen(false)} 
        />
      )}

      {/* Slide-in Panel */}
      <div className={cn(
        "fixed top-0 right-0 h-full w-full max-w-md bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col",
        isSlideOpen ? "translate-x-0" : "translate-x-full"
      )}>
        <div className="flex justify-between items-center p-6 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">
            {editingEvent ? '행사 수정' : '새 행사 등록'}
          </h2>
          <button onClick={() => setIsSlideOpen(false)} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <form id="event-form" onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">행사명</label>
              <input name="event_name" defaultValue={editingEvent?.event_name} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">주최/발주 기관</label>
              <input name="client" defaultValue={editingEvent?.client} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">시작일</label>
                <input type="date" name="start_date" defaultValue={editingEvent?.start_date} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">종료일</label>
                <input type="date" name="end_date" defaultValue={editingEvent?.end_date} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">진행 상태</label>
              <select name="status" defaultValue={editingEvent?.status || '준비'} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all bg-white">
                <option value="준비">준비</option>
                <option value="진행">진행</option>
                <option value="보류">보류</option>
                <option value="완료">완료</option>
              </select>
            </div>
          </form>
        </div>

        <div className="p-6 border-t border-gray-100 bg-gray-50 flex gap-3">
          <button onClick={() => setIsSlideOpen(false)} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-xl hover:bg-gray-100 transition-colors">
            취소
          </button>
          <button form="event-form" type="submit" disabled={saveMutation.isPending} className="flex-1 px-4 py-2.5 bg-primary-600 text-white font-medium rounded-xl hover:bg-primary-700 transition-colors flex justify-center items-center">
            {saveMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : '저장'}
          </button>
        </div>
      </div>
    </div>
  );
}
