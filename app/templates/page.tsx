'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Layers,
  Eye,
  Plus,
  Check,
  ArrowRight,
  Sparkles,
  Search,
  Smartphone,
  Monitor,
  Copy,
  Tag,
  Star,
  ExternalLink,
  Flame,
  Edit3,
  Maximize2,
} from 'lucide-react';
import { STARTER_TEMPLATES } from '@/packages/email/template-library';

export default function TemplatesPage() {
  const router = useRouter();
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPreview, setSelectedPreview] = useState<any>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [creatingId, setCreatingId] = useState<string | null>(null);

  useEffect(() => {
    async function loadTemplates() {
      try {
        const res = await fetch('/api/templates');
        const json = await res.json().catch(() => ({}));
        let initialList: any[] = [];
        if (json?.success && Array.isArray(json.data) && json.data.length > 0) {
          initialList = json.data;
        } else {
          initialList = STARTER_TEMPLATES;
        }

        let merged = initialList;
        if (typeof window !== 'undefined') {
          merged = initialList.map((tmpl) => {
            if (!tmpl || !tmpl.id) return tmpl;
            try {
              const local = localStorage.getItem(`bluewave_tpl_${tmpl.id}`);
              if (local) {
                const parsed = JSON.parse(local);
                if (parsed && Array.isArray(parsed.blocks)) {
                  if (tmpl.id === 'tmpl-promo-bluewave-exclusive' && parsed.blocks.length < 8) {
                    localStorage.removeItem(`bluewave_tpl_${tmpl.id}`);
                    return tmpl;
                  }
                  return {
                    ...tmpl,
                    name: parsed.subjectTitle || tmpl.name,
                    html_content: parsed.html || tmpl.html_content,
                    structure_json: { blocks: parsed.blocks },
                  };
                }
              }
            } catch (_) {}
            return tmpl;
          });
        }
        setTemplates(merged.filter(Boolean));
      } catch (err) {
        console.error('Failed to load templates from API:', err);
        setTemplates(STARTER_TEMPLATES);
      } finally {
        setLoading(false);
      }
    }
    loadTemplates();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    templates.forEach((t) => {
      if (t && t.category) set.add(String(t.category));
    });
    return ['All', ...Array.from(set)];
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (!t) return false;
      const tName = String(t.name || '');
      const tDesc = String(t.description || '');
      const tCat = String(t.category || '');
      const q = searchQuery.toLowerCase().trim();

      const matchCat =
        selectedCategory === 'All' ||
        tCat.toLowerCase() === selectedCategory.toLowerCase();

      const matchSearch =
        !q ||
        tName.toLowerCase().includes(q) ||
        tDesc.toLowerCase().includes(q) ||
        tCat.toLowerCase().includes(q);

      return matchCat && matchSearch;
    });
  }, [templates, selectedCategory, searchQuery]);

  const handleUseTemplate = async (tmpl: any) => {
    try {
      setCreatingId(tmpl.id);
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${tmpl.name}`,
          subject: tmpl.subject_default || `${tmpl.name}: Updates for {{first_name}}`,
          preview_text: tmpl.description || 'Exclusive offer & updates inside.',
          from_name: 'Bluewave Team',
          from_email: 'hello@bluewave.mail',
          segment_id: 'all',
          html_body: tmpl.html_content || tmpl.html || '',
          text_body: (tmpl.html_content || tmpl.html || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
          structure_json: tmpl.structure_json || null,
          status: 'draft',
        }),
      });
      const data = await res.json();
      if (data.success && data.campaign?.id) {
        // Open directly in full-screen Elementor visual editor
        router.push(`/campaigns/${data.campaign.id}/editor`);
      } else {
        alert(data.error || 'Failed to create campaign');
      }
    } catch (e: any) {
      alert(e.message || 'Network error');
    } finally {
      setCreatingId(null);
    }
  };

  const handleCopyHtml = (tmpl: any) => {
    try {
      const rawHtml = tmpl.html_content || tmpl.html || '';
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(rawHtml).catch(() => {});
      }
      setCopiedId(tmpl.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (_) {}
  };

  const getPersonalizedPreviewHtml = (rawHtml: string) => {
    if (!rawHtml || typeof rawHtml !== 'string') return '';
    return rawHtml
      .replace(/\{\{first_name\}\}/g, 'Sarah')
      .replace(/\{\{website_url\}\}/g, 'https://bluewavw.vercel.app')
      .replace(/\{\{hero_image_url\}\}/g, 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&auto=format&fit=crop&q=80')
      .replace(/\{\{cta_url\}\}/g, 'https://bluewavw.vercel.app')
      .replace(/\{\{company_name\}\}/g, 'Bluewave')
      .replace(/\{\{company_address\}\}/g, '100 Enterprise Way, Suite 400, San Francisco, CA 94107')
      .replace(/\{\{preferences_url\}\}/g, 'https://bluewavw.vercel.app/settings/preferences')
      .replace(/\{\{unsubscribe_url\}\}/g, 'https://bluewavw.vercel.app/unsubscribe')
      .replace(/\{\{email\}\}/g, 'sarah@example.com');
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-bluewave-600 uppercase tracking-widest flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-bluewave-600" />
            Design & Template Gallery
          </span>
          <h1 className="text-3xl font-extrabold text-navy tracking-tight mt-1">
            Email Templates Library
          </h1>
          <p className="text-mutedText text-sm mt-0.5">
            Battle-tested, responsive email layouts designed for maximum deliverability and conversion across all devices.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-4 py-2 bg-white border border-stroke rounded-xl text-xs text-navy focus:outline-none focus:ring-2 focus:ring-bluewave-500/20 w-56 shadow-sm"
            />
          </div>

          <Link
            href="/templates/tmpl-promo-bluewave-exclusive/edit"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-bluewave-600 to-indigo-600 hover:from-bluewave-700 hover:to-indigo-700 shadow-md shadow-bluewave-600/20 transition-all hover:scale-[1.02]"
            title="Open Elementor-style Drag & Drop Visual Builder"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Visual Template Editor</span>
          </Link>

          <Link
            href="/templates/new"
            className="flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 bg-white hover:bg-slate-50 border border-stroke shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Blank</span>
          </Link>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? 'bg-navy text-white shadow-sm'
                : 'bg-white text-slate-600 border border-stroke hover:border-slate-300 hover:text-navy'
            }`}
          >
            {cat === 'Promotional Offers' ? '🔥 Promotional' : cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-bluewave-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-xs text-mutedText font-medium">Loading templates library...</p>
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl border border-stroke shadow-card space-y-3">
          <p className="text-sm font-bold text-navy">No templates matched your filter</p>
          <p className="text-xs text-mutedText">Try adjusting your search terms or category selection.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((t) => {
            const isFeatured = t.id === 'tmpl-promo-bluewave-exclusive';
            const rawHtml = t.html_content || t.html || '';

            return (
              <div
                key={t.id}
                className={`bg-white rounded-2xl border transition-all flex flex-col justify-between overflow-hidden group ${
                  isFeatured
                    ? 'border-bluewave-500 shadow-elevated ring-2 ring-bluewave-500/20'
                    : 'border-stroke shadow-card hover:shadow-elevated hover:border-bluewave-300'
                }`}
              >
                {/* Visual Header / Thumbnail Mock */}
                <div className="relative bg-gradient-to-br from-slate-50 to-blue-50/50 p-6 border-b border-stroke flex flex-col items-center justify-center min-h-[190px] overflow-hidden">
                  {isFeatured && (
                    <div className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[10px] font-extrabold uppercase tracking-wider shadow-md">
                      <Flame className="w-3 h-3 fill-white" />
                      Featured Promo (30% OFF)
                    </div>
                  )}

                  <div className="absolute top-3 right-3">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/90 border border-stroke text-slate-600 shadow-xs">
                      {t.category || 'General'}
                    </span>
                  </div>

                  {isFeatured ? (
                    <div className="w-full max-w-[280px] bg-white rounded-xl shadow-md border border-bluewave-200 p-3.5 space-y-2 mt-4 transform group-hover:scale-105 transition-transform">
                      <div className="w-full h-12 rounded-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-sky-500 flex items-center justify-center text-white font-extrabold text-xs shadow-inner">
                        BLUEWAVE • 30% OFF
                      </div>
                      <div className="space-y-1">
                        <div className="h-2 w-3/4 bg-slate-200 rounded"></div>
                        <div className="h-2 w-1/2 bg-slate-100 rounded"></div>
                      </div>
                      <div className="flex justify-center pt-1">
                        <span className="text-[9px] font-mono font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded border border-amber-200">
                          PROMO CODE: BLUE30
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full max-w-[260px] bg-white rounded-xl shadow-sm border border-stroke p-4 space-y-2 transform group-hover:scale-105 transition-transform">
                      <div className="h-8 rounded-lg bg-gradient-to-r from-navy to-bluewave-700 flex items-center justify-center text-white text-[11px] font-bold">
                        {(t.name || 'Template').substring(0, 24)}...
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded"></div>
                      <div className="h-2 w-2/3 bg-slate-100 rounded"></div>
                    </div>
                  )}
                  {/* Hover Quick Edit Overlay */}
                  <Link
                    href={`/templates/${t.id}/edit`}
                    className="absolute inset-0 bg-navy/60 backdrop-blur-[2px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10"
                  >
                    <span className="flex items-center gap-1.5 px-4 py-2 bg-white text-navy font-extrabold text-xs rounded-xl shadow-lg hover:bg-slate-50 transition-transform transform hover:scale-105">
                      <Edit3 className="w-3.5 h-3.5 text-bluewave-600" />
                      <span>Edit in Visual Builder</span>
                    </span>
                  </Link>
                </div>

                {/* Card Content */}
                <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs text-bluewave-600 font-bold">
                      <Tag className="w-3 h-3" />
                      <span>{t.category}</span>
                    </div>
                    <h3 className="text-base font-bold text-navy group-hover:text-bluewave-600 transition-colors">
                      {t.name}
                    </h3>
                    <p className="text-xs text-mutedText leading-relaxed line-clamp-2">
                      {t.description || 'Professional responsive email template with pre-tested delivery layout.'}
                    </p>
                  </div>

                  {/* Actions Bar */}
                  <div className="pt-4 border-t border-stroke flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSelectedPreview(t)}
                        className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy transition-colors py-1.5 px-2 rounded-lg hover:bg-slate-100"
                      >
                        <Eye className="w-3.5 h-3.5 text-slate-500" />
                        <span>Preview</span>
                      </button>

                      <Link
                        href={`/templates/${t.id}`}
                        className="flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 py-1.5 px-2.5 rounded-lg transition-colors shadow-2xs"
                        title="View Full Page email template"
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-slate-600" />
                        <span>Full Page</span>
                      </Link>

                      <Link
                        href={`/templates/${t.id}/edit`}
                        className="flex items-center gap-1 text-xs font-bold text-bluewave-700 bg-bluewave-50 hover:bg-bluewave-100 border border-bluewave-200 py-1.5 px-2.5 rounded-lg transition-colors shadow-xs"
                        title="Edit picture, text & layout in visual Elementor builder"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-bluewave-600" />
                        <span>Edit</span>
                      </Link>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyHtml(t)}
                        title="Copy HTML to clipboard"
                        className="p-1.5 rounded-lg border border-stroke hover:bg-slate-50 text-slate-500 hover:text-navy transition-colors"
                      >
                        {copiedId === t.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleUseTemplate(t)}
                        disabled={creatingId === t.id}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs shadow-sm transition-all ${
                          isFeatured
                            ? 'bg-gradient-to-r from-bluewave-600 to-indigo-600 hover:from-bluewave-700 hover:to-indigo-700 text-white shadow-bluewave-600/20'
                            : 'bg-navy hover:bg-navy/90 text-white'
                        }`}
                      >
                        <span>{creatingId === t.id ? 'Creating...' : 'Use'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Responsive Preview Modal */}
      {selectedPreview && (
        <div className="fixed inset-0 bg-navy/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full p-6 shadow-modal border border-stroke space-y-4 max-h-[92vh] flex flex-col">
            {/* Modal Top Bar */}
            <div className="flex items-center justify-between border-b border-stroke pb-3">
              <div>
                <span className="text-[10px] font-bold text-bluewave-600 uppercase tracking-widest">
                  {selectedPreview.category}
                </span>
                <h3 className="text-lg font-bold text-navy flex items-center gap-2">
                  <span>{selectedPreview.name}</span>
                  {selectedPreview.id === 'tmpl-promo-bluewave-exclusive' && (
                    <span className="text-[10px] font-extrabold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full border border-amber-300">
                      30% OFF Special
                    </span>
                  )}
                </h3>
              </div>

              {/* Viewport switcher, Edit & Close */}
              <div className="flex items-center gap-2 sm:gap-3">
                <Link
                  href={`/templates/${selectedPreview.id}`}
                  target="_blank"
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 rounded-xl text-xs font-bold shadow-xs transition-colors"
                  title="Open full page view in a new tab"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
                  <span>Full Page View</span>
                </Link>

                <Link
                  href={`/templates/${selectedPreview.id}/edit`}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-bluewave-50 hover:bg-bluewave-100 text-bluewave-700 border border-bluewave-300 rounded-xl text-xs font-bold shadow-xs transition-colors"
                  title="Open visual Elementor builder"
                >
                  <Edit3 className="w-3.5 h-3.5 text-bluewave-600" />
                  <span>Edit in Builder</span>
                </Link>

                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-stroke">
                  <button
                    onClick={() => setPreviewDevice('desktop')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      previewDevice === 'desktop' ? 'bg-white shadow text-navy' : 'text-slate-500 hover:text-navy'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span>Desktop</span>
                  </button>
                  <button
                    onClick={() => setPreviewDevice('mobile')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      previewDevice === 'mobile' ? 'bg-white shadow text-navy' : 'text-slate-500 hover:text-navy'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span>Mobile (375px)</span>
                  </button>
                </div>

                <button
                  onClick={() => setSelectedPreview(null)}
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-navy flex items-center justify-center font-bold text-sm"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Subject preview */}
            <div className="bg-slate-50 rounded-xl p-3 border border-stroke text-xs text-slate-600 flex items-center justify-between">
              <div>
                <strong className="text-navy">Default Subject:</strong>{' '}
                {selectedPreview.subject_default || `${selectedPreview.name}: Special Update`}
              </div>
              <span className="text-[11px] text-slate-400">Merge tags previewed as: Sarah</span>
            </div>

            {/* Preview Frame */}
            <div className="flex-1 bg-slate-200/70 p-4 rounded-xl border border-stroke flex items-center justify-center overflow-auto min-h-[460px]">
              <div
                className={`bg-white rounded-xl shadow-lg border border-slate-300 transition-all overflow-hidden h-[540px] ${
                  previewDevice === 'mobile' ? 'w-[375px]' : 'w-full'
                }`}
              >
                <iframe
                  title="Template Preview"
                  srcDoc={getPersonalizedPreviewHtml(selectedPreview.html_content || selectedPreview.html || '')}
                  className="w-full h-full border-0"
                />
              </div>
            </div>

            {/* Modal Bottom Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-stroke">
              <button
                type="button"
                onClick={() => handleCopyHtml(selectedPreview)}
                className="flex items-center gap-1.5 px-3 py-1.5 border border-stroke hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold"
              >
                {copiedId === selectedPreview.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Raw HTML</span>
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPreview(null)}
                  className="px-4 py-2 border border-stroke text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-bold"
                >
                  Close
                </button>
                <Link
                  href={`/templates/${selectedPreview.id}/edit`}
                  className="flex items-center gap-1.5 px-4 py-2 bg-bluewave-50 hover:bg-bluewave-100 text-bluewave-700 border border-bluewave-300 rounded-xl text-xs font-bold shadow-xs transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5 text-bluewave-600" />
                  <span>Customize in Visual Builder</span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleUseTemplate(selectedPreview)}
                  disabled={creatingId === selectedPreview.id}
                  className="flex items-center gap-1.5 px-5 py-2 bg-bluewave-600 hover:bg-bluewave-700 text-white rounded-xl text-xs font-bold shadow-md shadow-bluewave-600/20"
                >
                  <span>{creatingId === selectedPreview.id ? 'Creating Campaign...' : 'Use This Template'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
