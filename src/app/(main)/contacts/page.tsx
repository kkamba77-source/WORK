'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Contact } from '@/lib/mock-db';
import { Mail, Phone, Plus, Trash2, Edit2, Loader2, UserCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSession } from 'next-auth/react';

type FilterType = 'ALL' | '내부' | '프리랜서' | '외주';

export default function ContactsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === 'ADMIN';
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<FilterType>('ALL');

  const { data: contacts, isLoading } = useQuery<Contact[]>({
    queryKey: ['contacts'],
    queryFn: () => fetch('/api/contacts').then(res => res.json()),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/contacts/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['contacts'] });
    },
  });

  const handleDelete = (id: string) => {
    if (confirm('정말 삭제하시겠습니까?')) {
      deleteMutation.mutate(id);
    }
  };

  const filteredContacts = contacts?.filter(c => filter === 'ALL' || c.role_type === filter) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">담당자 연락망</h1>
          <p className="mt-1 text-sm text-gray-500">행사에 참여하는 인력의 연락처를 관리합니다.</p>
        </div>
        {isAdmin && (
          <button className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white text-sm font-medium rounded-xl hover:bg-primary-700 transition-colors shadow-sm">
            <Plus className="w-4 h-4" />
            새 연락처 등록
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {['ALL', '내부', '프리랜서', '외주'].map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f as FilterType)}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-medium transition-colors whitespace-nowrap",
              filter === f 
                ? "bg-gray-900 text-white" 
                : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200"
            )}
          >
            {f === 'ALL' ? '전체' : f}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary-600" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredContacts.map(contact => (
            <div key={contact.contact_id} className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow group relative">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-gray-50 border border-gray-100 flex items-center justify-center text-gray-400">
                    <UserCircle2 className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg">{contact.name}</h3>
                    <span className={cn(
                      "inline-flex px-2 py-0.5 rounded text-xs font-medium mt-1",
                      contact.role_type === '내부' && "bg-blue-50 text-blue-700",
                      contact.role_type === '프리랜서' && "bg-purple-50 text-purple-700",
                      contact.role_type === '외주' && "bg-orange-50 text-orange-700"
                    )}>
                      {contact.role_type}
                    </span>
                  </div>
                </div>
                
                {isAdmin && (
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-1.5 text-gray-400 hover:text-primary-600 rounded-lg hover:bg-primary-50">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDelete(contact.contact_id)} className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
              
              <div className="space-y-3 pt-4 border-t border-gray-50">
                <a href={`tel:${contact.phone}`} className="flex items-center gap-3 text-sm text-gray-600 hover:text-primary-600 transition-colors">
                  <Phone className="w-4 h-4 text-gray-400" />
                  {contact.phone}
                </a>
                <a href={`mailto:${contact.email}`} className="flex items-center gap-3 text-sm text-gray-600 hover:text-primary-600 transition-colors">
                  <Mail className="w-4 h-4 text-gray-400" />
                  {contact.email}
                </a>
              </div>
            </div>
          ))}
          {filteredContacts.length === 0 && (
            <div className="col-span-full py-12 text-center text-gray-500">
              해당 조건의 연락처가 없습니다.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
