// BLUEWAVE — 20+ Original Responsive Starter Templates across 12 Categories
import { Template, EmailBlock } from '../types';
import { PROMOTIONAL_EXCLUSIVE_HTML } from './templates/promotional-exclusive';

export const BLUEWAVE_PROMO_BLOCKS: EmailBlock[] = [
  {
    id: 'b-logo-header',
    type: 'logo',
    content: { text: 'bluewave.', subtitle: 'SMART MARKETING. REAL GROWTH.' },
    style: { backgroundColor: '#0b2f86', textColor: '#ffffff', alignment: 'center', paddingTop: 28, paddingBottom: 28 },
  },
  {
    id: 'b-greeting',
    type: 'text',
    content: { text: 'Hi {{first_name}},' },
    style: { textColor: '#506584', fontSize: 15, alignment: 'left', paddingTop: 28, paddingBottom: 8 },
  },
  {
    id: 'b-hero-banner',
    type: 'hero_banner',
    content: {
      badgeText: 'EXCLUSIVE LIMITED-TIME OFFER',
      text: 'Grow Faster. Reach Further.',
      subheading: 'Take your business to the next level with powerful email campaigns, smart automation, and insights that help you grow.',
    },
    style: { textColor: '#102e71', alignment: 'center', paddingTop: 16, paddingBottom: 24 },
  },
  {
    id: 'b-hero-image',
    type: 'image',
    content: {
      imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1100&auto=format&fit=crop&q=80',
      altText: 'Bluewave Email Marketing Dashboard',
      text: 'Click here to customize image text or caption',
      buttonUrl: 'https://bluewavw.vercel.app',
    },
    style: { alignment: 'center', borderRadius: 12, paddingTop: 0, paddingBottom: 24 },
  },
  {
    id: 'b-offer-box',
    type: 'offer_box',
    content: {
      badgeText: 'EXCLUSIVE BLUEWAVE OFFER',
      discountPercent: '30% OFF',
      discountNote: 'Your first subscription',
      couponCode: 'BLUE30',
    },
    style: { backgroundColor: '#1557d5', textColor: '#ffffff', alignment: 'center', borderRadius: 14, paddingTop: 28, paddingBottom: 28 },
  },
  {
    id: 'b-cta-btn',
    type: 'button',
    content: {
      buttonText: 'Claim Your Offer →',
      buttonUrl: 'https://bluewavw.vercel.app',
    },
    style: { backgroundColor: '#0b2f86', textColor: '#ffffff', alignment: 'center', borderRadius: 8, fontSize: 16, paddingTop: 16, paddingBottom: 32 },
  },
  {
    id: 'b-features-heading',
    type: 'heading',
    content: {
      text: 'Everything You Need to Grow',
      level: 'h2',
    },
    style: { textColor: '#102e71', fontSize: 24, alignment: 'center', paddingTop: 24, paddingBottom: 8 },
  },
  {
    id: 'b-features-subtext',
    type: 'text',
    content: {
      text: 'Powerful tools built to make your marketing easier and more effective.',
    },
    style: { textColor: '#687b98', fontSize: 15, alignment: 'center', paddingTop: 0, paddingBottom: 16 },
  },
  {
    id: 'b-features-grid',
    type: 'features_grid',
    content: {
      features: [
        { icon: '✉', title: 'Email Campaigns', desc: 'Create beautiful professional emails.' },
        { icon: '★', title: 'Smart Automation', desc: 'Save time with automated customer journeys.' },
        { icon: '▲', title: 'Live Analytics', desc: 'Measure engagement and campaign results.' },
        { icon: '♥', title: 'Audience Growth', desc: 'Build stronger customer relationships.' },
      ],
    },
    style: { backgroundColor: '#f1f6ff', textColor: '#102e71', borderRadius: 10, paddingTop: 12, paddingBottom: 16 },
  },
  {
    id: 'b-secondary-hero',
    type: 'hero_banner',
    content: {
      text: 'Ready to Make an Impact?',
      subheading: 'Join Bluewave and start creating marketing campaigns that connect, engage, and convert.',
      buttonText: 'Get Started Today →',
      buttonUrl: 'https://bluewavw.vercel.app',
    },
    style: { backgroundColor: '#e8f1ff', textColor: '#102e71', alignment: 'center', borderRadius: 12, paddingTop: 32, paddingBottom: 32 },
  },
  {
    id: 'b-footer-section',
    type: 'footer',
    content: {
      text: 'bluewave.\nBuilding better connections through smarter marketing.\n100 Market Street, Suite 400, San Francisco, CA 94105\n© 2026 Bluewave. All rights reserved.',
    },
    style: { backgroundColor: '#0b2f86', textColor: '#dce8ff', alignment: 'center', paddingTop: 32, paddingBottom: 32 },
  },
];

