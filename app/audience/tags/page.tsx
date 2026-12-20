'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Tag as TagIcon, Plus, Users, Search, Check, Trash2, ArrowLeft, RefreshCw, AlertCircle } from 'lucide-react';

interface TagItem {
  id: string;
  name: string;
  color: string;
  subscriber_count: number;
  created_at: string;
}

export default function AudienceTagsPage() {
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState('#155DFC');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const colors = ['#155DFC', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4'];

  const fetchTags = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/tags');
      const data = await res.json();
      if (data.success) {
        setTags(data.data);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTags();
  }, []);

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagName.trim()) return;

    try {
      setSubmitting(true);
      setError(null);
      const res = await fetch('/api/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: tagName.trim(), color: tagColor }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create tag');

      setTagName('');
      setModalOpen(false);
      await fetchTags();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredTags = tags.filter((t) => t.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-bluewave-100 pb-5">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/audience" className="text-xs font-semibold text-slate-500 hover:text-navy flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Audience
            </Link>
          </div>
          <h1 className="text-2xl font-extrabold text-navy tracking-tight flex items-center gap-2.5">
            <TagIcon className="w-6 h-6 text-bluewave-600" />
            Contact Tags
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Organize and label subscribers to create precise targeted segments and automated journeys.
          </p>
        </div>

        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-bluewave-600 text-white font-semibold text-sm hover:bg-bluewave-700 shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Create New Tag
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Filter and stats bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-4 rounded-xl border border-bluewave-100 shadow-sm">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search tags by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-bluewave-600"
          />
        </div>
        <div className="flex items-center gap-4 text-xs font-semibold text-slate-600">
          <span>{tags.length} Total Tags</span>
          <button
            onClick={fetchTags}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tags Grid */}
      {loading ? (
        <div className="p-12 text-center text-slate-500 text-sm">Loading tags...</div>
      ) : filteredTags.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-bluewave-200 p-12 text-center">
          <TagIcon className="w-12 h-12 text-bluewave-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-navy">No tags found</h3>
          <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            {search ? 'No tags matched your search filter.' : 'Tags help you label contacts by interest, product usage, or lead stage.'}
          </p>
          {!search && (
            <button
              onClick={() => setModalOpen(true)}
              className="mt-4 px-4 py-2 rounded-lg bg-bluewave-600 text-white font-semibold text-xs hover:bg-bluewave-700"
            >
              Add First Tag
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTags.map((tag) => (
            <div
              key={tag.id}
              className="bg-white rounded-xl border border-bluewave-100 p-5 shadow-sm hover:border-bluewave-300 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white shadow-sm"
                    style={{ backgroundColor: tag.color || '#155DFC' }}
                  >
                    <TagIcon className="w-3 h-3" />
                    {tag.name}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {new Date(tag.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-600 text-sm mt-3">
                  <Users className="w-4 h-4 text-bluewave-600" />
                  <span className="font-semibold text-navy">{tag.subscriber_count}</span>
                  <span className="text-xs text-slate-500">active subscribers</span>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                <Link
                  href={`/audience?tag=${encodeURIComponent(tag.name)}`}
                  className="text-xs font-semibold text-bluewave-600 hover:text-bluewave-800"
                >
                  View Contacts &rarr;
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-bluewave-100 animate-in fade-in zoom-in-95 duration-150">
            <h2 className="text-lg font-bold text-navy mb-1">Create Audience Tag</h2>
            <p className="text-xs text-slate-500 mb-4">
              Enter a concise tag name and pick a color badge for visual categorization.
            </p>

            <form onSubmit={handleCreateTag} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Tag Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. VIP Customer, Webinar Attendee, Newsletter"
                  value={tagName}
                  onChange={(e) => setTagName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:border-bluewave-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-2">Badge Color</label>
                <div className="flex items-center gap-2.5">
                  {colors.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setTagColor(c)}
                      className="w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110 shadow-sm"
                      style={{ backgroundColor: c }}
                    >
                      {tagColor === c && <Check className="w-4 h-4 text-white stroke-[3]" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-bluewave-600 text-white font-semibold text-xs hover:bg-bluewave-700 disabled:opacity-50"
                >
                  {submitting ? 'Creating...' : 'Create Tag'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
