'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Type,
  Heading as HeadingIcon,
  Image as ImageIcon,
  MousePointer,
  Minus,
  Maximize2,
  ZoomIn,
  ZoomOut,
  Sparkles,
  Share2,
  ShoppingBag,
  FileCode,
  ArrowUp,
  ArrowDown,
  Trash2,
  Save,
  Eye,
  Send,
  Undo2,
  Redo2,
  Smartphone,
  Tablet,
  Monitor,
  CheckCircle2,
  ArrowLeft,
  X,
  Palette,
  Sliders,
  Settings,
  Layers,
  Copy,
  Plus,
  Tag,
  Grid,
  Quote,
  LayoutTemplate,
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  Percent,
  Edit3,
  Camera,
  Upload,
  Link as LinkIcon,
  RefreshCw,
} from 'lucide-react';
import { EmailBlock, BlockType } from '@/packages/types';
import { BLUEWAVE_PROMO_BLOCKS } from '@/packages/email/template-library';

interface EmailBuilderProps {
  initialBlocks?: EmailBlock[];
  initialSubject?: string;
  campaignId?: string;
  templateId?: string;
  onSave?: (blocks: EmailBlock[], html: string) => Promise<void>;
  backUrl?: string;
  onClose?: () => void;
  saveButtonLabel?: string;
}

// Curated high-res marketing image presets for 1-click swapping
const IMAGE_PRESETS = [
  {
    title: 'Marketing Dashboard',
    url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1100&auto=format&fit=crop&q=80',
    category: 'Analytics',
  },
  {
    title: 'Growth Chart & Metrics',
    url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1100&auto=format&fit=crop&q=80',
    category: 'Performance',
  },
  {
    title: 'Modern Strategy Team',
    url: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1100&auto=format&fit=crop&q=80',
    category: 'Team Work',
  },
  {
    title: 'Tech Laptop & Workspace',
    url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=1100&auto=format&fit=crop&q=80',
    category: 'Productivity',
  },
  {
    title: 'Creative Collaboration',
    url: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1100&auto=format&fit=crop&q=80',
    category: 'Creative',
  },
  {
    title: 'Mobile App Showcase',
    url: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=1100&auto=format&fit=crop&q=80',
    category: 'Mobile UI',
  },
  {
    title: 'E-commerce & Storefront',
    url: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=1100&auto=format&fit=crop&q=80',
    category: 'Commerce',
  },
  {
    title: 'Digital Tech & AI',
    url: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=1100&auto=format&fit=crop&q=80',
    category: 'Abstract',
  },
];

// --------------------------------------------------------------------------
// INLINE EDITABLE TEXT COMPONENT (WordPress Elementor Style: Click & Type)
// --------------------------------------------------------------------------
interface InlineTextProps {
  value?: string;
  onChange: (val: string) => void;
  onSelect?: () => void;
  className?: string;
  style?: React.CSSProperties;
  placeholder?: string;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div';
  multiline?: boolean;
  disabled?: boolean;
}

function InlineText({
  value = '',
  onChange,
  onSelect,
  className = '',
  style,
  placeholder = 'Type here...',
  as: Tag = 'span',
  multiline = false,
  disabled = false,
}: InlineTextProps) {
  const ref = useRef<HTMLElement>(null);
  const isComposingRef = useRef(false);

  useEffect(() => {
    if (ref.current && !isComposingRef.current) {
      const current = ref.current.textContent || '';
      const target = value || '';
      if (current !== target) {
        ref.current.textContent = target;
      }
    }
  }, [value]);

  if (disabled) {
    return (
      <Tag style={style} className={className}>
        {value || placeholder}
      </Tag>
    );
  }

  const isEmpty = !value || value.trim() === '';

  return (
    <Tag
      ref={ref as any}
      contentEditable
      suppressContentEditableWarning
      spellCheck={false}
      onFocus={() => {
        isComposingRef.current = true;
        if (onSelect) onSelect();
      }}
      onInput={(e) => {
        const text = e.currentTarget.textContent || '';
        onChange(text);
      }}
      onKeyDown={(e) => {
        if (!multiline && e.key === 'Enter') {
          e.preventDefault();
          (e.target as HTMLElement).blur();
        }
      }}
      onBlur={(e) => {
        isComposingRef.current = false;
        const text = e.currentTarget.textContent || '';
        onChange(text);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (onSelect) onSelect();
      }}
      style={style}
      className={`outline-none transition-colors cursor-text rounded-sm px-0.5 inline-block min-w-[20px] ${
        isEmpty ? 'opacity-60 italic' : ''
      } ${className || ''}`}
    >
      {value || placeholder}
    </Tag>
  );
}

