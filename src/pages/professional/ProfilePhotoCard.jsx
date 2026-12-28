import { useState } from 'react';
import { authApi, uploadDocument } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Avatar } from '../business/portalUi';
import { errorText } from './proData';

const STATUS_META = {
  approved: { label: 'Active', tone: 'green' },
  rejected: { label: 'Restricted — upload a real photo', tone: 'red' },
  pending: { label: 'Active', tone: 'green' },
};

/**
 * Reusable profile photo uploader for the Service Provider dashboard and profile page.
 * Uploads to private storage and triggers AI screening (no visiting cards or logos allowed).
 */
export default function ProfilePhotoCard({ compact = false }) {
  const { user, refreshUser } = useAuth();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null); // { tone: 'success'|'error'|'warn', text }

  const statusMeta = STATUS_META[user?.profile_photo_status] || { label: 'No photo yet', tone: 'grey' };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png'].includes(file.type)) {
      setFeedback({ tone: 'error', text: 'Only JPG and PNG portrait photos are allowed.' });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ tone: 'error', text: 'Photo is too large. Maximum size is 5 MB.' });
      return;
    }

    setBusy(true);
    setFeedback(null);
    try {
      const up = await uploadDocument(file, 'avatars');
      const res = await authApi.updateProfilePhoto(up.filePath);
      await refreshUser();
      const modStatus = res.moderation?.status || res.user?.profile_photo_status;
      setFeedback({
        tone: modStatus === 'approved' ? 'success' : modStatus === 'rejected' ? 'error' : 'warn',
        text: res.message,
      });
    } catch (err) {
      setFeedback({ tone: 'error', text: errorText(err, 'Could not upload profile photo. Please try again.') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`pp-photo-card ${compact ? 'is-compact' : ''}`}>
      <div className="pp-photo-row">
        <Avatar user={user} size={compact ? 56 : 72} />
        <div className="pp-photo-body">
          <div className="pp-photo-head">
            <strong>Profile photo</strong>
            <span className={`bp-pill bp-pill-${statusMeta.tone}`}>{statusMeta.label}</span>
          </div>
          <p className="pp-photo-hint">
            No visiting cards or logos allowed. Photos go live immediately after AI check (no admin approval needed).
          </p>
          {user?.profile_photo_status === 'rejected' && user?.profile_photo_remarks && (
            <p className="pp-photo-reason" role="alert">
              {user.profile_photo_remarks}
            </p>
          )}
          <div className="pp-photo-actions">
            <label className={`pp-photo-upload-btn ${busy ? 'is-busy' : ''}`}>
              <input type="file" accept="image/jpeg,image/png" onChange={handleFile} disabled={busy} />
              {busy ? 'Checking with AI…' : user?.profile_photo_path ? 'Change photo' : 'Upload photo'}
            </label>
            <span className="bp-muted bp-small">JPG or PNG, max 5 MB</span>
          </div>
        </div>
      </div>
      {feedback && (
        <div className={`rp-alert rp-alert-${feedback.tone === 'warn' ? 'warn' : feedback.tone} pp-photo-alert`} role="status">
          <span>{feedback.text}</span>
        </div>
      )}
    </div>
  );
}