export const STARTER_TEMPLATES: Template[] = [
  // FEATURED: Exclusive Promotional Offer (preview.html)
  {
    id: 'tmpl-promo-bluewave-exclusive',
    name: 'Bluewave Exclusive Promotional Offer (Grow Faster)',
    category: 'Promotional Offers',
    description: 'High-converting responsive promotional email featuring a 30% OFF discount banner (BLUE30), 4 key capability cards, and prominent CTA buttons.',
    subject_default: 'A special Bluewave offer is waiting for you, {{first_name}} | 30% Off',
    thumbnail_url: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=600&auto=format&fit=crop&q=80',
    is_system: true,
    structure_json: { blocks: BLUEWAVE_PROMO_BLOCKS },
    html_content: PROMOTIONAL_EXCLUSIVE_HTML,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  // 1. Welcome Emails
  {
    id: 'tmpl-welcome-1',
    name: 'Modern Welcome & Onboarding Guide',
    category: 'Welcome Emails',
    description: 'Warm greeting, mission statement, 3-step onboarding checklist, and primary action button.',
    subject_default: 'Welcome to Bluewave, {{first_name}}! 🚀',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Welcome to our family, {{first_name}}!</h2>
<p>We are thrilled to have you with us. Our platform was created to help creators, founders, and teams build authentic relationships with their audience.</p>
<div style="background:#f0f6ff;border:1px solid #dbeafe;padding:20px;border-radius:12px;margin:24px 0;">
  <h3 style="margin-top:0;color:#071c44;">Quick 3-Step Setup:</h3>
  <ol style="margin-bottom:0;padding-left:20px;color:#14284b;line-height:1.8;">
    <li>Confirm your account profile and sending identity.</li>
    <li>Import or organize your opted-in contacts.</li>
    <li>Design and broadcast your first campaign!</li>
  </ol>
</div>
<p style="text-align:center;margin:30px 0;">
  <a href="https://example.com/start" style="background:#155dfc;color:#fff;padding:14px 28px;border-radius:8px;font-weight:700;text-decoration:none;display:inline-block;">Get Started Now &rarr;</a>
</p>
<p>Need assistance? Reply directly to this message anytime.<br>— The Bluewave Team</p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-welcome-2',
    name: 'Founder Welcome Letter',
    category: 'Welcome Emails',
    description: 'Personal message from the founder with signature and friendly sign-off.',
    subject_default: 'A personal note from our founder, {{first_name}}',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<p>Hi {{first_name}},</p>
<p>I wanted to personally reach out and say thank you for joining us today. Building thoughtful software that empowers people to communicate clearly is our life's work.</p>
<p>Over the next few days, we will send a few gentle tips on how to get the most out of your workspace. No spam, no fluff — only actionable ideas.</p>
<p>If you ever have feedback or an idea for how we can do better, hit reply. My inbox is always open.</p>
<p style="margin-top:30px;">Warmly,<br><strong>Alex Chen</strong><br><span style="color:#667895;">Founder & CEO</span></p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 2. Newsletters
  {
    id: 'tmpl-news-1',
    name: 'The Weekly Pulse Digest',
    category: 'Newsletters',
    description: 'Multi-article editorial digest with featured hero story, secondary cards, and editor notes.',
    subject_default: 'The Weekly Pulse: Trends, Tech & Strategy #42',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>The Weekly Pulse #42</h2>
<p style="color:#667895;font-size:13px;border-bottom:1px solid #e5ebf4;padding-bottom:12px;">Curated insights by our editorial staff · Read time: 4 min</p>
<div style="margin:24px 0;">
  <h3 style="color:#155dfc;margin-bottom:6px;">1. The Deliverability Revolution</h3>
  <p>Why strict DMARC authentication and zero-tolerance suppression lists are fundamentally reshaping inbox placement for SaaS brands worldwide.</p>
  <a href="https://example.com/article-1" style="color:#155dfc;font-weight:600;text-decoration:none;">Read full deep dive &rarr;</a>
</div>
<hr style="border:0;border-top:1px solid #edf2fa;margin:20px 0;" />
<div style="margin:24px 0;">
  <h3 style="color:#155dfc;margin-bottom:6px;">2. Visual Workflows vs Linear Drips</h3>
  <p>Exploring how multi-branch journey automation enables individualized customer engagement at scale.</p>
  <a href="https://example.com/article-2" style="color:#155dfc;font-weight:600;text-decoration:none;">Explore the guide &rarr;</a>
</div>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-news-2',
    name: 'Minimalist Creator Dispatch',
    category: 'Newsletters',
    description: 'Clean, distraction-free typography designed for high readability and reflection.',
    subject_default: 'Notes on focus, creativity, and momentum',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<p style="font-size:16px;line-height:1.8;">Good morning, {{first_name}}.</p>
<p style="font-size:16px;line-height:1.8;">This week I spent time thinking about how great products are often defined more by what is left out than what is added. Simplicity requires ferocious editing and deep empathy for the reader's attention.</p>
<blockquote style="border-left:3px solid #155dfc;padding-left:16px;margin:24px 0;font-style:italic;color:#334155;">
  "Perfection is achieved, not when there is nothing more to add, but when there is nothing left to take away."
</blockquote>
<p style="font-size:16px;line-height:1.8;">What is one non-essential element you can remove from your workflow this week?</p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 3. Promotional Offers
  {
    id: 'tmpl-promo-1',
    name: 'Bold Flash Sale Announcement',
    category: 'Promotional Offers',
    description: 'Eye-catching discount badge, urgency countdown, and prominent action button.',
    subject_default: '⚡ 48-Hour Flash Sale: Unlock 30% Off Everything',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<div style="text-align:center;padding:10px 0;">
  <span style="background:#fee2e2;color:#b91c1c;padding:6px 14px;border-radius:20px;font-weight:bold;font-size:12px;text-transform:uppercase;">Limited Time Only</span>
  <h1 style="font-size:32px;color:#071c44;margin:16px 0 8px;">Enjoy 30% Off Storewide</h1>
  <p style="color:#667895;max-width:440px;margin:auto;">Our biggest mid-season celebration is now live. Use code below at checkout.</p>
  <div style="background:#f8faff;border:2px dashed #155dfc;padding:14px 24px;border-radius:10px;display:inline-block;margin:24px 0;font-family:monospace;font-size:18px;font-weight:bold;color:#155dfc;">
    BLUEWAVE30
  </div>
  <div>
    <a href="https://example.com/shop" style="background:#155dfc;color:#fff;padding:14px 32px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block;">Shop the Sale &rarr;</a>
  </div>
  <p style="font-size:11px;color:#94a3b8;margin-top:20px;">Offer valid until midnight Sunday. Cannot be combined with prior purchases.</p>
</div>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-promo-2',
    name: 'VIP Member Early Access',
    category: 'Promotional Offers',
    description: 'Exclusive preview access banner for loyal and high-tier subscribers.',
    subject_default: 'Your private VIP preview is unlocked, {{first_name}} 💎',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Exclusive VIP Access Granted</h2>
<p>Hi {{first_name}}, because of your loyalty as a top member, we are opening our upcoming release to you 48 hours before the general public.</p>
<div style="background:#071c44;color:#ffffff;padding:24px;border-radius:12px;margin:24px 0;text-align:center;">
  <h3 style="color:#60a5fa;margin-top:0;">Reserved for {{first_name|VIP Partner}}</h3>
  <p style="color:#cbd5e1;font-size:14px;">Preview private stock, access exclusive configurations, and enjoy complimentary express delivery.</p>
  <a href="https://example.com/vip" style="background:#ffffff;color:#071c44;padding:12px 24px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block;margin-top:12px;">Enter VIP Suite &rarr;</a>
</div>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 4. Product Launches
  {
    id: 'tmpl-launch-1',
    name: 'Major Product Release & Feature Showcase',
    category: 'Product Launches',
    description: 'Header hero, problem-solution breakdown, screenshot card, and CTA.',
    subject_default: 'Say hello to the all-new Bluewave Studio ✨',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Meet the New Bluewave Experience</h2>
<p>Today marks our most significant platform evolution to date. We rebuilt our core engine from the ground up to give you unmatched speed, clarity, and control.</p>
<div style="background:linear-gradient(135deg,#071c44,#155dfc);color:#fff;padding:32px 24px;border-radius:14px;margin:24px 0;text-align:center;">
  <span style="font-size:36px;display:block;margin-bottom:8px;">✦</span>
  <h3 style="color:#ffffff;font-size:22px;margin:0 0 10px;">Visual Journeys 2.0</h3>
  <p style="color:#dbeafe;font-size:14px;max-width:400px;margin:auto;">Build branching automations, delay steps, and real-time triggers on an infinite responsive canvas.</p>
</div>
<p style="text-align:center;margin:28px 0;">
  <a href="https://example.com/features" style="background:#155dfc;color:#fff;padding:14px 28px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block;">Explore the New Capabilities &rarr;</a>
</p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-launch-2',
    name: 'Feature Spotlight: Drag & Drop Builder',
    category: 'Product Launches',
    description: 'Focused highlight on a single capability with comparison and tips.',
    subject_default: 'Spotlight: Design responsive emails in minutes 🎨',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Design Without Compromise</h2>
<p>Hello {{first_name}}, creating pixel-perfect emails should never require fighting with outdated HTML tables or mobile layout quirks.</p>
<p>Our drag-and-drop editor automatically writes standards-compliant, responsive markup tested across Apple Mail, Gmail, and Outlook.</p>
<ul>
  <li>Drag blocks directly onto the canvas</li>
  <li>Instant mobile vs desktop responsive preview</li>
  <li>One-click merge tag chip insertion</li>
  <li>AI-assisted copywriting helper</li>
</ul>
<p style="margin-top:24px;"><a href="https://example.com/editor-demo" style="background:#155dfc;color:#fff;padding:12px 24px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block;">Try the Editor Live &rarr;</a></p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 5. Ecommerce Announcements
  {
    id: 'tmpl-ecom-1',
    name: 'Curated Collection & Product Grid',
    category: 'Ecommerce Announcements',
    description: 'Two-column product showcase cards with pricing, descriptions, and checkout links.',
    subject_default: 'Handpicked favorites for {{first_name}} 🛍️',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Our Seasonal Curations</h2>
<p>Take a look at our most popular pieces this month, chosen specifically for your aesthetic.</p>
<table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin:24px 0;">
  <tr>
    <td width="48%" style="background:#f8faff;border:1px solid #e5ebf4;padding:16px;border-radius:10px;text-align:center;vertical-align:top;">
      <div style="height:100px;background:#e2e8f0;border-radius:6px;margin-bottom:12px;line-height:100px;color:#64748b;font-weight:bold;">Product Image</div>
      <strong style="color:#071c44;display:block;">Studio Canvas Bag</strong>
      <span style="color:#155dfc;font-weight:bold;display:block;margin:6px 0;">$89.00</span>
      <a href="https://example.com/p1" style="color:#155dfc;font-size:12px;font-weight:bold;text-decoration:none;">View Details &rarr;</a>
    </td>
    <td width="4%"></td>
    <td width="48%" style="background:#f8faff;border:1px solid #e5ebf4;padding:16px;border-radius:10px;text-align:center;vertical-align:top;">
      <div style="height:100px;background:#e2e8f0;border-radius:6px;margin-bottom:12px;line-height:100px;color:#64748b;font-weight:bold;">Product Image</div>
      <strong style="color:#071c44;display:block;">Ceramic Desk Vessel</strong>
      <span style="color:#155dfc;font-weight:bold;display:block;margin:6px 0;">$45.00</span>
      <a href="https://example.com/p2" style="color:#155dfc;font-size:12px;font-weight:bold;text-decoration:none;">View Details &rarr;</a>
    </td>
  </tr>
</table>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-ecom-2',
    name: 'Back in Stock Notification',
    category: 'Ecommerce Announcements',
    description: 'Urgent notice alerting customers that high-demand inventory has been replenished.',
    subject_default: 'Back in stock: Your saved item is available again',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>It's Back!</h2>
<p>Hi {{first_name}}, you asked us to let you know when this sold-out favorite returned. Fresh stock has just arrived at our warehouse.</p>
<div style="background:#f8faff;border:1px solid #e5ebf4;padding:20px;border-radius:12px;margin:20px 0;text-align:center;">
  <h3 style="margin:0 0 8px;color:#071c44;">Limited Inventory Restock</h3>
  <p style="color:#667895;font-size:13px;margin:0 0 16px;">Because demand is high, orders are filled on a first-come, first-served basis.</p>
  <a href="https://example.com/cart" style="background:#155dfc;color:#fff;padding:12px 24px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block;">Claim Yours Before It Sells Out &rarr;</a>
</div>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 6. Event Invitations
  {
    id: 'tmpl-event-1',
    name: 'Executive Webinar & Masterclass Invite',
    category: 'Event Invitations',
    description: 'Calendar details, speaker cards, topic agenda, and RSVP registration button.',
    subject_default: 'Live Masterclass: Scaling Deliverability in 2027 🎙️',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Join Our Live Masterclass</h2>
<p>Hello {{first_name}}, discover how leading SaaS engineering teams achieve 99%+ deliverability while managing millions of multi-tenant messages.</p>
<div style="background:#f8faff;border-left:4px solid #155dfc;padding:16px;margin:20px 0;">
  <p style="margin:0;font-weight:bold;color:#071c44;">Date: Thursday, Nov 12, 2026</p>
  <p style="margin:4px 0 0;color:#667895;">Time: 10:00 AM PST / 1:00 PM EST (60 minutes)</p>
  <p style="margin:4px 0 0;color:#667895;">Format: Interactive Zoom Webinar + Q&A</p>
</div>
<p style="text-align:center;margin:28px 0;">
  <a href="https://example.com/rsvp" style="background:#155dfc;color:#fff;padding:14px 28px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block;">Reserve Your Free Seat &rarr;</a>
</p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-event-2',
    name: 'Community Meetup & Social Mixer',
    category: 'Event Invitations',
    description: 'Casual networking event invite with venue directions and schedule.',
    subject_default: 'You are invited: Creators & Founders Mixer 🥂',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Let's Connect in Person</h2>
<p>Hi {{first_name}}, we are hosting an intimate gathering of founders, marketers, and product designers in San Francisco.</p>
<p>Come enjoy artisanal drinks, appetizers, and great conversations on building modern software.</p>
<p style="margin-top:20px;"><strong>Location:</strong> The Blue Room, 100 Market St, SF<br><strong>When:</strong> Friday, Nov 20, 6:00 PM – 9:00 PM</p>
<p style="margin-top:24px;"><a href="https://example.com/rsvp-mixer" style="background:#071c44;color:#fff;padding:12px 24px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block;">RSVP for You + Guest &rarr;</a></p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 7. Seasonal Campaigns
  {
    id: 'tmpl-season-1',
    name: 'Autumn Collection Preview',
    category: 'Seasonal Campaigns',
    description: 'Warm, cozy seasonal palette welcoming the arrival of autumn.',
    subject_default: 'Warm tones & fresh perspectives for Autumn 🍂',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Embrace the New Season</h2>
<p>As the weather cools and leaves change, our newest autumn catalog brings warmth, durability, and timeless style to your everyday routine.</p>
<p style="margin:20px 0;line-height:1.7;">From rich wool textiles to handcrafted leather goods, explore our latest seasonal additions crafted with sustainable materials.</p>
<p><a href="https://example.com/autumn" style="background:#155dfc;color:#fff;padding:12px 24px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block;">Browse the Autumn Catalog &rarr;</a></p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-season-2',
    name: 'Spring Renewal & Refresh',
    category: 'Seasonal Campaigns',
    description: 'Bright, energetic theme celebrating spring cleanups and new beginnings.',
    subject_default: 'Time for a fresh start: Spring release is here 🌸',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>A Breath of Fresh Air</h2>
<p>Hi {{first_name}}, spring is the ultimate season for renewal. Refresh your workspace, organize your workflows, and declutter what no longer serves your growth.</p>
<p>Check out our spring organization kits designed for focus and productivity.</p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 8. Holiday Promotions
  {
    id: 'tmpl-holiday-1',
    name: 'Black Friday / Cyber Week Mega Sale',
    category: 'Holiday Promotions',
    description: 'High-contrast urgency header, tiered discount tiers, and gift recommendations.',
    subject_default: '🖤 Black Friday Early Access: Up to 50% Off Inside',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<div style="text-align:center;">
  <h1 style="color:#071c44;font-size:32px;margin-bottom:8px;">BLACK FRIDAY DEALS</h1>
  <p style="color:#667895;font-size:15px;margin-top:0;">Our biggest event of the entire year starts now.</p>
  <div style="background:#071c44;color:#fff;padding:24px;border-radius:12px;margin:24px 0;">
    <h2 style="color:#60a5fa;margin:0 0 10px;">Save 40% On All Annual Plans</h2>
    <p style="color:#cbd5e1;margin:0 0 16px;">Lock in our lowest rate forever. Includes unlimited automations and priority sending.</p>
    <a href="https://example.com/black-friday" style="background:#155dfc;color:#fff;padding:14px 28px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block;">Claim 40% Off Now &rarr;</a>
  </div>
</div>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-holiday-2',
    name: 'Holiday Gift Guide & Warm Wishes',
    category: 'Holiday Promotions',
    description: 'Celebratory holiday letter with shipping cutoff deadlines and curated gifts.',
    subject_default: 'Warm holiday wishes & our 2026 gift guide 🎁',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Happy Holidays from All of Us</h2>
<p>Dear {{first_name}},</p>
<p>As the year comes to a close, we want to express our gratitude for your continued partnership. Wishing you and your loved ones peaceful, joyful holidays.</p>
<p>Looking for a last-minute thoughtful gift? Browse our holiday gift cards and instant delivery bundles.</p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 9. Company Updates
  {
    id: 'tmpl-company-1',
    name: 'Quarterly Town Hall & Product Roadmap',
    category: 'Company Updates',
    description: 'Transparent milestone recap, metric progress, and roadmap vision.',
    subject_default: 'Our Q4 Roadmap & Strategic Update',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Looking Ahead: Our Q4 Vision</h2>
<p>Hello {{first_name}}, transparency is central to our company culture. Here is a recap of what we achieved last quarter and what we are shipping next.</p>
<div style="background:#f8faff;border:1px solid #e5ebf4;padding:16px;border-radius:10px;margin:20px 0;">
  <strong style="color:#071c44;display:block;margin-bottom:6px;">Milestones Reached:</strong>
  <ul style="margin:0;padding-left:20px;color:#667895;">
    <li>Delivered over 12 million compliant emails with 99.8% uptime</li>
    <li>Introduced visual multi-branch customer journeys</li>
    <li>Added dedicated IP support for high-volume senders</li>
  </ul>
</div>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-company-2',
    name: 'Company Milestone: 10,000 Workspaces',
    category: 'Company Updates',
    description: 'Community milestone celebration thanking users for their trust.',
    subject_default: 'We just passed 10,000 workspaces — thank you! 🎉',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>10,000 Strong, Thanks to You</h2>
<p>Hi {{first_name}}, this morning Bluewave officially crossed 10,000 active workspaces. We could not have built this without your ideas, suggestions, and partnership.</p>
<p>To celebrate, we are unlocking 3 months of complimentary AI copywriting for every member of our community.</p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 10. Thank You Emails
  {
    id: 'tmpl-thanks-1',
    name: 'Purchase Confirmation & Appreciation',
    category: 'Thank You Emails',
    description: 'Post-purchase thank you note with order overview and customer care link.',
    subject_default: 'Thank you for your order, {{first_name}}! 💙',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Thank You for Your Order</h2>
<p>Hi {{first_name}}, your order has been received and is now being lovingly prepared by our fulfillment team.</p>
<div style="background:#f8faff;border:1px solid #e5ebf4;padding:16px;border-radius:10px;margin:20px 0;">
  <p style="margin:0;font-weight:bold;color:#071c44;">Order Status: Confirmed & Packing</p>
  <p style="margin:6px 0 0;color:#667895;">Tracking information will be emailed as soon as your package leaves our facility.</p>
</div>
<p>Have questions? Reply directly to this confirmation email anytime.</p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-thanks-2',
    name: 'Anniversary & Loyalty Milestone',
    category: 'Thank You Emails',
    description: 'Celebrating 1 year together with a complimentary loyalty reward gift.',
    subject_default: 'Happy 1 Year Anniversary with Bluewave! 🎂',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Celebrating 1 Year Together</h2>
<p>Dear {{first_name}}, exactly 365 days ago, you created your Bluewave workspace. Time flies when you are building great things!</p>
<p>As a gesture of our appreciation, we have credited your account with 10,000 bonus message credits for your next broadcast.</p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 11. Re-engagement
  {
    id: 'tmpl-reengage-1',
    name: 'We Miss You / Stay in Touch',
    category: 'Re-engagement',
    description: 'Gentle check-in asking inactive subscribers if they still want updates.',
    subject_default: 'Still want to hear from us, {{first_name}}? 🤔',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Are We Still a Good Fit?</h2>
<p>Hello {{first_name}}, we noticed you haven't opened our emails lately. We know inboxes get crowded, and the last thing we want to do is send messages you don't find valuable.</p>
<p>If you'd like to keep receiving our best articles and updates, click below:</p>
<p style="text-align:center;margin:24px 0;">
  <a href="https://example.com/keep-subscribed" style="background:#155dfc;color:#fff;padding:12px 24px;border-radius:8px;font-weight:bold;text-decoration:none;display:inline-block;">Yes, Keep Me Subscribed &rarr;</a>
</p>
<p style="font-size:12px;color:#64748b;">If not, no worries at all — you can <a href="{{unsubscribe_url}}" style="color:#ef4444;">unsubscribe here</a> with no hard feelings.</p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-reengage-2',
    name: 'Survey & Feedback Inquiry',
    category: 'Re-engagement',
    description: 'One-click satisfaction survey to learn how to better serve subscribers.',
    subject_default: 'Quick question for you, {{first_name}}',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>How Can We Improve?</h2>
<p>Hi {{first_name}}, our goal is to deliver insights that genuinely help you grow. Could you spare 30 seconds to tell us how we are doing?</p>
<div style="text-align:center;margin:24px 0;">
  <a href="https://example.com/survey?rating=great" style="background:#dcfce7;color:#15803d;padding:10px 16px;border-radius:8px;font-weight:bold;text-decoration:none;margin:0 4px;">😍 Loving it</a>
  <a href="https://example.com/survey?rating=ok" style="background:#fef9c3;color:#854d0e;padding:10px 16px;border-radius:8px;font-weight:bold;text-decoration:none;margin:0 4px;">🙂 It's okay</a>
  <a href="https://example.com/survey?rating=improve" style="background:#fee2e2;color:#b91c1c;padding:10px 16px;border-radius:8px;font-weight:bold;text-decoration:none;margin:0 4px;">🙁 Needs work</a>
</div>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },

  // 12. Transactional Templates
  {
    id: 'tmpl-transact-1',
    name: 'Security Alert: New Sign-In Detected',
    category: 'Transactional Templates',
    description: 'Clean security notice with IP, browser, and immediate password reset link.',
    subject_default: 'Security notice: New sign-in detected on your workspace',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>New Login to Bluewave</h2>
<p>Hello {{first_name}}, we noticed a new sign-in to your workspace from an unrecognized browser.</p>
<div style="background:#f8faff;border:1px solid #e5ebf4;padding:16px;border-radius:10px;margin:20px 0;font-size:13px;">
  <div><strong>Device:</strong> Chrome on Windows</div>
  <div><strong>IP Address:</strong> 198.51.100.42</div>
  <div><strong>Time:</strong> Today at 2:15 PM UTC</div>
</div>
<p>If this was you, you can safely ignore this notification. If you did not authorize this login, please reset your password immediately:</p>
<p><a href="https://example.com/reset-password" style="background:#ef4444;color:#fff;padding:10px 20px;border-radius:6px;font-weight:bold;text-decoration:none;display:inline-block;">Secure My Account &rarr;</a></p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'tmpl-transact-2',
    name: 'Monthly Billing Invoice & Receipt',
    category: 'Transactional Templates',
    description: 'Itemized invoice receipt with PDF download link and payment method card.',
    subject_default: 'Receipt for your Bluewave Studio subscription #INV-2026-88',
    is_system: true,
    structure_json: { blocks: [] },
    html_content: `<h2>Your Monthly Receipt</h2>
<p>Hi {{first_name}}, thank you for your payment. Your receipt for Invoice #INV-2026-88 is available below.</p>
<table width="100%" style="border-collapse:collapse;margin:20px 0;font-size:13px;">
  <tr style="border-bottom:1px solid #e5ebf4;text-align:left;">
    <th style="padding:8px 0;color:#64748b;">Description</th>
    <th style="padding:8px 0;text-align:right;color:#64748b;">Amount</th>
  </tr>
  <tr style="border-bottom:1px solid #e5ebf4;">
    <td style="padding:10px 0;color:#071c44;"><strong>Bluewave Studio Plan</strong> (50,000 sends/mo)</td>
    <td style="padding:10px 0;text-align:right;color:#071c44;font-weight:bold;">$149.00</td>
  </tr>
</table>
<p><a href="https://example.com/invoices/download" style="color:#155dfc;font-weight:bold;text-decoration:underline;">Download PDF Invoice &rarr;</a></p>`,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
  },
];

export function getTemplateBlocks(template: {
  id?: string;
  name?: string;
  category?: string;
  description?: string;
  structure_json?: any;
  html_content?: string;
  html?: string;
}): EmailBlock[] {
  if (
    template?.structure_json?.blocks &&
    Array.isArray(template.structure_json.blocks) &&
    template.structure_json.blocks.length > 0
  ) {
    return template.structure_json.blocks;
  }

  if (template?.id === 'tmpl-promo-bluewave-exclusive') {
    return BLUEWAVE_PROMO_BLOCKS;
  }

  const name = template?.name || 'Email Template';
  const category = template?.category || 'General';
  const desc = template?.description || 'Custom responsive email layout';

  // Category-specific hero photos & descriptions
  let imageUrl = 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1100&auto=format&fit=crop&q=80';
  let imageAlt = 'Marketing & Growth Overview';
  let imageCaption = 'Click photo to swap or edit caption text directly';

  const catLower = category.toLowerCase();
  if (catLower.includes('welcome')) {
    imageUrl = 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1100&auto=format&fit=crop&q=80';
    imageAlt = 'Welcome to Bluewave';
    imageCaption = 'Welcome aboard! Let us help you achieve your communication goals.';
  } else if (catLower.includes('news')) {
    imageUrl = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=1100&auto=format&fit=crop&q=80';
    imageAlt = 'Weekly Insights Desk';
    imageCaption = 'Curated news, analysis, and strategic insights for modern teams.';
  } else if (catLower.includes('product') || catLower.includes('launch')) {
    imageUrl = 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1100&auto=format&fit=crop&q=80';
    imageAlt = 'Product Announcement';
    imageCaption = 'Introducing our newest breakthrough features & product updates.';
  } else if (catLower.includes('e-com') || catLower.includes('cart')) {
    imageUrl = 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?w=1100&auto=format&fit=crop&q=80';
    imageAlt = 'Featured Products';
    imageCaption = 'Handpicked essentials and exclusive collections just for you.';
  } else if (catLower.includes('event') || catLower.includes('webinar')) {
    imageUrl = 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=1100&auto=format&fit=crop&q=80';
    imageAlt = 'Live Event';
    imageCaption = 'Join our upcoming live masterclass with industry experts.';
  } else if (catLower.includes('season') || catLower.includes('holiday')) {
    imageUrl = 'https://images.unsplash.com/photo-1512389142860-9c449e58a543?w=1100&auto=format&fit=crop&q=80';
    imageAlt = 'Special Celebration';
    imageCaption = 'Wishing you joyful moments and celebrating our community.';
  }

  return [
    {
      id: 'b-brand-logo',
      type: 'logo',
      content: { text: 'bluewave.', subtitle: category.toUpperCase() },
      style: { backgroundColor: '#0b2f86', textColor: '#ffffff', alignment: 'center', paddingTop: 24, paddingBottom: 24 },
    },
    {
      id: 'b-headline',
      type: 'heading',
      content: { text: name, level: 'h1' },
      style: { textColor: '#102e71', fontSize: 28, alignment: 'center', paddingTop: 24, paddingBottom: 12 },
    },
    {
      id: 'b-hero-pic',
      type: 'image',
      content: {
        imageUrl,
        altText: imageAlt,
        text: imageCaption,
        buttonUrl: 'https://bluewavw.vercel.app',
      },
      style: { alignment: 'center', borderRadius: 12, paddingTop: 8, paddingBottom: 20 },
    },
    {
      id: 'b-body-text',
      type: 'text',
      content: {
        text: `${desc}\n\nWe designed this responsive layout so your message looks stunning on both mobile and desktop screens. Click any text to customize it in real time, or click the photo to swap with one of our high-resolution presets.`,
      },
      style: { textColor: '#506584', fontSize: 15, alignment: 'left', paddingTop: 8, paddingBottom: 20 },
    },
    {
      id: 'b-primary-action',
      type: 'button',
      content: {
        buttonText: 'Learn More & Explore →',
        buttonUrl: 'https://bluewavw.vercel.app',
      },
      style: { backgroundColor: '#0b2f86', textColor: '#ffffff', alignment: 'center', borderRadius: 8, fontSize: 16, paddingTop: 12, paddingBottom: 28 },
    },
    {
      id: 'b-footer-notes',
      type: 'footer',
      content: {
        text: 'bluewave.\nSmart Marketing & High-Converting Email Campaigns\n100 Market Street, San Francisco, CA 94105\n© 2026 Bluewave. All rights reserved.',
      },
      style: { backgroundColor: '#0b2f86', textColor: '#dce8ff', alignment: 'center', paddingTop: 28, paddingBottom: 28 },
    },
  ];
}
