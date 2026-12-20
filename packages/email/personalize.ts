// Email Personalization & Merge Tags Engine

export interface PersonalizeContext {
  first_name?: string;
  last_name?: string;
  email?: string;
  tags?: string[];
  custom_fields?: Record<string, any>;
  unsubscribe_url?: string;
  preferences_url?: string;
  postal_address?: string;
  company_name?: string;
  company_address?: string;
  website_url?: string;
  hero_image_url?: string;
  cta_url?: string;
  campaign_name?: string;
}

/**
 * Replace merge tags in text or HTML with contact and workspace values.
 * Supports syntax like {{first_name}}, {{last_name}}, {{email}},
 * {{unsubscribe_url}}, {{postal_address}}, and defaults like {{first_name|Friend}}.
 */
export function personalize(content: string, context: PersonalizeContext): string {
  if (!content) return '';

  return content.replace(/\{\{\s*([a-zA-Z0-9_]+)(?:\|([^}]+))?\s*\}\}/g, (match, field, defaultValue) => {
    const key = field.toLowerCase();

    if (key === 'first_name') {
      return context.first_name?.trim() || defaultValue || 'Friend';
    }
    if (key === 'last_name') {
      return context.last_name?.trim() || defaultValue || '';
    }
    if (key === 'name') {
      const full = [context.first_name, context.last_name].filter(Boolean).join(' ');
      return full || defaultValue || 'Valued Subscriber';
    }
    if (key === 'email') {
      return context.email || defaultValue || '';
    }
    if (key === 'unsubscribe_url') {
      return context.unsubscribe_url || '#unsubscribe';
    }
    if (key === 'preferences_url') {
      return context.preferences_url || defaultValue || 'https://bluewavw.vercel.app/settings/preferences';
    }
    if (key === 'website_url') {
      return context.website_url || defaultValue || 'https://bluewavw.vercel.app';
    }
    if (key === 'hero_image_url') {
      return context.hero_image_url || defaultValue || 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=1200&auto=format&fit=crop&q=80';
    }
    if (key === 'cta_url') {
      return context.cta_url || defaultValue || 'https://bluewavw.vercel.app';
    }
    if (key === 'company_name') {
      return context.company_name || defaultValue || 'Bluewave';
    }
    if (key === 'company_address' || key === 'postal_address' || key === 'business_address') {
      return context.company_address || context.postal_address || defaultValue || 'Bluewave Inc., 100 Enterprise Way, Suite 400, San Francisco, CA 94107';
    }
    if (key === 'campaign_name') {
      return context.campaign_name || defaultValue || '';
    }
    if (context.custom_fields && key in context.custom_fields) {
      return String(context.custom_fields[key] ?? defaultValue ?? '');
    }

    return defaultValue !== undefined ? defaultValue : match;
  });
}
