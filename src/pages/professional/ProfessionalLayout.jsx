import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { NavIcon } from '../business/portalUi';
import PortalShell from '../portal/PortalShell';
import KycRejectedPrompt from './KycRejectedPrompt';
import { ACTIVE_PROJECT, isNewOpportunity, isPremium, useProData } from './proData';
import { useSupportUnread } from '../support/supportMeta';
import './ProPortal.css';

const NAV = [
  {
    heading: 'Service provider',
    items: [
      { to: '/professional/dashboard', label: 'Dashboard', icon: 'grid' },
      { to: '/assistant', label: 'AI Assistant', icon: 'sparkle', tag: 'New' },
      { to: '/professional/opportunities', label: 'Opportunities', icon: 'briefcase', badge: 'opportunities' },
      { to: '/professional/bids', label: 'My Bids', icon: 'gavel' },
      { to: '/professional/projects', label: 'Active Projects', icon: 'folder', badge: 'projects' },
      { to: '/professional/messages', label: 'Messages', icon: 'chat' },
    ],
  },
  {
    heading: 'My practice',
    items: [
      { to: '/professional/profile', label: 'My Profile', icon: 'user' },
      { to: '/professional/services', label: 'My Services & Skills', icon: 'layers' },
      { to: '/professional/earnings', label: 'Earnings & Invoices', icon: 'wallet' },
      { to: '/professional/reviews', label: 'Reviews & Ratings', icon: 'star' },
      { to: '/professional/saved', label: 'Saved Requirements', icon: 'bookmark', badge: 'saved' },
      { to: '/professional/reports', label: 'Reports & Insights', icon: 'chart' },
    ],
  },
  {
    heading: 'Account',
    items: [
      { to: '/membership', label: 'Membership & Billing', icon: 'card' },
      { to: '/settings', label: 'Settings', icon: 'gear' },
      { to: '/support', label: 'Help & Support', icon: 'help', badge: 'support' },
      { to: '/professional/help', label: 'FAQs', icon: 'chat' },
    ],
  },
];

const TITLES = {
  '/professional/dashboard': 'Dashboard',
  '/professional/opportunities': 'Opportunities',
  '/professional/bids': 'My Bids',
  '/professional/projects': 'Active Projects',
  '/professional/messages': 'Messages',
  '/professional/profile': 'My Profile',
  '/professional/services': 'My Services & Skills',
  '/professional/earnings': 'Earnings & Invoices',
  '/professional/reviews': 'Reviews & Ratings',
  '/professional/saved': 'Saved Requirements',
  '/professional/reports': 'Reports & Insights',
  '/professional/help': 'FAQs',
  '/support': 'Help & Support',
  '/assistant': 'AI Assistant',
  '/notifications': 'Alerts',
  '/membership': 'Membership & Billing',
  '/settings': 'Settings',
};

export default function ProfessionalLayout({ children }) {
  const { user } = useAuth();
  const { matches, assignments, billing, profile, saved } = useProData(['matches', 'assignments', 'billing', 'profile', 'saved']);
  const premium = isPremium(billing);
  const rating = Number(user?.rating_avg ?? 3).toFixed(1);

  const supportUnread = useSupportUnread(Boolean(user));
  const badges = {
    support: supportUnread,
    opportunities: matches.filter(isNewOpportunity).length,
    projects: assignments.filter((a) => ACTIVE_PROJECT.includes(a.status)).length,
    saved: saved.length,
  };

  const promo = premium ? null : (
    <div className="pp-side-promo">
      <span className="pp-side-promo-title">
        <NavIcon name="crown" size={18} /> Go Premium
      </span>
      <p>Priority matching boost, unlimited bids and a verified Premium badge.</p>
      <Link to="/membership" className="pp-side-promo-btn">
        View plans
      </Link>
    </div>
  );

  const upgrade = premium ? null : (
    <Link to="/membership" className="pp-upgrade-btn" aria-label="Upgrade to Premium">
      <NavIcon name="crown" size={17} />
      <span>Upgrade to Premium</span>
    </Link>
  );

  return (
    <PortalShell
      ariaLabel="Service provider navigation"
      workspaceLabel="Service provider"
      nav={NAV}
      titles={TITLES}
      fallbackTitle="Service Provider"
      profilePath="/professional/profile"
      meTitle={user?.full_name || 'My Practice'}
      meSub={`★ ${rating} · ${profile?.qualification || `@${user?.username || 'user'}`}`}
      userSub="Service provider"
      sidebarPromo={promo}
      topbarExtra={upgrade}
      topbarStats={[
        { label: 'Rating', value: `★ ${rating}`, icon: 'star', to: '/professional/reviews', hint: 'Your rating from clients' },
        { label: 'Plan', value: premium ? 'Premium' : 'Free', icon: 'crown', to: '/membership', hint: 'Membership & Billing' },
      ]}
      badges={badges}
      switchTo={{
        mode: 'business',
        path: '/business/dashboard',
        label: 'Switch to Hire mode',
        hint: 'Post a requirement as a business',
      }}
      loginPath="/login/professional"
      dense
    >
      {children}
      <KycRejectedPrompt
        userId={user?.id}
        status={profile?.kyc_status ?? user?.profile?.kyc_status}
        remarks={profile?.kyc_remarks ?? user?.profile?.kyc_remarks}
      />
    </PortalShell>
  );
}
