/** Routes, labels and starter questions for the dashboard AI assistant. */

const q = (params) => {
  const s = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  return s ? `?${s}` : '';
};

// Every action opens a page where the user reviews and confirms; nothing is changed from the chat.
const ACTIONS = {
  dashboard: { label: 'Open overview', to: (a, role) => `/${role}/dashboard` },
  post_requirement: {
    label: (a) => (a.text ? 'Post this requirement' : 'Post a requirement'),
    to: (a) => `/post-requirement${q({ q: a.text })}`,
  },
  requirements: { label: 'Open My Requirements', to: () => '/business/requirements' },
  proposals: { label: 'Compare proposals', to: () => '/business/proposals' },
  engagements: { label: 'Open Hired Professionals', to: () => '/business/engagements' },
  company_profile: { label: 'Edit company profile', to: () => '/business/profile' },
  opportunities: { label: 'Browse opportunities', to: () => '/professional/opportunities' },
  saved: { label: 'Open saved requirements', to: () => '/professional/saved' },
  bids: { label: 'Open My Bids', to: () => '/professional/bids' },
  projects: { label: 'Open active projects', to: () => '/professional/projects' },
  messages: { label: 'Open messages', to: () => '/professional/messages' },
  profile: { label: 'Open profile & KYC', to: () => '/professional/profile' },
  services: { label: 'Edit services & skills', to: () => '/professional/services' },
  earnings: { label: 'Open earnings', to: () => '/professional/earnings' },
  reviews: { label: 'Open reviews', to: () => '/professional/reviews' },
  reports: { label: 'Open reports', to: () => '/professional/reports' },
  faqs: { label: 'Read the FAQs', to: () => '/professional/help' },
  raise_ticket: {
    label: (a) => (a.subject || a.message ? 'Review & raise this ticket' : 'Raise a support ticket'),
    to: (a) => `/support${q({ new: '1', subject: a.subject, message: a.message, category: a.category })}`,
  },
  support: { label: 'Open Help & Support', to: () => '/support' },
  settings: { label: 'Open settings', to: () => '/settings' },
  membership: { label: 'Membership & billing', to: () => '/membership' },
  notifications: { label: 'Open alerts', to: () => '/notifications' },
};

/** { label, to } for an action from the assistant, or null for an unknown one. */
export function resolveAction(action, role) {
  const def = ACTIONS[action?.id];
  if (!def) return null;
  const label = typeof def.label === 'function' ? def.label(action) : def.label;
  return { label, to: def.to(action, role) };
}

export const STARTERS = {
  business: [
    { icon: 'file', text: 'What’s the status of my requirements?' },
    { icon: 'inbox', text: 'Compare the proposals I’ve received and tell me which looks best' },
    { icon: 'plus', text: 'Help me post a requirement for GST return filing' },
    { icon: 'shield', text: 'How can I raise my trust score?' },
    { icon: 'handshake', text: 'Which engagements need my action?' },
    { icon: 'help', text: 'I have a payment problem, raise a support ticket for me' },
  ],
  professional: [
    { icon: 'briefcase', text: 'Which open opportunities fit me best?' },
    { icon: 'gavel', text: 'How are my bids doing?' },
    { icon: 'user', text: 'What’s my KYC status and what’s missing from my profile?' },
    { icon: 'chat', text: 'Write a cover note for my top matched opportunity' },
    { icon: 'star', text: 'How do I get more reviews and a better rating?' },
    { icon: 'help', text: 'My bid isn’t showing, raise a support ticket for me' },
  ],
};

const MAX_SAVED = 40;
const storeKey = (user) => `rightpro_assistant:${user?.id || 'me'}:${user?.role || 'user'}`;

export function loadConversation(user) {
  try {
    const saved = JSON.parse(localStorage.getItem(storeKey(user)) || '[]');
    return Array.isArray(saved)
      ? saved.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content)
      : [];
  } catch {
    return [];
  }
}

export function saveConversation(user, messages) {
  try {
    const clean = messages
      .filter((m) => m.content && !m.streaming && !m.failed)
      .slice(-MAX_SAVED)
      .map(({ role, content, actions }) => ({ role, content, ...(actions?.length && { actions }) }));
    if (clean.length) localStorage.setItem(storeKey(user), JSON.stringify(clean));
    else localStorage.removeItem(storeKey(user));
  } catch {
    /* storage full or blocked: the chat still works for this visit */
  }
}

/** Splits a plain-text reply into paragraphs and bullet lists. */
export function toBlocks(text) {
  const blocks = [];
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\*\*|__|^#+\s*/g, '').trim();
    const bullet = line.match(/^(?:[-•*]|\d+[.)])\s+(.*)$/);
    if (bullet) {
      const last = blocks[blocks.length - 1];
      if (last?.type === 'list') last.items.push(bullet[1]);
      else blocks.push({ type: 'list', items: [bullet[1]] });
    } else if (line) {
      blocks.push({ type: 'p', text: line });
    }
  }
  return blocks;
}
