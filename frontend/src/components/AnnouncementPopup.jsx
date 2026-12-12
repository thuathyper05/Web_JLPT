import React, { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import api from '../services/api';

const base = '/announcement-popups';

function isPermanentlyHidden(key) {
  try { return localStorage.getItem(key) === '1'; }
  catch { return false; }
}

export default function AnnouncementPopup() {
  const { user, authModalOpen, activeTab, aiModal } = useApp();
  const [announcement, setAnnouncement] = useState(null);
  const dialog = useRef(null);
  const previousFocus = useRef(null);
  const sessionDismissals = useRef(new Set());
  const member = user?.id ? String(user.id) : 'guest';
  const blocked = authModalOpen || aiModal?.isOpen || activeTab === 'mock_exam';

  useEffect(() => {
    if (blocked) return;
    const abort = new AbortController();
    let currentImage;
    let expiry;
    let deferred;
    let loading = false;

    async function refresh() {
      if (loading || document.hidden) return;
      if (document.querySelector('.game-shell-entry, [role="dialog"][aria-modal="true"]:not(.announcement-popup)')) {
        clearTimeout(deferred);
        deferred = setTimeout(refresh, 3000);
        return;
      }
      loading = true;
      try {
        const response = await api.get(base, { signal: abort.signal });
        if (abort.signal.aborted) return;
        const next = response.data.items.find(item => {
          const key = 'jlpt.popup.hide.' + member + '.' + item.id;
          return !sessionDismissals.current.has(key) && !isPermanentlyHidden(key);
        });
        if (!next || next.id !== currentImage?.id) {
          if (currentImage) URL.revokeObjectURL(currentImage.url);
          currentImage = undefined;
          setAnnouncement(null);
          clearTimeout(expiry);
        }
        if (!next || currentImage) return;
        const image = await api.get(base + '/' + next.id + '/image', { signal: abort.signal, responseType: 'blob' });
        if (abort.signal.aborted) return;
        currentImage = { id: next.id, url: URL.createObjectURL(image.data) };
        setAnnouncement({ ...next, member, url: currentImage.url });
        expiry = setTimeout(() => setAnnouncement(null), Math.min(2147483647, Math.max(0, Date.parse(next.endsAt) - Date.now())));
      } catch {
        // The learning page remains usable when a campaign is removed or offline.
      } finally {
        loading = false;
      }
    }

    const start = setTimeout(refresh, 1100);
    const timer = setInterval(refresh, 20000 + Math.floor(Math.random() * 5000));
    document.addEventListener('visibilitychange', refresh);
    return () => {
      abort.abort();
      clearTimeout(start);
      clearTimeout(deferred);
      clearTimeout(expiry);
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
      if (currentImage) URL.revokeObjectURL(currentImage.url);
      setAnnouncement(null);
    };
  }, [member, blocked]);

  useEffect(() => {
    const panel = dialog.current;
    if (!panel || !announcement || blocked || announcement.member !== member) return;
    previousFocus.current = document.activeElement;
    panel.showModal();
    return () => {
      if (panel.open) panel.close();
      previousFocus.current?.focus?.({ preventScroll: true });
    };
  }, [announcement, blocked, member]);

  function close(permanent = false) {
    const key = 'jlpt.popup.hide.' + member + '.' + announcement.id;
    sessionDismissals.current.add(key);
    if (permanent) {
      try { localStorage.setItem(key, '1'); } catch {}
      if (member !== 'guest') api.post(base + '/' + announcement.id + '/dismiss').catch(() => {});
    }
    setAnnouncement(null);
  }

  if (!announcement || blocked || announcement.member !== member) return null;
  return <dialog
    ref={dialog}
    className="announcement-popup"
    aria-label="Thông báo"
    onCancel={event => { event.preventDefault(); close(); }}
  >
    <div className="relative p-2.5 sm:p-3">
      <img src={announcement.url} alt={announcement.alt} className="mx-auto block max-w-full rounded-lg object-contain" />
      <button type="button" aria-label="Đóng thông báo" autoFocus onClick={() => close()}
        className="absolute right-3 top-3 inline-grid min-h-11 min-w-11 place-items-center rounded-full border border-rose-100 bg-white text-rose-800 shadow-sm">
        <X size={20} aria-hidden="true" />
      </button>
    </div>
    <div className="flex justify-center px-3 pb-2">
      <button type="button" className="min-h-11 rounded-lg px-3 text-sm font-semibold text-rose-800 hover:bg-rose-50" onClick={() => close(true)}>
        Không hiển thị lại
      </button>
    </div>
  </dialog>;
}
