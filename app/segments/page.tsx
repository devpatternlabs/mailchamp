'use client';

import React, { useState, useEffect } from 'react';
import { Filter, Plus, Users, Trash2, Check, RefreshCw } from 'lucide-react';

export default function SegmentsPage() {
  const [segments, setSegments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  // New Segment Builder State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [matchType, setMatchType] = useState<'all' | 'any'>('all');
  const [conditions, setConditions] = useState<Array<{ field: string; operator: string; value: string }>>([
    { field: 'tag', operator: 'equals', value: 'VIP' },
  ]);
  const [previewCount, setPreviewCount] = useState<number | null>(null);
  const [previewSample, setPreviewSample] = useState<any[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);

  const fetchSegments = async () => {
    try {
      const res = await fetch('/api/segments');
      const data = await res.json();
      if (data.success) {
        setSegments(data.segments);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSegments();
  }, []);

  // Update dynamic preview whenever conditions change
  useEffect(() => {
    if (!modalOpen) return;
    const timer = setTimeout(async () => {
      setPreviewLoading(true);
      try {
        const res = await fetch('/api/segments/preview', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ match_type: matchType, conditions }),
        });
        const data = await res.json();
        if (data.success) {
          setPreviewCount(data.count);
          setPreviewSample(data.sample || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setPreviewLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [matchType, conditions, modalOpen]);

  const addCondition = () => {
    setConditions([...conditions, { field: 'tag', operator: 'equals', value: '' }]);
  };

  const removeCondition = (index: number) => {
    setConditions(conditions.filter((_, i) => i !== index));
  };

  const updateCondition = (index: number, key: string, val: string) => {
    const updated = [...conditions];
    (updated[index] as any)[key] = val;
    setConditions(updated);
  };

  const handleSaveSegment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    try {
      const res = await fetch('/api/segments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          match_type: matchType,
          conditions,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setModalOpen(false);
        setName('');
        setDescription('');
        fetchSegments();
      } else {
        alert(data.error);
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest">Precision Targeting</span>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">Audience Segments</h1>
          <p className="text-mutedText text-sm mt-0.5">
            Build dynamic audience rules using multi-attribute filters (tags, status, engagement).
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Create Segment</span>
        </button>
      </div>

      {/* Segments Grid */}
      {loading ? (
        <div className="p-12 text-center text-xs text-mutedText">Loading segments...</div>
      ) : segments.length === 0 ? (
        <div className="bg-white p-16 rounded-2xl border border-stroke text-center">
          <Filter className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-navy">No segments defined yet</h3>
          <p className="text-xs text-mutedText mt-1">Create your first segment to target specific subscriber groups.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {segments.map((seg) => (
            <div key={seg.id} className="bg-white p-6 rounded-2xl border border-stroke shadow-card space-y-4 hover:shadow-elevated transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-bold text-navy">{seg.name}</h3>
                  <p className="text-xs text-mutedText mt-0.5">{seg.description || 'Custom audience segment'}</p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-ice/70 text-bluewave-700 font-bold text-xs flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  <span>{seg.cached_count} matches</span>
                </span>
              </div>

              {/* Conditions List */}
              <div className="space-y-1.5 pt-2 border-t border-stroke text-xs">
                <span className="text-[10px] font-bold uppercase text-slate-400">
                  Rules (Match {seg.match_type.toUpperCase()}):
                </span>
                {(seg.conditions || []).map((c: any, i: number) => (
                  <div key={i} className="flex items-center gap-1.5 bg-[#f8faff] p-2 rounded-lg border border-stroke text-[11px] font-medium text-slate-700">
                    <span className="font-mono text-bluewave-600">{c.field}</span>
                    <span className="text-slate-400">{c.operator}</span>
                    <strong className="text-navy">"{c.value}"</strong>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Segment Builder Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-navy/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-7 shadow-modal border border-stroke space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-stroke pb-3">
              <div>
                <h3 className="text-lg font-bold text-navy">New Audience Segment</h3>
                <p className="text-xs text-mutedText">Configure multi-attribute criteria to filter subscribers</p>
              </div>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-navy font-bold">
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSegment} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-navy block mb-1">Segment Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. High Value VIPs"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain focus:ring-2 focus:ring-bluewave-500/20"
                />
              </div>

              <div>
                <label className="font-bold text-navy block mb-1">Description</label>
                <input
                  type="text"
                  placeholder="Optional notes regarding this segment"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-[#f8faff] border border-stroke rounded-xl px-4 py-2.5 text-xs text-textMain"
                />
              </div>

              {/* Match Criteria */}
              <div className="p-4 rounded-xl bg-[#f8faff] border border-stroke space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-navy">Rule Conjunction:</span>
                  <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-stroke text-xs">
                    <button
                      type="button"
                      onClick={() => setMatchType('all')}
                      className={`px-3 py-1 rounded-md font-bold transition-colors ${matchType === 'all' ? 'bg-bluewave-600 text-white' : 'text-slate-600'}`}
                    >
                      Match ALL (AND)
                    </button>
                    <button
                      type="button"
                      onClick={() => setMatchType('any')}
                      className={`px-3 py-1 rounded-md font-bold transition-colors ${matchType === 'any' ? 'bg-bluewave-600 text-white' : 'text-slate-600'}`}
                    >
                      Match ANY (OR)
                    </button>
                  </div>
                </div>

                {/* Conditions Rows */}
                <div className="space-y-2">
                  {conditions.map((cond, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <select
                        value={cond.field}
                        onChange={(e) => updateCondition(idx, 'field', e.target.value)}
                        className="bg-white border border-stroke rounded-lg px-2.5 py-1.5 font-medium text-slate-700"
                      >
                        <option value="tag">Tag</option>
                        <option value="status">Status</option>
                        <option value="email">Email</option>
                      </select>

                      <select
                        value={cond.operator}
                        onChange={(e) => updateCondition(idx, 'operator', e.target.value)}
                        className="bg-white border border-stroke rounded-lg px-2.5 py-1.5 font-medium text-slate-700"
                      >
                        <option value="equals">equals</option>
                        <option value="not_equals">does not equal</option>
                        <option value="contains">contains</option>
                      </select>

                      <input
                        type="text"
                        placeholder="Value (e.g. VIP)"
                        value={cond.value}
                        onChange={(e) => updateCondition(idx, 'value', e.target.value)}
                        className="flex-1 bg-white border border-stroke rounded-lg px-3 py-1.5 text-xs text-textMain"
                      />

                      {conditions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCondition(idx)}
                          className="p-1.5 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={addCondition}
                  className="text-bluewave-600 hover:underline font-bold text-xs"
                >
                  + Add Condition Rule
                </button>
              </div>

              {/* Dynamic Live Count Preview */}
              <div className="p-4 rounded-xl bg-ice/40 border border-bluewave-200 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-bold text-bluewave-900 block">Live Match Count Preview:</span>
                  <span className="text-xs text-bluewave-700">
                    {previewLoading ? 'Evaluating criteria...' : `${previewCount ?? 0} contacts match these rules right now.`}
                  </span>
                </div>
                <div className="text-xl font-extrabold text-bluewave-800">
                  {previewCount ?? '—'}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-stroke">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-stroke text-slate-600 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!name.trim()}
                  className="px-5 py-2 bg-bluewave-600 hover:bg-bluewave-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold"
                >
                  Save Segment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