// --------------------------------------------------------------------------
// MAIN ELEMENTOR EMAIL BUILDER
// --------------------------------------------------------------------------
export function DragDropEmailBuilder({
  initialBlocks,
  initialSubject = 'Email Subject',
  campaignId,
  templateId,
  onSave,
  backUrl = '/campaigns',
  onClose,
  saveButtonLabel,
}: EmailBuilderProps) {
  const router = useRouter();

  const isPromoTemplate = templateId === 'tmpl-promo-bluewave-exclusive';

  // Ensure promo template always has all 11 rich starter blocks by default
  const [blocks, setBlocks] = useState<EmailBlock[]>(() => {
    if (isPromoTemplate && (!initialBlocks || initialBlocks.length < 8)) {
      return BLUEWAVE_PROMO_BLOCKS;
    }
    return initialBlocks && initialBlocks.length > 0 ? initialBlocks : BLUEWAVE_PROMO_BLOCKS;
  });

  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(
    (initialBlocks && initialBlocks[0]?.id) || BLUEWAVE_PROMO_BLOCKS[0]?.id || 'b-logo-header'
  );
  const [sidebarTab, setSidebarTab] = useState<'content' | 'style' | 'advanced'>('content');
  const [widgetSearch, setWidgetSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<'all' | 'basic' | 'marketing' | 'layout'>('all');
  const [deviceMode, setDeviceMode] = useState<'desktop' | 'tablet' | 'mobile' | 'full'>('full');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(100);
  const [previewMode, setPreviewMode] = useState(false);
  const [history, setHistory] = useState<EmailBlock[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState('');
  const [testModalOpen, setTestModalOpen] = useState(false);
  const [testEmail, setTestEmail] = useState('explorewithharizz@gmail.com');
  const [testStatus, setTestStatus] = useState<any>(null);
  const [subjectTitle, setSubjectTitle] = useState(initialSubject);

  // Dedicated Picture & Text Editor Modal State
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [editingImageBlockId, setEditingImageBlockId] = useState<string | null>(null);

  // Dedicated Fullscreen Template Preview Modal State
  const [fullPreviewModalOpen, setFullPreviewModalOpen] = useState(false);
  const [previewDeviceMode, setPreviewDeviceMode] = useState<'desktop' | 'mobile'>('desktop');
  const [copiedHtml, setCopiedHtml] = useState(false);

  // Canvas Scrolling & Viewport Reference
  const canvasScrollRef = useRef<HTMLDivElement>(null);
  const [canvasScrollTop, setCanvasScrollTop] = useState(0);
  const [justSaved, setJustSaved] = useState(false);

  const handleCanvasScroll = (e: React.UIEvent<HTMLElement>) => {
    setCanvasScrollTop(e.currentTarget.scrollTop);
  };

  // Restore latest local changes if user saved previously (protect against stale truncated cache)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const storageKey = templateId ? `bluewave_tpl_${templateId}` : campaignId ? `bluewave_camp_${campaignId}` : null;
      if (storageKey) {
        const cached = localStorage.getItem(storageKey);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed && Array.isArray(parsed.blocks)) {
            if (isPromoTemplate && parsed.blocks.length < 8) {
              // Stale 3-block cache: clear it and restore full 11 blocks!
              localStorage.removeItem(storageKey);
              setBlocks(BLUEWAVE_PROMO_BLOCKS);
            } else if (parsed.blocks.length >= 2) {
              const sanitized = parsed.blocks.map((b: any) => ({
                ...b,
                style: b.style && typeof b.style === 'object' ? b.style : {},
                content: b.content && typeof b.content === 'object' ? b.content : {},
              }));
              setBlocks(sanitized);
              if (parsed.subjectTitle) setSubjectTitle(parsed.subjectTitle);
            }
          }
        }
      }
    } catch (e) {
      console.warn('Could not read cached template from localStorage:', e);
    }
  }, [templateId, campaignId, isPromoTemplate]);

  const handleRestoreFullTemplate = () => {
    if (confirm('Restore the complete 11-section template layout?')) {
      setBlocks(BLUEWAVE_PROMO_BLOCKS);
      if (typeof window !== 'undefined' && templateId) {
        localStorage.removeItem(`bluewave_tpl_${templateId}`);
      }
      showToast('✓ Restored all 11 template sections!');
    }
  };

  useEffect(() => {
    fetch('/api/settings/email-provider')
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data?.sender_email && d.data.sender_email.includes('@')) {
          setTestEmail(d.data.sender_email);
        }
      })
      .catch(console.error);
  }, []);

  // History tracking
  const pushState = (newBlocks: EmailBlock[]) => {
    const updatedHistory = history.slice(0, historyIndex + 1);
    setHistory([...updatedHistory, newBlocks]);
    setHistoryIndex(updatedHistory.length);
    setBlocks(newBlocks);
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      setHistoryIndex(historyIndex - 1);
      setBlocks(history[historyIndex - 1]);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex(historyIndex + 1);
      setBlocks(history[historyIndex + 1]);
    }
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4000);
  };

  // Direct block update helpers
  const updateBlockContent = (blockId: string, contentUpdates: Partial<EmailBlock['content']>) => {
    const updated = blocks.map((b) => {
      if (b.id === blockId) {
        return {
          ...b,
          content: { ...(b.content || {}), ...(contentUpdates || {}) },
        };
      }
      return b;
    });
    setBlocks(updated);
  };

  const updateBlockStyle = (blockId: string, styleUpdates: Partial<EmailBlock['style']>) => {
    const updated = blocks.map((b) => {
      if (b.id === blockId) {
        return {
          ...b,
          style: { ...(b.style || {}), ...(styleUpdates || {}) },
        };
      }
      return b;
    });
    setBlocks(updated);
  };

  const updateSelectedBlock = (updates: Partial<EmailBlock>) => {
    if (!selectedBlockId) return;
    const updated = blocks.map((b) => {
      if (b.id === selectedBlockId) {
        return {
          ...b,
          content: { ...(b.content || {}), ...(updates.content || {}) },
          style: { ...(b.style || {}), ...(updates.style || {}) },
        };
      }
      return b;
    });
    setBlocks(updated);
  };

  // Insert element
  const insertBlock = (type: BlockType, targetIndex?: number) => {
    const newId = `b-${Date.now()}`;
    let newBlock: EmailBlock;

    switch (type) {
      case 'offer_box':
        newBlock = {
          id: newId,
          type: 'offer_box',
          content: {
            badgeText: 'EXCLUSIVE LIMITED OFFER',
            discountPercent: '30% OFF',
            discountNote: 'Your first subscription order',
            couponCode: 'BLUE30',
          },
          style: {
            backgroundColor: '#1557d5',
            textColor: '#ffffff',
            alignment: 'center',
            borderRadius: 14,
            paddingTop: 28,
            paddingBottom: 28,
          },
        };
        break;

      case 'hero_banner':
        newBlock = {
          id: newId,
          type: 'hero_banner',
          content: {
            badgeText: 'NEW ANNOUNCEMENT',
            text: 'Grow Faster. Reach Further.',
            subheading: 'Take your business to the next level with powerful marketing campaigns and smart automations.',
            buttonText: 'Get Started Now →',
            buttonUrl: 'https://bluewavw.vercel.app',
          },
          style: {
            backgroundColor: '#ffffff',
            textColor: '#102e71',
            alignment: 'center',
            borderRadius: 12,
            paddingTop: 24,
            paddingBottom: 28,
          },
        };
        break;

      case 'features_grid':
        newBlock = {
          id: newId,
          type: 'features_grid',
          content: {
            features: [
              { icon: '✉', title: 'Email Broadcasts', desc: 'Create and send high-converting emails.' },
              { icon: '★', title: 'Automations', desc: 'Save time with automated customer journeys.' },
              { icon: '▲', title: 'Real-Time Insights', desc: 'Monitor clicks and engagement live.' },
              { icon: '♥', title: 'Audience CRM', desc: 'Manage subscribers with smart segmentation.' },
            ],
          },
          style: {
            backgroundColor: '#f1f6ff',
            textColor: '#102e71',
            borderRadius: 10,
            paddingTop: 16,
            paddingBottom: 20,
          },
        };
        break;

      case 'heading':
        newBlock = {
          id: newId,
          type: 'heading',
          content: { text: 'Everything You Need to Grow', level: 'h2' },
          style: { textColor: '#102e71', fontSize: 26, fontWeight: 'bold', alignment: 'center', paddingTop: 20, paddingBottom: 8 },
        };
        break;

      case 'text':
        newBlock = {
          id: newId,
          type: 'text',
          content: { text: 'Add your announcement, updates, or storytelling paragraph here. Supports merge tags like {{first_name}}.' },
          style: { textColor: '#506584', fontSize: 15, alignment: 'left', paddingTop: 10, paddingBottom: 12 },
        };
        break;

      case 'button':
        newBlock = {
          id: newId,
          type: 'button',
          content: { buttonText: 'Claim Your Offer →', buttonUrl: 'https://bluewavw.vercel.app' },
          style: { backgroundColor: '#0b2f86', textColor: '#ffffff', alignment: 'center', borderRadius: 8, fontSize: 16, paddingTop: 16, paddingBottom: 24 },
        };
        break;

      case 'image':
        newBlock = {
          id: newId,
          type: 'image',
          content: {
            imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1100&auto=format&fit=crop&q=80',
            altText: 'Marketing Dashboard Preview',
            text: 'Click here to customize image text or caption',
            buttonUrl: 'https://bluewavw.vercel.app',
          },
          style: { alignment: 'center', borderRadius: 12, paddingTop: 10, paddingBottom: 24 },
        };
        break;

      case 'testimonial':
        newBlock = {
          id: newId,
          type: 'testimonial',
          content: {
            text: '"Bluewave transformed how we engage with our audience. Highly recommended!"',
            authorName: 'Sarah Jenkins',
            authorRole: 'Head of Growth, Apex Media',
          },
          style: { backgroundColor: '#f8faff', textColor: '#14284b', alignment: 'center', borderRadius: 12, paddingTop: 20, paddingBottom: 20 },
        };
        break;

      case 'divider':
        newBlock = {
          id: newId,
          type: 'divider',
          content: {},
          style: { borderColor: '#e5ebf4', paddingTop: 16, paddingBottom: 16 },
        };
        break;

      case 'spacer':
        newBlock = {
          id: newId,
          type: 'spacer',
          content: {},
          style: { height: 28 },
        };
        break;

      case 'logo':
        newBlock = {
          id: newId,
          type: 'logo',
          content: { text: 'bluewave', subtitle: 'SMART MARKETING. REAL GROWTH.' },
          style: { backgroundColor: '#0b2f86', textColor: '#ffffff', alignment: 'center', paddingTop: 28, paddingBottom: 28 },
        };
        break;

      case 'footer':
        newBlock = {
          id: newId,
          type: 'footer',
          content: { text: 'bluewave.\n100 Market Street, Suite 400, San Francisco, CA 94105\n© 2026 Bluewave. All rights reserved.' },
          style: { backgroundColor: '#0b2f86', textColor: '#dce8ff', alignment: 'center', paddingTop: 32, paddingBottom: 32 },
        };
        break;

      default:
        newBlock = {
          id: newId,
          type: 'text',
          content: { text: 'New content block' },
          style: { textColor: '#14284b', fontSize: 14, alignment: 'left', paddingTop: 8, paddingBottom: 8 },
        };
    }

    const updated = [...blocks];
    if (typeof targetIndex === 'number') {
      updated.splice(targetIndex + 1, 0, newBlock);
    } else {
      updated.push(newBlock);
    }

    pushState(updated);
    setSelectedBlockId(newId);
    setSidebarTab('content');
    showToast(`Added ${type.replace('_', ' ')} widget`);
  };

  const duplicateBlock = (id: string) => {
    const idx = blocks.findIndex((b) => b.id === id);
    if (idx === -1) return;
    const target = blocks[idx];
    const clone: EmailBlock = {
      ...JSON.parse(JSON.stringify(target)),
      id: `b-${Date.now()}`,
    };
    const updated = [...blocks];
    updated.splice(idx + 1, 0, clone);
    pushState(updated);
    setSelectedBlockId(clone.id);
    showToast('Widget duplicated');
  };

  const removeBlock = (id: string) => {
    const updated = blocks.filter((b) => b.id !== id);
    pushState(updated);
    if (selectedBlockId === id) setSelectedBlockId(updated[0]?.id || null);
    showToast('Widget removed');
  };

  const moveBlock = (index: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= blocks.length) return;
    const updated = [...blocks];
    const [moved] = updated.splice(index, 1);
    updated.splice(targetIdx, 0, moved);
    pushState(updated);
  };

  // Compile visual blocks into clean, responsive email-client HTML
  const generateEmailHtml = (): string => {
    const rows = blocks
      .map((b) => {
        const s = b?.style || {};
        const c = b?.content || {};
        const align = s.alignment || 'left';
        const color = s.textColor || '#102e71';
        const pTop = s.paddingTop ?? 16;
        const pBottom = s.paddingBottom ?? 16;
        const radius = s.borderRadius ?? 0;
        const bgColor = s.backgroundColor || 'transparent';

        switch (b.type) {
          case 'logo':
            return `
              <tr>
                <td align="${align}" style="background-color:${bgColor};padding:${pTop}px 24px ${pBottom}px;">
                  <span style="font-size:${s.fontSize || 30}px;font-weight:800;letter-spacing:-1px;color:${color};text-decoration:none;">
                    ${c.text || 'bluewave'}<span style="color:#79c4ff;">.</span>
                  </span>
                  ${
                    c.subtitle
                      ? `<p style="color:#d9e7ff;margin:8px 0 0;font-size:11px;letter-spacing:2px;font-weight:bold;">${c.subtitle}</p>`
                      : ''
                  }
                </td>
              </tr>`;

          case 'hero_banner':
            return `
              <tr>
                <td align="${align}" style="background-color:${bgColor};padding:${pTop}px 36px ${pBottom}px;border-radius:${radius}px;">
                  ${
                    c.badgeText
                      ? `<span style="display:inline-block;background-color:#e6efff;color:#1859d6;font-size:11px;font-weight:700;letter-spacing:1px;padding:9px 18px;border-radius:30px;margin-bottom:16px;">${c.badgeText}</span>`
                      : ''
                  }
                  <h1 style="font-size:${s.fontSize || 38}px;line-height:1.2;font-weight:800;color:${color};margin:0 0 14px;">
                    ${(typeof c.text === 'string' ? c.text : '').replace(/\n/g, '<br/>')}
                  </h1>
                  ${
                    c.subheading
                      ? `<p style="font-size:16px;line-height:1.6;color:#60718d;margin:0 auto 16px;max-width:470px;">${c.subheading}</p>`
                      : ''
                  }
                  ${
                    c.buttonText
                      ? `<div style="margin-top:16px;"><a href="${c.buttonUrl || '#'}" style="display:inline-block;background-color:#1859d6;color:#ffffff;text-decoration:none;padding:15px 32px;font-size:15px;font-weight:bold;border-radius:8px;">${c.buttonText}</a></div>`
                      : ''
                  }
                </td>
              </tr>`;

          case 'offer_box':
            return `
              <tr>
                <td style="padding:${pTop}px 32px ${pBottom}px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${bgColor || '#1557d5'};border-radius:${radius || 14}px;">
                    <tr>
                      <td align="center" style="padding:32px 20px;color:#ffffff;">
                        ${c.badgeText ? `<p style="font-size:12px;letter-spacing:2px;color:#dbeafe;font-weight:bold;margin:0 0 8px;">${c.badgeText}</p>` : ''}
                        <p style="font-size:${s.fontSize || 52}px;line-height:1.1;font-weight:800;color:#ffffff;margin:0 0 6px;">${c.discountPercent || '30% OFF'}</p>
                        ${c.discountNote ? `<p style="font-size:15px;color:#ffffff;margin:0 0 16px;">${c.discountNote}</p>` : ''}
                        ${c.couponCode ? `<div style="display:inline-block;background:rgba(255,255,255,0.18);border:1px dashed rgba(255,255,255,0.4);border-radius:8px;padding:8px 18px;font-size:13px;color:#d9e8ff;">Use code: <strong style="color:#ffffff;font-size:16px;letter-spacing:1px;">${c.couponCode}</strong></div>` : ''}
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>`;

          case 'features_grid':
            const items = Array.isArray(c.features) ? c.features : [
              { icon: '✉', title: 'Feature 1', desc: 'Description of feature 1' },
              { icon: '★', title: 'Feature 2', desc: 'Description of feature 2' },
            ];
            return `
              <tr>
                <td style="padding:${pTop}px 24px ${pBottom}px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                    <tr>
                      ${items
                        .map(
                          (item: any) => `
                        <td width="50%" valign="top" style="padding:6px;">
                          <div style="background-color:${bgColor || '#f1f6ff'};border-radius:${radius || 10}px;padding:22px 14px;text-align:center;">
                            <div style="font-size:24px;color:#2164df;margin-bottom:8px;">${item?.icon || '✦'}</div>
                            <h3 style="font-size:15px;font-weight:bold;color:${color || '#102e71'};margin:0 0 6px;">${item?.title || ''}</h3>
                            <p style="font-size:12px;line-height:1.5;color:#667995;margin:0;">${item?.desc || ''}</p>
                          </div>
                        </td>`
                        )
                        .join('')}
                    </tr>
                  </table>
                </td>
              </tr>`;

          case 'image':
            return `
              <tr>
                <td align="${align}" style="padding:${pTop}px 32px ${pBottom}px;">
                  ${
                    c.imageUrl
                      ? `${c.buttonUrl || c.linkUrl ? `<a href="${c.buttonUrl || c.linkUrl}" target="_blank" style="text-decoration:none;">` : ''}<img src="${c.imageUrl}" alt="${c.altText || ''}" width="536" style="display:block;width:100%;max-width:536px;height:auto;border-radius:${radius || 12}px;margin:0 auto;" />${c.buttonUrl || c.linkUrl ? `</a>` : ''}`
                      : ''
                  }
                  ${
                    c.text || c.caption
                      ? `<p style="font-size:13px;line-height:1.5;color:#6b7280;margin:10px 0 0;text-align:${align};">${c.text || c.caption}</p>`
                      : ''
                  }
                </td>
              </tr>`;

          case 'heading':
            return `
              <tr>
                <td align="${align}" style="padding:${pTop}px 32px ${pBottom}px;">
                  <h2 style="font-size:${s.fontSize || 24}px;font-weight:${s.fontWeight || 'bold'};color:${color};margin:0;">
                    ${(typeof c.text === 'string' ? c.text : '').replace(/\n/g, '<br/>')}
                  </h2>
                </td>
              </tr>`;

          case 'text':
            return `
              <tr>
                <td align="${align}" style="padding:${pTop}px 32px ${pBottom}px;">
                  <p style="font-size:${s.fontSize || 15}px;line-height:1.6;color:${color || '#506584'};margin:0;">
                    ${(typeof c.text === 'string' ? c.text : '').replace(/\n/g, '<br/>')}
                  </p>
                </td>
              </tr>`;

          case 'button':
            return `
              <tr>
                <td align="${align}" style="padding:${pTop}px 32px ${pBottom}px;">
                  <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin:${align === 'center' ? '0 auto' : align === 'right' ? '0 0 0 auto' : '0'};">
                    <tr>
                      <td align="center" style="border-radius:${radius || 8}px;background-color:${bgColor || '#0b2f86'};">
                        <a href="${c.buttonUrl || '#'}" style="font-size:${s.fontSize || 16}px;font-weight:bold;color:${color || '#ffffff'};text-decoration:none;padding:15px 36px;display:inline-block;border-radius:${radius || 8}px;">
                          ${c.buttonText || 'Click Here'}
                        </a>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>`;

          case 'testimonial':
            return `
              <tr>
                <td style="padding:${pTop}px 32px ${pBottom}px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:${bgColor || '#f8faff'};border-left:4px solid #1859d6;border-radius:${radius || 8}px;">
                    <tr>
                      <td style="padding:20px 24px;">
                        <p style="font-size:14px;font-style:italic;color:${color || '#14284b'};margin:0 0 8px;line-height:1.5;">${(typeof c.text === 'string' ? c.text : '').replace(/\n/g, '<br/>')}</p>
                        <p style="font-size:12px;font-weight:bold;color:#1859d6;margin:0;">— ${c.authorName || 'Satisfied Client'}${c.authorRole ? ` <span style="color:#64748b;font-weight:normal;">(${c.authorRole})</span>` : ''}</p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>`;

          case 'divider':
            return `
              <tr>
                <td style="padding:${pTop}px 32px ${pBottom}px;">
                  <hr style="border:0;border-top:1px solid ${s.borderColor || '#e5ebf4'};margin:0;" />
                </td>
              </tr>`;

          case 'spacer':
            return `
              <tr>
                <td style="height:${s.height || 24}px;line-height:${s.height || 24}px;">&nbsp;</td>
              </tr>`;

          case 'footer':
            return `
              <tr>
                <td align="${align}" style="background-color:${bgColor || '#0b2f86'};padding:${pTop}px 32px ${pBottom}px;color:${color || '#dce8ff'};">
                  <p style="font-size:20px;font-weight:bold;margin:0 0 10px;">bluewave.</p>
                  <p style="font-size:12px;line-height:1.6;margin:0 0 16px;">${(typeof c.text === 'string' ? c.text : '').replace(/\n/g, '<br/>')}</p>
                  <p style="font-size:12px;margin:0;">
                    <a href="{{unsubscribe_url}}" style="color:#ffffff;text-decoration:underline;">Unsubscribe</a> &nbsp;|&nbsp; <a href="{{preferences_url}}" style="color:#ffffff;text-decoration:underline;">Manage Preferences</a>
                  </p>
                </td>
              </tr>`;

          default:
            return '';
        }
      })
      .join('\n');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${subjectTitle}</title>
  <style>
    body { margin:0; padding:0; background-color:#edf3fc; font-family:Arial,Helvetica,sans-serif; }
    table { border-collapse:collapse; }
    @media only screen and (max-width: 600px) {
      .container { width:100% !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#edf3fc;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#edf3fc;">
    <tr>
      <td align="center" style="padding:30px 12px;">
        <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:600px;max-width:600px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,0.06);">
          ${rows}
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  };

  const handleSave = async () => {
    setSaving(true);
    const htmlToSave = generateEmailHtml();
    try {
      if (onSave) {
        await onSave(blocks, htmlToSave);
      } else if (templateId) {
        const res = await fetch(`/api/templates/${templateId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: subjectTitle,
            html_content: htmlToSave,
            structure_json: { blocks },
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Server failed to save template updates');
        }
      } else if (campaignId) {
        const res = await fetch(`/api/campaigns/${campaignId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: subjectTitle,
            subject: subjectTitle,
            html_body: htmlToSave,
            structure_json: { blocks },
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || 'Server failed to save campaign updates');
        }
      }

      // Save to localStorage immediately so changes are 100% permanent across all sessions
      if (typeof window !== 'undefined') {
        const storageKey = templateId ? `bluewave_tpl_${templateId}` : campaignId ? `bluewave_camp_${campaignId}` : null;
        if (storageKey) {
          localStorage.setItem(
            storageKey,
            JSON.stringify({
              blocks,
              subjectTitle,
              html: htmlToSave,
              updatedAt: Date.now(),
            })
          );
        }
      }

      setJustSaved(true);
      setTimeout(() => setJustSaved(false), 4000);
      showToast('✓ Template updated and published successfully!');
    } catch (err: any) {
      alert(`Update Error: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSendTest = async (isLive = true) => {
    const cleanEmail = (testEmail || '').trim();
    if (!cleanEmail) {
      alert('Please enter a recipient email address for the email send.');
      return;
    }
    setTestStatus('sending');
    try {
      const htmlToSend = generateEmailHtml();
      let activeCampaignId = campaignId;

      if (!activeCampaignId) {
        const createRes = await fetch('/api/campaigns', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: `Preview - ${subjectTitle}`,
            subject: subjectTitle,
            from_name: 'Bluewave Team',
            from_email: testEmail && testEmail.includes('@') ? testEmail : 'explorewithharizz@gmail.com',
            html_body: htmlToSend,
            structure_json: { blocks },
          }),
        });
        const createData = await createRes.json();
        if (createData.success && createData.campaign?.id) {
          activeCampaignId = createData.campaign.id;
        } else {
          setTestStatus({ success: false, error: createData.error || 'Could not prepare test email' });
          return;
        }
      }

      const res = await fetch(`/api/campaigns/${activeCampaignId}/test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetEmail: cleanEmail, live: isLive }),
      });
      const data = await res.json();
      setTestStatus(data);
    } catch (e: any) {
      setTestStatus({ success: false, error: e.message });
    }
  };

  const rawSelectedBlock = blocks.find((b) => b.id === selectedBlockId);
  const selectedBlock = rawSelectedBlock
    ? {
        ...rawSelectedBlock,
        style: rawSelectedBlock.style && typeof rawSelectedBlock.style === 'object' ? rawSelectedBlock.style : {},
        content: rawSelectedBlock.content && typeof rawSelectedBlock.content === 'object' ? rawSelectedBlock.content : {},
      }
    : null;

  // Active block currently being edited in Image modal
  const rawActiveImageBlock = blocks.find((b) => b.id === (editingImageBlockId || selectedBlockId)) || rawSelectedBlock;
  const activeImageBlock = rawActiveImageBlock
    ? {
        ...rawActiveImageBlock,
        style: rawActiveImageBlock.style && typeof rawActiveImageBlock.style === 'object' ? rawActiveImageBlock.style : {},
        content: rawActiveImageBlock.content && typeof rawActiveImageBlock.content === 'object' ? rawActiveImageBlock.content : {},
      }
    : null;

  // Filter widgets in sidebar
  const widgetList = [
    { type: 'offer_box', label: 'Offer Box', category: 'marketing', icon: Percent, desc: '30% OFF banner with promo code' },
    { type: 'hero_banner', label: 'Hero Section', category: 'marketing', icon: LayoutTemplate, desc: 'Headline, badge, copy & CTA button' },
    { type: 'features_grid', label: 'Features Grid', category: 'marketing', icon: Grid, desc: '4-card interactive capability cards' },
    { type: 'heading', label: 'Heading', category: 'basic', icon: HeadingIcon, desc: 'H1, H2, or H3 section titles' },
    { type: 'text', label: 'Text Editor', category: 'basic', icon: Type, desc: 'Paragraphs & rich editorial copy' },
    { type: 'button', label: 'Button', category: 'basic', icon: MousePointer, desc: 'Clickable call-to-action button' },
    { type: 'image', label: 'Image', category: 'basic', icon: ImageIcon, desc: 'Hero banners & promotional graphics' },
    { type: 'testimonial', label: 'Testimonial', category: 'marketing', icon: Quote, desc: 'Social proof quote & author bio' },
    { type: 'logo', label: 'Brand Header', category: 'layout', icon: Sparkles, desc: 'Brand logo with taglines' },
    { type: 'divider', label: 'Divider', category: 'basic', icon: Minus, desc: 'Horizontal separation border' },
    { type: 'spacer', label: 'Spacer', category: 'layout', icon: Maximize2, desc: 'Whitespace padding block' },
    { type: 'footer', label: 'CAN-SPAM Footer', category: 'layout', icon: FileCode, desc: 'Company address & unsubscribe' },
  ].filter((w) => {
    const matchCat = activeCategory === 'all' || w.category === activeCategory;
    const matchSearch =
      w.label.toLowerCase().includes(widgetSearch.toLowerCase()) || w.desc.toLowerCase().includes(widgetSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <div className="flex flex-col w-full h-full bg-[#edf3fc] overflow-hidden font-sans">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-5 py-3 rounded-xl shadow-2xl text-xs font-bold z-50 animate-bounce flex items-center gap-2 border border-slate-700">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* 1. TOP ELEMENTOR-STYLE TOOLBAR */}
      <header className="h-14 bg-white border-b border-slate-200 px-3 sm:px-4 flex items-center justify-between shrink-0 z-20 shadow-xs select-none gap-2 overflow-x-auto no-scrollbar">
        {/* Left: Elementor Brand + Title */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
              title="Close Visual Builder & Return"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <Link
              href={backUrl}
              className="w-8 h-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors flex items-center justify-center shrink-0"
              title="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
          )}
          <div className="h-5 w-px bg-slate-200 shrink-0"></div>

          {/* Elementor "E" Badge */}
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-pink-500 via-rose-500 to-amber-500 text-white font-black text-xs flex items-center justify-center shadow-xs shrink-0">
            E
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <input
              type="text"
              value={subjectTitle}
              onChange={(e) => setSubjectTitle(e.target.value)}
              className="font-extrabold text-xs sm:text-sm text-slate-900 bg-transparent hover:bg-slate-50 px-2 py-1 rounded-lg border border-transparent hover:border-slate-300 focus:border-blue-500 focus:bg-white transition-all max-w-[130px] sm:max-w-[180px] md:max-w-[220px] truncate"
            />
            <span className="hidden xl:inline-flex text-[9px] uppercase font-extrabold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">
              Visual Builder
            </span>
          </div>
        </div>

        {/* Center: Responsive Viewport Toggle + Zoom Controls + History */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Responsive Modes */}
          <div className="flex items-center gap-0.5 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setDeviceMode('desktop')}
              className={`h-7 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                deviceMode === 'desktop' || deviceMode === 'full'
                  ? 'bg-white text-blue-600 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Desktop View"
            >
              <Monitor className="w-3.5 h-3.5 shrink-0" />
              <span>Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setDeviceMode('tablet')}
              className={`h-7 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                deviceMode === 'tablet' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Tablet View"
            >
              <Tablet className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Tablet</span>
            </button>
            <button
              type="button"
              onClick={() => setDeviceMode('mobile')}
              className={`h-7 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                deviceMode === 'mobile' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Mobile View"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">Mobile</span>
            </button>
          </div>

          {/* ZOOM CONTROLS (Compact single-pill) */}
          <div className="flex items-center gap-0.5 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.max(40, z - 10))}
              disabled={zoomLevel <= 40}
              className="w-7 h-7 rounded-lg hover:bg-white text-slate-600 hover:text-blue-600 disabled:opacity-30 flex items-center justify-center transition-all cursor-pointer shrink-0"
              title="Zoom Out (-10%)"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setZoomLevel(zoomLevel === 100 ? 60 : 100)}
              className="px-2 h-7 rounded-lg text-xs font-bold font-mono text-slate-700 hover:bg-white flex items-center justify-center whitespace-nowrap transition-all cursor-pointer shrink-0"
              title="Click to toggle 100% / Fit 60%"
            >
              {zoomLevel}%
            </button>

            <button
              type="button"
              onClick={() => setZoomLevel((z) => Math.min(150, z + 10))}
              disabled={zoomLevel >= 150}
              className="w-7 h-7 rounded-lg hover:bg-white text-slate-600 hover:text-blue-600 disabled:opacity-30 flex items-center justify-center transition-all cursor-pointer shrink-0"
              title="Zoom In (+10%)"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Undo / Redo */}
          <div className="hidden lg:flex items-center gap-0.5 text-slate-500 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              className="w-7 h-7 rounded-lg hover:bg-slate-100 disabled:opacity-30 flex items-center justify-center cursor-pointer"
              title="Undo"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              className="w-7 h-7 rounded-lg hover:bg-slate-100 disabled:opacity-30 flex items-center justify-center cursor-pointer"
              title="Redo"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Actions (Clean unified buttons) */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Full Page View Link */}
          {templateId && (
            <Link
              href={`/templates/${templateId}`}
              target="_blank"
              className="h-8 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 shadow-2xs transition-colors shrink-0"
              title="Open full page view in a new tab"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span>Full Page ↗</span>
            </Link>
          )}

          {/* Preview Modal Button */}
          <button
            type="button"
            onClick={() => setFullPreviewModalOpen(true)}
            className="h-8 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0"
            title="Preview Template"
          >
            <Eye className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Preview</span>
          </button>

          {/* Send Test Button */}
          <button
            type="button"
            onClick={() => setTestModalOpen(true)}
            className="h-8 px-3 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold whitespace-nowrap flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer shrink-0"
            title="Send Test Email"
          >
            <Send className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>Send Test</span>
          </button>

          {/* Save / Update Button */}
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className={`h-8 px-4 rounded-lg text-xs font-bold whitespace-nowrap shadow-xs flex items-center gap-1.5 transition-all active:scale-95 shrink-0 cursor-pointer ${
              justSaved
                ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            {justSaved ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-white animate-pulse shrink-0" />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5 shrink-0" />
                <span>{saving ? 'Saving...' : saveButtonLabel || (campaignId ? 'Save & Apply to Campaign' : 'Save & Publish')}</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* 2. MAIN VISUAL WORKSPACE: LEFT ELEMENTOR SIDEBAR + CENTER CANVAS */}
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        {/* LEFT ELEMENTOR SIDEBAR (360px or Collapsed for Full View) */}
        {!previewMode && (
          <aside
            className={`bg-white border-r border-slate-200 flex flex-col shrink-0 z-20 shadow-xs transition-all duration-300 relative ${
              sidebarCollapsed ? 'w-0 overflow-hidden border-r-0' : 'w-[360px] overflow-hidden'
            }`}
          >
            {/* Sidebar Navigation: Elements View vs Selected Widget Inspector */}
            {selectedBlock ? (
              // MODE B: WIDGET INSPECTOR
              <div className="flex flex-col h-full">
                {/* Header with back button */}
                <div className="p-3.5 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                  <button
                    onClick={() => setSelectedBlockId(null)}
                    className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:underline"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Elements</span>
                  </button>
                  <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
                    Edit {selectedBlock.type.replace('_', ' ')}
                  </span>
                  <button
                    onClick={() => removeBlock(selectedBlock.id)}
                    className="text-slate-400 hover:text-rose-600 p-1"
                    title="Delete Widget"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 3 Elementor Tabs: Content | Style | Advanced */}
                <div className="flex border-b border-slate-200 bg-white">
                  <button
                    onClick={() => setSidebarTab('content')}
                    className={`flex-1 py-2.5 text-xs font-bold text-center border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
                      sidebarTab === 'content'
                        ? 'border-blue-600 text-blue-600 bg-blue-50/30'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <FileCode className="w-3.5 h-3.5" />
                    <span>Content</span>
                  </button>
                  <button
                    onClick={() => setSidebarTab('style')}
                    className={`flex-1 py-2.5 text-xs font-bold text-center border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
                      sidebarTab === 'style'
                        ? 'border-blue-600 text-blue-600 bg-blue-50/30'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Style</span>
                  </button>
                  <button
                    onClick={() => setSidebarTab('advanced')}
                    className={`flex-1 py-2.5 text-xs font-bold text-center border-b-2 transition-colors flex items-center justify-center gap-1.5 ${
                      sidebarTab === 'advanced'
                        ? 'border-blue-600 text-blue-600 bg-blue-50/30'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Advanced</span>
                  </button>
                </div>

                {/* TAB BODIES */}
                <div className="flex-1 overflow-y-auto p-4 text-xs">
                  {/* TAB 1: CONTENT */}
                  {sidebarTab === 'content' && (
                    <div className="space-y-4">
                      {/* 1. Logo Block Controls */}
                      {selectedBlock.type === 'logo' && (
                        <div className="space-y-3">
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Brand Wordmark</label>
                            <input
                              type="text"
                              value={selectedBlock.content.text || ''}
                              onChange={(e) => updateSelectedBlock({ content: { text: e.target.value } })}
                              placeholder="bluewave"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Subtitle / Tagline</label>
                            <input
                              type="text"
                              value={selectedBlock.content.subtitle || ''}
                              onChange={(e) => updateSelectedBlock({ content: { subtitle: e.target.value } })}
                              placeholder="SMART MARKETING. REAL GROWTH."
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {/* 2. Hero Banner Controls */}
                      {selectedBlock.type === 'hero_banner' && (
                        <div className="space-y-3">
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Badge Callout</label>
                            <input
                              type="text"
                              value={selectedBlock.content.badgeText || ''}
                              onChange={(e) => updateSelectedBlock({ content: { badgeText: e.target.value } })}
                              placeholder="EXCLUSIVE LIMITED-TIME OFFER"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Main Headline</label>
                            <textarea
                              rows={2}
                              value={selectedBlock.content.text || ''}
                              onChange={(e) => updateSelectedBlock({ content: { text: e.target.value } })}
                              placeholder="Grow Faster. Reach Further."
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Subheading Copy</label>
                            <textarea
                              rows={3}
                              value={selectedBlock.content.subheading || ''}
                              onChange={(e) => updateSelectedBlock({ content: { subheading: e.target.value } })}
                              placeholder="Take your business to the next level..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Button Text</label>
                            <input
                              type="text"
                              value={selectedBlock.content.buttonText || ''}
                              onChange={(e) => updateSelectedBlock({ content: { buttonText: e.target.value } })}
                              placeholder="Claim Your Offer →"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Button URL</label>
                            <input
                              type="url"
                              value={selectedBlock.content.buttonUrl || ''}
                              onChange={(e) => updateSelectedBlock({ content: { buttonUrl: e.target.value } })}
                              placeholder="https://bluewavw.vercel.app"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {/* 3. Offer Box Controls */}
                      {selectedBlock.type === 'offer_box' && (
                        <div className="space-y-3">
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Top Badge Tag</label>
                            <input
                              type="text"
                              value={selectedBlock.content.badgeText || ''}
                              onChange={(e) => updateSelectedBlock({ content: { badgeText: e.target.value } })}
                              placeholder="EXCLUSIVE LIMITED OFFER"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Big Discount Headline</label>
                            <input
                              type="text"
                              value={selectedBlock.content.discountPercent || ''}
                              onChange={(e) => updateSelectedBlock({ content: { discountPercent: e.target.value } })}
                              placeholder="30% OFF"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Discount Note</label>
                            <input
                              type="text"
                              value={selectedBlock.content.discountNote || ''}
                              onChange={(e) => updateSelectedBlock({ content: { discountNote: e.target.value } })}
                              placeholder="Your first subscription"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Coupon Promo Code</label>
                            <input
                              type="text"
                              value={selectedBlock.content.couponCode || ''}
                              onChange={(e) => updateSelectedBlock({ content: { couponCode: e.target.value } })}
                              placeholder="BLUE30"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-mono font-bold tracking-wider"
                            />
                          </div>
                        </div>
                      )}

                      {/* 4. Features Grid Controls */}
                      {selectedBlock.type === 'features_grid' && (
                        <div className="space-y-4">
                          <span className="font-extrabold text-slate-700 block text-xs">Capability Cards</span>
                          {(selectedBlock.content.features || []).map((feat, idx) => (
                            <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                              <div className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={feat.icon || ''}
                                  onChange={(e) => {
                                    const updatedFeats = [...(selectedBlock.content.features || [])];
                                    updatedFeats[idx] = { ...updatedFeats[idx], icon: e.target.value };
                                    updateSelectedBlock({ content: { features: updatedFeats } });
                                  }}
                                  className="w-10 bg-white border border-slate-200 rounded-lg p-1 text-center font-bold text-sm"
                                />
                                <input
                                  type="text"
                                  value={feat.title || ''}
                                  onChange={(e) => {
                                    const updatedFeats = [...(selectedBlock.content.features || [])];
                                    updatedFeats[idx] = { ...updatedFeats[idx], title: e.target.value };
                                    updateSelectedBlock({ content: { features: updatedFeats } });
                                  }}
                                  placeholder="Title"
                                  className="flex-1 bg-white border border-slate-200 rounded-lg p-1.5 font-bold text-xs"
                                />
                              </div>
                              <input
                                type="text"
                                value={feat.desc || ''}
                                onChange={(e) => {
                                  const updatedFeats = [...(selectedBlock.content.features || [])];
                                  updatedFeats[idx] = { ...updatedFeats[idx], desc: e.target.value };
                                  updateSelectedBlock({ content: { features: updatedFeats } });
                                }}
                                placeholder="Description..."
                                className="w-full bg-white border border-slate-200 rounded-lg p-1.5 text-xs"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      {/* 5. Button Controls */}
                      {selectedBlock.type === 'button' && (
                        <div className="space-y-3">
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Button Text</label>
                            <input
                              type="text"
                              value={selectedBlock.content.buttonText || ''}
                              onChange={(e) => updateSelectedBlock({ content: { buttonText: e.target.value } })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Destination URL</label>
                            <input
                              type="url"
                              value={selectedBlock.content.buttonUrl || ''}
                              onChange={(e) => updateSelectedBlock({ content: { buttonUrl: e.target.value } })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {/* 6. Image & Picture Controls (Enhanced with Presets & Modal Trigger) */}
                      {selectedBlock.type === 'image' && (
                        <div className="space-y-3">
                          {/* Quick open photo modal button */}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingImageBlockId(selectedBlock.id);
                              setImageModalOpen(true);
                            }}
                            className="w-full py-2.5 px-3 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-xs"
                          >
                            <Camera className="w-4 h-4 text-blue-600" />
                            <span>Open Picture & Text Studio</span>
                          </button>

                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Image URL</label>
                            <input
                              type="url"
                              value={selectedBlock.content.imageUrl || ''}
                              onChange={(e) => updateSelectedBlock({ content: { imageUrl: e.target.value } })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>

                          {/* Quick 1-Click Presets in Sidebar */}
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1.5">Quick Marketing Presets</label>
                            <div className="grid grid-cols-4 gap-1.5">
                              {IMAGE_PRESETS.map((preset, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    updateSelectedBlock({ content: { imageUrl: preset.url } });
                                    showToast(`Picture changed to ${preset.title}!`);
                                  }}
                                  className="aspect-square rounded-lg overflow-hidden border border-slate-200 hover:border-blue-500 relative group transition-transform hover:scale-105"
                                  title={preset.title}
                                >
                                  <img src={preset.url} alt={preset.title} className="w-full h-full object-cover" />
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Picture Caption / Text</label>
                            <textarea
                              rows={2}
                              value={selectedBlock.content.text || ''}
                              onChange={(e) => updateSelectedBlock({ content: { text: e.target.value } })}
                              placeholder="Enter caption or subtitle under the picture..."
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs leading-relaxed"
                            />
                          </div>

                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Click Link URL</label>
                            <input
                              type="url"
                              value={selectedBlock.content.buttonUrl || selectedBlock.content.linkUrl || ''}
                              onChange={(e) =>
                                updateSelectedBlock({
                                  content: { buttonUrl: e.target.value, linkUrl: e.target.value },
                                })
                              }
                              placeholder="https://bluewavw.vercel.app"
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>

                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Alt Text</label>
                            <input
                              type="text"
                              value={selectedBlock.content.altText || ''}
                              onChange={(e) => updateSelectedBlock({ content: { altText: e.target.value } })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {/* 7. Heading Controls */}
                      {selectedBlock.type === 'heading' && (
                        <div className="space-y-3">
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Heading Text</label>
                            <textarea
                              rows={2}
                              value={selectedBlock.content.text || ''}
                              onChange={(e) => updateSelectedBlock({ content: { text: e.target.value } })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {/* 8. Text Controls */}
                      {selectedBlock.type === 'text' && (
                        <div className="space-y-3">
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Paragraph Text</label>
                            <textarea
                              rows={5}
                              value={selectedBlock.content.text || ''}
                              onChange={(e) => updateSelectedBlock({ content: { text: e.target.value } })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs leading-relaxed"
                            />
                          </div>
                        </div>
                      )}

                      {/* 9. Testimonial Controls */}
                      {selectedBlock.type === 'testimonial' && (
                        <div className="space-y-3">
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Quote</label>
                            <textarea
                              rows={3}
                              value={selectedBlock.content.text || ''}
                              onChange={(e) => updateSelectedBlock({ content: { text: e.target.value } })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Author Name</label>
                            <input
                              type="text"
                              value={selectedBlock.content.authorName || ''}
                              onChange={(e) => updateSelectedBlock({ content: { authorName: e.target.value } })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Author Role</label>
                            <input
                              type="text"
                              value={selectedBlock.content.authorRole || ''}
                              onChange={(e) => updateSelectedBlock({ content: { authorRole: e.target.value } })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                        </div>
                      )}

                      {/* 10. Footer Controls */}
                      {selectedBlock.type === 'footer' && (
                        <div className="space-y-3">
                          <div>
                            <label className="font-extrabold text-slate-700 block mb-1">Company Details & Address</label>
                            <textarea
                              rows={4}
                              value={selectedBlock.content.text || ''}
                              onChange={(e) => updateSelectedBlock({ content: { text: e.target.value } })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: STYLE (ELEMENTOR DESIGN SYSTEM) */}
                  {sidebarTab === 'style' && (
                    <div className="space-y-4">
                      {/* Alignment */}
                      <div>
                        <label className="font-extrabold text-slate-700 block mb-1.5">Alignment</label>
                        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
                          {(['left', 'center', 'right'] as const).map((align) => (
                            <button
                              key={align}
                              onClick={() => updateSelectedBlock({ style: { alignment: align } })}
                              className={`py-1.5 text-xs font-bold capitalize rounded-lg transition-all ${
                                (selectedBlock.style.alignment || 'left') === align
                                  ? 'bg-white text-blue-600 shadow-xs'
                                  : 'text-slate-500 hover:text-slate-800'
                              }`}
                            >
                              {align}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Background Color */}
                      <div>
                        <label className="font-extrabold text-slate-700 block mb-1.5">Background Color</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={selectedBlock.style.backgroundColor || '#ffffff'}
                            onChange={(e) => updateSelectedBlock({ style: { backgroundColor: e.target.value } })}
                            className="w-8 h-8 rounded-lg cursor-pointer border border-slate-200"
                          />
                          <input
                            type="text"
                            value={selectedBlock.style.backgroundColor || ''}
                            onChange={(e) => updateSelectedBlock({ style: { backgroundColor: e.target.value } })}
                            placeholder="e.g. #1557d5"
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-mono text-xs"
                          />
                        </div>
                        {/* Swatches */}
                        <div className="flex items-center gap-1.5 mt-2">
                          {['#0b2f86', '#1557d5', '#2466e8', '#f1f6ff', '#ffffff', '#071c44'].map((c) => (
                            <button
                              key={c}
                              onClick={() => updateSelectedBlock({ style: { backgroundColor: c } })}
                              style={{ backgroundColor: c }}
                              className="w-5 h-5 rounded-md border border-slate-300 shadow-2xs hover:scale-110 transition-transform"
                            />
                          ))}
                        </div>
                      </div>

                      {/* Text Color */}
                      <div>
                        <label className="font-extrabold text-slate-700 block mb-1.5">Text Color</label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={selectedBlock.style.textColor || '#102e71'}
                            onChange={(e) => updateSelectedBlock({ style: { textColor: e.target.value } })}
                            className="w-8 h-8 rounded-lg cursor-pointer border border-slate-200"
                          />
                          <input
                            type="text"
                            value={selectedBlock.style.textColor || ''}
                            onChange={(e) => updateSelectedBlock({ style: { textColor: e.target.value } })}
                            placeholder="#102e71"
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 font-mono text-xs"
                          />
                        </div>
                      </div>

                      {/* Font Size */}
                      <div>
                        <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                          <span>Typography Size</span>
                          <span className="text-blue-600 font-mono">{selectedBlock.style.fontSize || 16}px</span>
                        </div>
                        <input
                          type="range"
                          min={11}
                          max={64}
                          value={selectedBlock.style.fontSize || 16}
                          onChange={(e) => updateSelectedBlock({ style: { fontSize: Number(e.target.value) } })}
                          className="w-full accent-blue-600"
                        />
                      </div>

                      {/* Padding Top & Bottom */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="font-extrabold text-slate-700 block mb-1">
                            Padding Top ({selectedBlock.style.paddingTop ?? 16}px)
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={64}
                            value={selectedBlock.style.paddingTop ?? 16}
                            onChange={(e) => updateSelectedBlock({ style: { paddingTop: Number(e.target.value) } })}
                            className="w-full accent-blue-600"
                          />
                        </div>
                        <div>
                          <label className="font-extrabold text-slate-700 block mb-1">
                            Padding Bottom ({selectedBlock.style.paddingBottom ?? 16}px)
                          </label>
                          <input
                            type="range"
                            min={0}
                            max={64}
                            value={selectedBlock.style.paddingBottom ?? 16}
                            onChange={(e) => updateSelectedBlock({ style: { paddingBottom: Number(e.target.value) } })}
                            className="w-full accent-blue-600"
                          />
                        </div>
                      </div>

                      {/* Border Radius */}
                      <div>
                        <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                          <span>Corner Radius</span>
                          <span className="text-blue-600 font-mono">{selectedBlock.style.borderRadius ?? 8}px</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={36}
                          value={selectedBlock.style.borderRadius ?? 8}
                          onChange={(e) => updateSelectedBlock({ style: { borderRadius: Number(e.target.value) } })}
                          className="w-full accent-blue-600"
                        />
                      </div>
                    </div>
                  )}

                  {/* TAB 3: ADVANCED */}
                  {sidebarTab === 'advanced' && (
                    <div className="space-y-4">
                      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                        <span className="font-extrabold text-slate-700 block text-xs">Widget Positioning & Actions</span>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => duplicateBlock(selectedBlock.id)}
                            className="p-2.5 bg-white border border-slate-200 hover:border-blue-400 rounded-xl font-bold text-slate-700 flex items-center justify-center gap-1.5 transition-all"
                          >
                            <Copy className="w-3.5 h-3.5 text-blue-600" />
                            <span>Duplicate</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBlock(selectedBlock.id)}
                            className="p-2.5 bg-rose-50 border border-rose-200 hover:bg-rose-100 rounded-xl font-bold text-rose-700 flex items-center justify-center gap-1.5 transition-all"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>

                      <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-200/60 text-[11px] text-blue-900 leading-relaxed">
                        <strong>Live Visual Editing:</strong> Click directly on any picture or text inside the email canvas to edit in real time!
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              // MODE A: ELEMENTS WIDGET TRAY
              <div className="flex flex-col h-full">
                {/* Search Bar */}
                <div className="p-3.5 border-b border-slate-200 bg-slate-50">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={widgetSearch}
                      onChange={(e) => setWidgetSearch(e.target.value)}
                      placeholder="Search Elementor widgets..."
                      className="w-full bg-white border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-800 focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                </div>

                {/* Categories */}
                <div className="flex border-b border-slate-200 px-3 py-2 gap-1 overflow-x-auto text-xs bg-white">
                  {(['all', 'basic', 'marketing', 'layout'] as const).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setActiveCategory(cat)}
                      className={`px-3 py-1 rounded-lg font-bold capitalize transition-all ${
                        activeCategory === cat ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Widgets Grid */}
                <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
                  <div className="grid grid-cols-2 gap-2.5">
                    {widgetList.map((item) => {
                      const Icon = item.icon;
                      return (
                        <button
                          key={item.type}
                          onClick={() => insertBlock(item.type as BlockType)}
                          className="flex flex-col items-center justify-center p-3.5 rounded-2xl border border-slate-200 hover:border-blue-500 hover:bg-blue-50/40 text-slate-800 font-bold transition-all group shadow-2xs hover:shadow-xs"
                        >
                          <div className="w-9 h-9 rounded-xl bg-slate-100 group-hover:bg-blue-600 group-hover:text-white text-slate-600 flex items-center justify-center mb-2 transition-colors">
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-xs text-slate-900 group-hover:text-blue-600">{item.label}</span>
                          <span className="text-[10px] text-slate-400 text-center line-clamp-1 mt-0.5 font-normal">
                            {item.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </aside>
        )}

        {/* ELEMENTOR-STYLE COLLAPSIBLE SIDEBAR TOGGLE BUTTON (◀ / ▶) */}
        {!previewMode && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className={`absolute top-1/2 -translate-y-1/2 z-30 w-7 h-16 bg-white hover:bg-blue-50 border border-slate-300 rounded-r-2xl shadow-xl flex items-center justify-center text-slate-600 hover:text-blue-600 transition-all cursor-pointer ${
              sidebarCollapsed ? 'left-0' : 'left-[360px]'
            }`}
            title={sidebarCollapsed ? 'Show Elements & Design Panel' : 'Collapse Panel for Full Screen Edit'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-5 h-5 text-blue-600 animate-pulse" />
            ) : (
              <ChevronLeft className="w-5 h-5" />
            )}
          </button>
        )}

        {/* CENTER EMAIL CANVAS */}
        <main
          ref={canvasScrollRef}
          id="email-builder-canvas-scroll"
          onScroll={handleCanvasScroll}
          className="flex-1 h-full min-h-0 overflow-y-auto overflow-x-hidden p-4 sm:p-8 flex flex-col justify-start items-center bg-[#edf3fc] email-canvas-scrollbar relative scroll-smooth"
        >
          {/* Visual Editor Floating Tip & Quick Tools */}
          {!previewMode && (
            <div className="mb-4 px-4 py-2 bg-white/95 backdrop-blur-xs border border-blue-200/90 rounded-full text-xs font-bold text-blue-900 flex flex-wrap items-center justify-center gap-2 shadow-xs">
              <div className="flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-blue-600" />
                <span>Click on any picture to change photo & text, or click any text directly to type!</span>
              </div>
              <span className="text-slate-300 hidden sm:inline">|</span>
              <button
                type="button"
                onClick={() => {
                  const next = !sidebarCollapsed;
                  setSidebarCollapsed(next);
                  if (next) setDeviceMode('full');
                }}
                className="text-indigo-600 hover:text-indigo-800 font-extrabold flex items-center gap-1 hover:underline cursor-pointer"
                title="Expand to Full View editing mode"
              >
                <Maximize2 className="w-3 h-3" />
                <span>{sidebarCollapsed ? 'Show Sidebar' : 'Full Screen Canvas'}</span>
              </button>
              <span className="text-slate-300 hidden sm:inline">|</span>
              <button
                type="button"
                onClick={() => setZoomLevel(zoomLevel === 60 ? 100 : 60)}
                className="text-blue-600 hover:text-blue-800 font-extrabold flex items-center gap-1 hover:underline cursor-pointer"
              >
                <ZoomIn className="w-3 h-3" />
                <span>{zoomLevel === 60 ? 'Reset Zoom (100%)' : 'Fit Entire Email to Screen (60%)'}</span>
              </button>
              <span className="text-slate-300 hidden sm:inline">|</span>
              <button
                type="button"
                onClick={handleRestoreFullTemplate}
                className="text-amber-700 hover:text-amber-900 font-extrabold flex items-center gap-1 hover:underline cursor-pointer"
                title="Restore all 11 sections (Logo, Hero, Image, Offer Box, 4 Features Grid, Footer)"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Reset to Full 11 Sections</span>
              </button>
              {templateId && (
                <>
                  <span className="text-slate-300 hidden sm:inline">|</span>
                  <Link
                    href={`/templates/${templateId}`}
                    target="_blank"
                    className="text-emerald-700 hover:text-emerald-900 font-extrabold flex items-center gap-1 hover:underline cursor-pointer"
                    title="Open pure Full Page View without any editor sidebar"
                  >
                    <ExternalLink className="w-3 h-3 text-emerald-600" />
                    <span>Full Page View ↗</span>
                  </Link>
                </>
              )}
            </div>
          )}

          <div
            style={{
              width:
                deviceMode === 'mobile'
                  ? '375px'
                  : deviceMode === 'tablet'
                  ? '520px'
                  : deviceMode === 'desktop'
                  ? '640px'
                  : '100%',
              maxWidth: deviceMode === 'full' ? '880px' : '100%',
              transform: `scale(${zoomLevel / 100})`,
              transformOrigin: 'top center',
              marginBottom: zoomLevel < 100 ? `${Math.round(900 * (1 - zoomLevel / 100))}px` : '32px',
            }}
            className={
              deviceMode === 'full'
                ? 'bg-white shadow-xl transition-all duration-200 w-full rounded-2xl overflow-visible'
                : 'bg-white rounded-3xl border border-slate-200/90 shadow-2xl transition-all duration-200 overflow-hidden'
            }
          >
            {/* Elementor Active Canvas Header - shown only in boxed view modes */}
            {deviceMode !== 'full' && (
              <div className="bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white p-3 px-5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="font-bold text-[11px] tracking-wide text-slate-200 truncate">{subjectTitle}</span>
                </div>
                <span className="text-[10px] uppercase font-mono tracking-widest text-blue-300">
                  {deviceMode.toUpperCase()} VIEW
                </span>
              </div>
            )}

            {/* Blocks Stream */}
            <div className="divide-y divide-transparent">
              {blocks.map((rawBlock, index) => {
                const block = {
                  ...rawBlock,
                  style: rawBlock.style && typeof rawBlock.style === 'object' ? rawBlock.style : {},
                  content: rawBlock.content && typeof rawBlock.content === 'object' ? rawBlock.content : {},
                };
                const isSelected = block.id === selectedBlockId;
                return (
                  <div
                    key={block.id}
                    onClick={() => {
                      setSelectedBlockId(block.id);
                    }}
                    className={`relative transition-all cursor-pointer group ${
                      isSelected
                        ? 'ring-2 ring-blue-500 bg-blue-50/10'
                        : 'hover:ring-1 hover:ring-blue-400/80 hover:bg-slate-50/20'
                    }`}
                  >
                    {/* Elementor Top Floating Controls Bar */}
                    {!previewMode && (
                      <div
                        className={`absolute -top-3.5 right-4 z-30 bg-blue-600 text-white text-[10px] font-bold rounded-lg px-2 py-0.5 shadow-lg flex items-center gap-1.5 transition-opacity ${
                          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <span className="text-[9px] uppercase tracking-wider text-blue-200 mr-1">
                          {block.type.replace('_', ' ')}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveBlock(index, 'up');
                          }}
                          disabled={index === 0}
                          className="hover:text-blue-200 disabled:opacity-30"
                          title="Move Up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            moveBlock(index, 'down');
                          }}
                          disabled={index === blocks.length - 1}
                          className="hover:text-blue-200 disabled:opacity-30"
                          title="Move Down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            duplicateBlock(block.id);
                          }}
                          className="hover:text-blue-200"
                          title="Duplicate"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeBlock(block.id);
                          }}
                          className="hover:text-rose-300"
                          title="Delete Widget"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}

                    {/* RENDERED WIDGETS WITH DIRECT CLICK-AND-TYPE EDITING */}
                    <div
                      style={{
                        paddingTop: `${block.style.paddingTop ?? 16}px`,
                        paddingBottom: `${block.style.paddingBottom ?? 16}px`,
                        backgroundColor: block.style.backgroundColor || 'transparent',
                        textAlign: block.style.alignment || 'left',
                      }}
                    >
                      {/* 1. BRAND LOGO */}
                      {block.type === 'logo' && (
                        <div className="px-6 text-center">
                          <span
                            style={{
                              fontSize: `${block.style.fontSize || 32}px`,
                              fontWeight: 800,
                              color: block.style.textColor || '#ffffff',
                              letterSpacing: '-1px',
                            }}
                          >
                            <InlineText
                              value={block.content.text || 'bluewave'}
                              onSelect={() => setSelectedBlockId(block.id)}
                              onChange={(val) => updateBlockContent(block.id, { text: val })}
                              disabled={previewMode}
                            />
                            <span className="text-sky-300">.</span>
                          </span>
                          {block.content.subtitle && (
                            <p className="text-[#d9e7ff] text-[11px] tracking-[2px] font-bold mt-2 uppercase">
                              <InlineText
                                value={block.content.subtitle || ''}
                                onSelect={() => setSelectedBlockId(block.id)}
                                onChange={(val) => updateBlockContent(block.id, { subtitle: val })}
                                disabled={previewMode}
                              />
                            </p>
                          )}
                        </div>
                      )}

                      {/* 2. HERO BANNER */}
                      {block.type === 'hero_banner' && (
                        <div className="px-8 text-center space-y-3">
                          {block.content.badgeText && (
                            <span className="inline-block bg-[#e6efff] text-[#1859d6] text-[11px] font-extrabold tracking-wider px-4 py-2 rounded-full">
                              <InlineText
                                value={block.content.badgeText || ''}
                                onSelect={() => setSelectedBlockId(block.id)}
                                onChange={(val) => updateBlockContent(block.id, { badgeText: val })}
                                disabled={previewMode}
                              />
                            </span>
                          )}
                          <h1
                            style={{
                              fontSize: `${block.style.fontSize || 38}px`,
                              color: block.style.textColor || '#102e71',
                              lineHeight: 1.2,
                              fontWeight: 800,
                            }}
                          >
                            <InlineText
                              as="span"
                              value={block.content.text || ''}
                              onSelect={() => setSelectedBlockId(block.id)}
                              onChange={(val) => updateBlockContent(block.id, { text: val })}
                              multiline
                              disabled={previewMode}
                            />
                          </h1>
                          {block.content.subheading && (
                            <p className="text-slate-500 text-[15px] leading-relaxed max-w-md mx-auto">
                              <InlineText
                                as="span"
                                value={block.content.subheading || ''}
                                onSelect={() => setSelectedBlockId(block.id)}
                                onChange={(val) => updateBlockContent(block.id, { subheading: val })}
                                multiline
                                disabled={previewMode}
                              />
                            </p>
                          )}
                          {block.content.buttonText && (
                            <div className="pt-2">
                              <span className="inline-block bg-[#1859d6] text-white px-8 py-3.5 rounded-xl font-bold text-sm shadow-md">
                                <InlineText
                                  value={block.content.buttonText || ''}
                                  onSelect={() => setSelectedBlockId(block.id)}
                                  onChange={(val) => updateBlockContent(block.id, { buttonText: val })}
                                  disabled={previewMode}
                                />
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* 3. OFFER BOX (30% OFF / BLUE30) */}
                      {block.type === 'offer_box' && (
                        <div className="px-6">
                          <div
                            style={{
                              backgroundColor: block.style.backgroundColor || '#1557d5',
                              borderRadius: `${block.style.borderRadius ?? 14}px`,
                              color: block.style.textColor || '#ffffff',
                            }}
                            className="p-8 text-center space-y-2 shadow-inner"
                          >
                            {block.content.badgeText && (
                              <p className="text-[12px] tracking-[2px] text-blue-200 font-extrabold uppercase">
                                <InlineText
                                  value={block.content.badgeText || ''}
                                  onSelect={() => setSelectedBlockId(block.id)}
                                  onChange={(val) => updateBlockContent(block.id, { badgeText: val })}
                                  disabled={previewMode}
                                />
                              </p>
                            )}
                            <p
                              style={{ fontSize: `${block.style.fontSize || 52}px` }}
                              className="font-black leading-tight tracking-tight text-white my-1"
                            >
                              <InlineText
                                value={block.content.discountPercent || '30% OFF'}
                                onSelect={() => setSelectedBlockId(block.id)}
                                onChange={(val) => updateBlockContent(block.id, { discountPercent: val })}
                                disabled={previewMode}
                              />
                            </p>
                            {block.content.discountNote && (
                              <p className="text-sm text-blue-100 font-medium">
                                <InlineText
                                  value={block.content.discountNote || ''}
                                  onSelect={() => setSelectedBlockId(block.id)}
                                  onChange={(val) => updateBlockContent(block.id, { discountNote: val })}
                                  disabled={previewMode}
                                />
                              </p>
                            )}
                            {block.content.couponCode && (
                              <div className="pt-2">
                                <div className="inline-block bg-white/20 border border-white/30 rounded-xl px-5 py-2 text-xs">
                                  Use code:{' '}
                                  <strong className="text-white text-sm tracking-wider uppercase ml-1">
                                    <InlineText
                                      value={block.content.couponCode || 'BLUE30'}
                                      onSelect={() => setSelectedBlockId(block.id)}
                                      onChange={(val) => updateBlockContent(block.id, { couponCode: val })}
                                      disabled={previewMode}
                                    />
                                  </strong>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {/* 4. FEATURES GRID */}
                      {block.type === 'features_grid' && (
                        <div className="px-6">
                          <div className="grid grid-cols-2 gap-3">
                            {(block.content.features || []).map((feat, idx) => (
                              <div
                                key={idx}
                                style={{
                                  backgroundColor: block.style.backgroundColor || '#f1f6ff',
                                  borderRadius: `${block.style.borderRadius ?? 10}px`,
                                }}
                                className="p-5 text-center space-y-1.5"
                              >
                                <span className="text-2xl text-blue-600 block mb-1">
                                  <InlineText
                                    value={feat.icon || '✦'}
                                    onSelect={() => setSelectedBlockId(block.id)}
                                    onChange={(val) => {
                                      const feats = [...(block.content.features || [])];
                                      feats[idx] = { ...feats[idx], icon: val };
                                      updateBlockContent(block.id, { features: feats });
                                    }}
                                    disabled={previewMode}
                                  />
                                </span>
                                <h3 className="text-sm font-extrabold text-[#102e71]">
                                  <InlineText
                                    as="span"
                                    value={feat.title}
                                    onSelect={() => setSelectedBlockId(block.id)}
                                    onChange={(val) => {
                                      const feats = [...(block.content.features || [])];
                                      feats[idx] = { ...feats[idx], title: val };
                                      updateBlockContent(block.id, { features: feats });
                                    }}
                                    disabled={previewMode}
                                  />
                                </h3>
                                <p className="text-xs text-slate-500 leading-relaxed">
                                  <InlineText
                                    as="span"
                                    value={feat.desc}
                                    onSelect={() => setSelectedBlockId(block.id)}
                                    onChange={(val) => {
                                      const feats = [...(block.content.features || [])];
                                      feats[idx] = { ...feats[idx], desc: val };
                                      updateBlockContent(block.id, { features: feats });
                                    }}
                                    multiline
                                    disabled={previewMode}
                                  />
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 5. IMAGE (CLICK PICTURE TO EDIT PHOTO & TEXT) */}
                      {block.type === 'image' && (
                        <div className="px-6">
                          <div
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBlockId(block.id);
                              setEditingImageBlockId(block.id);
                              setImageModalOpen(true);
                            }}
                            className="relative group/pic rounded-2xl overflow-hidden cursor-pointer shadow-xs border-2 border-transparent hover:border-blue-500 transition-all"
                            title="Click picture to change photo or edit text"
                          >
                            {block.content.imageUrl ? (
                              <img
                                src={block.content.imageUrl}
                                alt={block.content.altText || ''}
                                style={{ borderRadius: `${block.style.borderRadius ?? 12}px` }}
                                className="w-full max-h-[340px] object-cover mx-auto block transition-transform group-hover/pic:scale-[1.01]"
                              />
                            ) : (
                              <div className="w-full h-44 bg-slate-100 rounded-xl flex flex-col items-center justify-center text-slate-400 text-xs font-bold gap-2 border-2 border-dashed border-slate-300">
                                <Camera className="w-8 h-8 text-blue-500" />
                                <span>Click picture to select photo</span>
                              </div>
                            )}

                            {/* Floating Hover Overlay on Picture */}
                            {!previewMode && (
                              <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-2xs opacity-0 group-hover/pic:opacity-100 flex items-center justify-center gap-2.5 transition-all">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedBlockId(block.id);
                                    setEditingImageBlockId(block.id);
                                    setImageModalOpen(true);
                                  }}
                                  className="px-4 py-2.5 bg-white hover:bg-blue-600 hover:text-white text-slate-900 rounded-xl font-extrabold text-xs shadow-xl flex items-center gap-1.5 transition-all transform hover:scale-105"
                                >
                                  <Camera className="w-4 h-4 text-blue-600" />
                                  <span>Change Picture & Text</span>
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Direct In-Canvas Editable Picture Caption / Text */}
                          <div className="mt-2.5 text-center">
                            <InlineText
                              as="p"
                              value={block.content.text || ''}
                              placeholder="Click here to type picture caption or description..."
                              onSelect={() => setSelectedBlockId(block.id)}
                              onChange={(val) => updateBlockContent(block.id, { text: val })}
                              multiline
                              disabled={previewMode}
                              className="text-xs text-slate-500 max-w-lg mx-auto leading-relaxed"
                            />
                          </div>
                        </div>
                      )}

                      {/* 6. BUTTON */}
                      {block.type === 'button' && (
                        <div className="px-6">
                          <button
                            type="button"
                            style={{
                              backgroundColor: block.style.backgroundColor || '#0b2f86',
                              color: block.style.textColor || '#ffffff',
                              borderRadius: `${block.style.borderRadius ?? 8}px`,
                              fontSize: `${block.style.fontSize || 16}px`,
                            }}
                            className="px-8 py-3.5 font-extrabold shadow-md hover:opacity-95 transition-opacity"
                          >
                            <InlineText
                              value={block.content.buttonText || 'Click Here'}
                              onSelect={() => setSelectedBlockId(block.id)}
                              onChange={(val) => updateBlockContent(block.id, { buttonText: val })}
                              disabled={previewMode}
                            />
                          </button>
                        </div>
                      )}

                      {/* 7. HEADING */}
                      {block.type === 'heading' && (
                        <div className="px-8">
                          <h2
                            style={{
                              fontSize: `${block.style.fontSize || 24}px`,
                              color: block.style.textColor || '#102e71',
                              fontWeight: block.style.fontWeight || 'bold',
                            }}
                            className="leading-snug"
                          >
                            <InlineText
                              as="span"
                              value={block.content.text || 'Heading text'}
                              onSelect={() => setSelectedBlockId(block.id)}
                              onChange={(val) => updateBlockContent(block.id, { text: val })}
                              disabled={previewMode}
                            />
                          </h2>
                        </div>
                      )}

                      {/* 8. TEXT */}
                      {block.type === 'text' && (
                        <div className="px-8">
                          <p
                            style={{
                              fontSize: `${block.style.fontSize || 15}px`,
                              color: block.style.textColor || '#506584',
                            }}
                            className="leading-relaxed whitespace-pre-wrap"
                          >
                            <InlineText
                              as="span"
                              value={block.content.text || 'Paragraph text'}
                              onSelect={() => setSelectedBlockId(block.id)}
                              onChange={(val) => updateBlockContent(block.id, { text: val })}
                              multiline
                              disabled={previewMode}
                            />
                          </p>
                        </div>
                      )}

                      {/* 9. TESTIMONIAL */}
                      {block.type === 'testimonial' && (
                        <div className="px-8">
                          <div
                            style={{
                              backgroundColor: block.style.backgroundColor || '#f8faff',
                              borderRadius: `${block.style.borderRadius ?? 10}px`,
                            }}
                            className="p-5 border-l-4 border-blue-600 text-left space-y-1.5"
                          >
                            <p className="text-xs italic text-slate-700 leading-relaxed">
                              <InlineText
                                as="span"
                                value={block.content.text || ''}
                                onSelect={() => setSelectedBlockId(block.id)}
                                onChange={(val) => updateBlockContent(block.id, { text: val })}
                                multiline
                                disabled={previewMode}
                              />
                            </p>
                            <p className="text-xs font-extrabold text-[#102e71]">
                              —{' '}
                              <InlineText
                                as="span"
                                value={block.content.authorName || 'Customer'}
                                onSelect={() => setSelectedBlockId(block.id)}
                                onChange={(val) => updateBlockContent(block.id, { authorName: val })}
                                disabled={previewMode}
                              />{' '}
                              <span className="font-normal text-slate-500">
                                ·{' '}
                                <InlineText
                                  as="span"
                                  value={block.content.authorRole || 'Founder'}
                                  onSelect={() => setSelectedBlockId(block.id)}
                                  onChange={(val) => updateBlockContent(block.id, { authorRole: val })}
                                  disabled={previewMode}
                                />
                              </span>
                            </p>
                          </div>
                        </div>
                      )}

                      {/* 10. DIVIDER */}
                      {block.type === 'divider' && (
                        <div className="px-6">
                          <hr style={{ borderTop: `1px solid ${block.style.borderColor || '#e5ebf4'}` }} />
                        </div>
                      )}

                      {/* 11. SPACER */}
                      {block.type === 'spacer' && (
                        <div
                          style={{ height: `${block.style.height || 28}px` }}
                          className="bg-slate-50/60 border border-dashed border-slate-200/80 rounded flex items-center justify-center text-[10px] text-slate-400 font-mono"
                        >
                          Spacer ({block.style.height || 28}px)
                        </div>
                      )}

                      {/* 12. FOOTER */}
                      {block.type === 'footer' && (
                        <div className="px-8 text-center space-y-2 text-xs">
                          <p className="text-sm font-extrabold tracking-wider">bluewave.</p>
                          <p className="text-slate-300 text-[11px] leading-relaxed whitespace-pre-wrap">
                            <InlineText
                              as="span"
                              value={block.content.text || ''}
                              onSelect={() => setSelectedBlockId(block.id)}
                              onChange={(val) => updateBlockContent(block.id, { text: val })}
                              multiline
                              disabled={previewMode}
                            />
                          </p>
                          <p className="text-slate-300 text-[11px] pt-1">
                            <span className="underline cursor-pointer">Unsubscribe</span> &nbsp;|&nbsp;{' '}
                            <span className="underline cursor-pointer">Email Preferences</span>
                          </p>
                        </div>
                      )}
                    </div>

                    {/* "+ Add Element Here" Quick Insert Divider between blocks */}
                    {!previewMode && (
                      <div className="opacity-0 group-hover:opacity-100 flex items-center justify-center -mb-2 z-20 relative transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            insertBlock('button', index);
                          }}
                          className="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold shadow-md hover:bg-blue-700 flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Add Widget</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom Add Section Box */}
            {!previewMode && (
              <div className="p-6 bg-slate-50 border-t border-slate-200/70 text-center">
                <button
                  type="button"
                  onClick={() => setSelectedBlockId(null)}
                  className="px-5 py-2.5 rounded-2xl border-2 border-dashed border-blue-400/80 hover:border-blue-600 bg-white hover:bg-blue-50/50 text-blue-600 text-xs font-extrabold transition-all flex items-center justify-center gap-2 mx-auto"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add New Element / Section</span>
                </button>
              </div>
            )}
          </div>

          {/* Floating Helper: Scroll Down to View Full Template */}
          {canvasScrollTop < 120 && (
            <button
              type="button"
              onClick={() => {
                canvasScrollRef.current?.scrollTo({ top: 900, behavior: 'smooth' });
              }}
              className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 px-5 py-2.5 rounded-full bg-slate-900/95 hover:bg-slate-900 text-white text-xs font-bold shadow-2xl border border-slate-700 flex items-center gap-2 backdrop-blur-md cursor-pointer transition-all hover:scale-105 animate-bounce"
              title="Click to scroll down and see offer, 4 features and footer"
            >
              <ArrowDown className="w-3.5 h-3.5 text-sky-400" />
              <span>Scroll down to view full template (Offer, 4 Features & Footer) ↓</span>
            </button>
          )}

          {/* Floating Helper: Scroll Back to Top */}
          {canvasScrollTop > 250 && (
            <button
              type="button"
              onClick={() => {
                canvasScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="fixed bottom-6 right-8 z-30 px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-2xl border border-slate-300 flex items-center gap-2 backdrop-blur-md cursor-pointer transition-all hover:scale-105"
              title="Scroll back to top"
            >
              <ArrowUp className="w-3.5 h-3.5 text-blue-600" />
              <span>Back to Top</span>
            </button>
          )}

          {/* Generous padding space below card so footer is never jammed at the bottom */}
          <div className="h-36 w-full shrink-0 pointer-events-none"></div>
        </main>
      </div>

      {/* 3. DEDICATED PICTURE & TEXT EDITOR MODAL */}
      {imageModalOpen && activeImageBlock && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <Camera className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-slate-900">Edit Picture & Text</h3>
                  <p className="text-[11px] text-slate-500">
                    Change image photo, paste any custom URL, or customize caption text
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setImageModalOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-800 flex items-center justify-center font-bold"
              >
                ✕
              </button>
            </div>

            {/* Live Picture Preview */}
            <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200">
              <div className="max-h-48 overflow-hidden rounded-xl border border-slate-300/80 shadow-xs">
                {activeImageBlock.content.imageUrl ? (
                  <img
                    src={activeImageBlock.content.imageUrl}
                    alt={activeImageBlock.content.altText || 'Preview'}
                    className="w-full h-44 object-cover"
                  />
                ) : (
                  <div className="w-full h-40 bg-slate-200 flex items-center justify-center text-slate-400 text-xs">
                    No image URL provided
                  </div>
                )}
              </div>
            </div>

            {/* 1-Click Curated Photo Gallery */}
            <div>
              <label className="text-xs font-extrabold text-slate-800 block mb-1.5 flex items-center justify-between">
                <span>Choose from Curated Photos (1-Click Change)</span>
                <span className="text-[10px] text-blue-600 font-normal">High-Resolution Unsplash</span>
              </label>
              <div className="grid grid-cols-4 gap-2">
                {IMAGE_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      updateBlockContent(activeImageBlock.id, { imageUrl: preset.url });
                      showToast(`Picture replaced with "${preset.title}"!`);
                    }}
                    className={`group relative rounded-xl overflow-hidden border-2 transition-all aspect-video ${
                      activeImageBlock.content.imageUrl === preset.url
                        ? 'border-blue-600 ring-2 ring-blue-500/30'
                        : 'border-slate-200 hover:border-blue-400'
                    }`}
                  >
                    <img src={preset.url} alt={preset.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <span className="absolute bottom-0 inset-x-0 bg-slate-900/70 text-[9px] text-white px-1 py-0.5 truncate font-medium text-center">
                      {preset.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Image URL Field */}
            <div>
              <label className="text-xs font-extrabold text-slate-800 block mb-1">
                Or Paste Custom Image URL
              </label>
              <input
                type="url"
                value={activeImageBlock.content.imageUrl || ''}
                onChange={(e) => updateBlockContent(activeImageBlock.id, { imageUrl: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-900 font-mono focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {/* Picture Text / Caption Field */}
            <div>
              <label className="text-xs font-extrabold text-slate-800 block mb-1">
                Picture Caption / Description Text
              </label>
              <textarea
                rows={2}
                value={activeImageBlock.content.text || ''}
                onChange={(e) => updateBlockContent(activeImageBlock.id, { text: e.target.value })}
                placeholder="Add text or description underneath this picture..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:ring-2 focus:ring-blue-500/20 leading-relaxed"
              />
            </div>

            {/* Link & Alt Text Row */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-extrabold text-slate-800 block mb-1">
                  Click Link (Destination URL)
                </label>
                <input
                  type="url"
                  value={activeImageBlock.content.buttonUrl || activeImageBlock.content.linkUrl || ''}
                  onChange={(e) =>
                    updateBlockContent(activeImageBlock.id, {
                      buttonUrl: e.target.value,
                      linkUrl: e.target.value,
                    })
                  }
                  placeholder="https://bluewavw.vercel.app"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="text-xs font-extrabold text-slate-800 block mb-1">
                  Alt Text (Accessibility)
                </label>
                <input
                  type="text"
                  value={activeImageBlock.content.altText || ''}
                  onChange={(e) => updateBlockContent(activeImageBlock.id, { altText: e.target.value })}
                  placeholder="Marketing preview photo"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setImageModalOpen(false)}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl text-xs font-extrabold shadow-md shadow-blue-500/20 transition-all"
              >
                Apply & Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. TEST SEND MODAL */}
      {testModalOpen && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <Send className="w-4 h-4 text-blue-600" />
                <span>Send Live Inbox Test</span>
              </h3>
              <button
                onClick={() => setTestModalOpen(false)}
                className="text-slate-400 hover:text-slate-800 font-bold p-1"
              >
                ✕
              </button>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Dispatches this exact rendered template directly to any destination inbox using your authenticated Gmail engine.
            </p>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-extrabold text-slate-700 block mb-1">Recipient Email Address</label>
                <input
                  type="email"
                  required
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 font-medium focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              {testStatus && (
                <div
                  className={`p-3.5 rounded-xl text-xs font-semibold ${
                    testStatus === 'sending'
                      ? 'bg-blue-50 text-blue-700'
                      : testStatus.success
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}
                >
                  {testStatus === 'sending'
                    ? 'Transmitting directly via Gmail SMTP...'
                    : testStatus.success
                    ? `✓ ${testStatus.message || 'Dispatched to inbox!'} (Message ID: ${testStatus.messageId})`
                    : `✕ Error: ${testStatus.error}`}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setTestModalOpen(false)}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleSendTest(false)}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold"
              >
                Send [TEST]
              </button>
              <button
                type="button"
                onClick={() => handleSendTest(true)}
                className="px-5 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl text-xs font-extrabold shadow-xs"
              >
                Send Live Email
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. DEDICATED FULLSCREEN EMAIL TEMPLATE PREVIEW MODAL */}
      {fullPreviewModalOpen && (
        <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-xs z-50 flex items-center justify-center p-3 sm:p-6 animate-fadeIn">
          <div className="bg-white rounded-3xl max-w-5xl w-full h-[94vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-slate-200 bg-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold">
                  <Eye className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                    <span>Full Email Template Preview</span>
                    <span className="text-[10px] uppercase font-mono tracking-widest px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Live
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    Complete top-to-bottom rendered view of all {blocks.length} blocks with interactive scroll
                  </p>
                </div>
              </div>

              {/* Viewport Toggles, Copy HTML & Close */}
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Desktop / Mobile Toggle */}
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
                  <button
                    onClick={() => setPreviewDeviceMode('desktop')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                      previewDeviceMode === 'desktop' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Desktop (600px)</span>
                  </button>
                  <button
                    onClick={() => setPreviewDeviceMode('mobile')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                      previewDeviceMode === 'mobile' ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Mobile (375px)</span>
                  </button>
                </div>

                {/* Copy HTML Button */}
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(generateEmailHtml());
                    setCopiedHtml(true);
                    setTimeout(() => setCopiedHtml(false), 2000);
                  }}
                  className="px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5 text-blue-600" />
                  <span>{copiedHtml ? 'Copied HTML!' : 'Copy HTML'}</span>
                </button>

                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => setFullPreviewModalOpen(false)}
                  className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center font-bold text-base transition-colors"
                  title="Close Preview (Esc)"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Subject preview bar */}
            <div className="bg-slate-50 border-b border-slate-200 px-5 py-2.5 text-xs text-slate-600 flex items-center justify-between shrink-0">
              <div className="truncate mr-4">
                <strong className="text-slate-900 font-extrabold">Subject:</strong>{' '}
                <span className="font-medium text-slate-700">{subjectTitle}</span>
              </div>
              <div className="text-[11px] text-slate-400 shrink-0">
                Personalized for: <strong className="text-slate-600">Sarah (&#123;&#123;first_name&#125;&#125;)</strong>
              </div>
            </div>

            {/* Modal Iframe Body */}
            <div className="flex-1 bg-slate-200/80 p-4 sm:p-6 overflow-y-auto flex items-start justify-center">
              <div
                className={`bg-white rounded-2xl shadow-xl border border-slate-300 transition-all overflow-hidden ${
                  previewDeviceMode === 'mobile' ? 'w-[375px]' : 'w-[640px]'
                }`}
                style={{ minHeight: '600px' }}
              >
                <iframe
                  title="Full Email Template Preview"
                  srcDoc={(generateEmailHtml() || '').replace(/\{\{first_name\}\}/g, 'Sarah')}
                  className="w-full border-0"
                  style={{ minHeight: '1400px', height: '100%' }}
                />
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 bg-white flex items-center justify-between shrink-0">
              <div className="text-xs text-slate-500">
                Tip: Previewing responsive template across mobile and desktop clients with 100% full content.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setFullPreviewModalOpen(false);
                    setTestModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5 text-blue-600" />
                  <span>Send Test Email</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFullPreviewModalOpen(false)}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold transition-colors"
                >
                  Back to Editing
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
