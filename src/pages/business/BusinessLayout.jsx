import { useAuth } from '../../context/AuthContext';
import PortalShell from '../portal/PortalShell';
import { useSupportUnread } from '../support/supportMeta';

const NAV = [
  {
    heading: 'Hiring',
    items: [
      { to: '/business/dashboard', label: 'Overview', icon: 'grid' },
      { to: '/assistant', label: 'AI Assistant', icon: 'sparkle', tag: 'New' },
      { to: '/business/requirements', label: 'My Requirements', icon: 'file' },
      { to: '/business/proposals', label: 'Proposals & Bids', icon: 'inbox' },
      { to: '/business/messages', label: 'Messages', icon: 'chat' },
      { to: '/business/engagements', label: 'Hired Professionals', icon: 'handshake' },
    ],
  },
  {
    heading: 'Account',
    items: [
      { to: '/notifications', label: 'Alerts', icon: 'bell', badge: 'unread' },
      { to: '/membership', label: 'Membership & Billing', icon: 'card' },
      { to: '/business/profile', label: 'My Profile', icon: 'user' },
      { to: '/settings', label: 'Settings', icon: 'gear' },
      { to: '/support', label: 'Help & Support', icon: 'help', badge: 'support' },
    ],
  },
];

const TITLES = {
  '/business/dashboard': 'Overview',
  '/business/requirements': 'My Requirements',
  '/business/messages': 'Messages',
  '/business/proposals': 'Proposals & Bids',
  '/business/engagements': 'Hired Professionals',
  '/business/profile': 'My Profile',
  '/post-requirement': 'Post a Requirement',
  '/notifications': 'Alerts',
  '/membership': 'Membership & Billing',
  '/settings': 'Settings',
  '/support': 'Help & Support',
  '/assistant': 'AI Assistant',
};

export default function BusinessLayout({ children }) {
  const { user } = useAuth();
  const rating = Number(user?.rating_avg ?? 3).toFixed(1);
  const supportUnread = useSupportUnread(Boolean(user));

  return (
    <PortalShell
      ariaLabel="Business portal navigation"
      workspaceLabel="Hiring workspace"
      nav={NAV}
      titles={TITLES}
      fallbackTitle="Business Portal"
      profilePath="/business/profile"
      meTitle={user?.company_name || user?.full_name || 'My Business'}
      meSub={`★ ${rating} · @${user?.username || 'user'}`}
      primaryAction={{ to: '/post-requirement', label: 'Post a Requirement', icon: 'plus' }}
      switchTo={{
        mode: 'professional',
        path: '/professional/dashboard',
        label: 'Switch to Work mode',
        hint: 'Find work as a professional',
      }}
      loginPath="/login/business"
      badges={{ support: supportUnread }}
      userSub="Business house"
      topbarStats={[
        { label: 'Rating', value: `★ ${rating}`, icon: 'star', to: '/business/profile', hint: 'Your rating from professionals' },
        {
          label: 'Trust score',
          value: `${user?.trust_score?.total ?? 0}/${user?.trust_score?.max ?? 60}`,
          icon: 'shield',
          to: '/business/profile',
          hint: 'Complete your profile to raise your trust score',
        },
      ]}
    >
      {children}
    </PortalShell>
  );
}
