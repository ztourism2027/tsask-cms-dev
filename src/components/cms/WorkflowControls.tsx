import { useState } from 'react';
import { Archive, CalendarClock, CheckCircle2, RotateCcw, Send, Undo2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { statusBadgeClass, statusLabel } from '../../config/site';
import type { ContentStatus } from '../../types/cms';

interface WorkflowControlsProps {
  status: ContentStatus;
  reviewNote?: string | null;
  scheduledPublishAt?: string | null;
  authorId?: string;
  allowAdminDirectPublish?: boolean;
  busy?: boolean;
  onTransition: (action: string, note?: string, scheduledPublishAt?: string) => Promise<void>;
}

export function WorkflowControls({
  status,
  reviewNote,
  scheduledPublishAt,
  authorId,
  allowAdminDirectPublish,
  busy,
  onTransition,
}: WorkflowControlsProps) {
  const { user, capabilities } = useAuth();
  const [note, setNote] = useState('');
  const [scheduleInput, setScheduleInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  if (!user || !capabilities) return null;

  const isOwner = authorId ? authorId === user.id : true;
  const canSubmit =
    capabilities.canSubmitReview &&
    ((status === 'draft' && (user.role !== 'author' || isOwner)) ||
      (status === 'archived' && ['administrator', 'editor'].includes(user.role)));
  const canApprove = capabilities.canApproveOrReject && status === 'in_review';
  const canReject = capabilities.canApproveOrReject && ['in_review', 'approved'].includes(status);
  const canPublish =
    capabilities.canPublishOrSchedule &&
    (['approved', 'scheduled'].includes(status) ||
      (allowAdminDirectPublish && ['draft', 'in_review', 'archived'].includes(status)));
  const canUnpublish = capabilities.canUnpublishOrArchive && ['published', 'scheduled', 'approved', 'in_review'].includes(status);
  const canArchive = capabilities.canUnpublishOrArchive && status !== 'archived';

  const runAction = async (action: string) => {
    setLocalError(null);
    if (action === 'reject' && note.trim().length < 4) {
      setLocalError('Please enter a review note (at least 4 characters) explaining why this item is returned to draft.');
      return;
    }
    if (action === 'schedule' && !scheduleInput) {
      setLocalError('Please choose a future date and time for scheduled publication.');
      return;
    }
    await onTransition(action, note.trim() || undefined, scheduleInput ? new Date(scheduleInput).toISOString() : undefined);
    setNote('');
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 dark:border-[#273E54] dark:bg-[#132232]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Workflow Status
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className={`inline-block rounded-md px-2.5 py-0.5 text-xs font-bold ${statusBadgeClass(status)}`}>
              {statusLabel(status)}
            </span>
            {scheduledPublishAt && status === 'scheduled' && (
              <span className="text-xs text-indigo-700 dark:text-indigo-300">
                Scheduled for {new Date(scheduledPublishAt).toLocaleString()}
              </span>
            )}
          </div>
        </div>
      </div>

      {reviewNote && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>Review Note:</strong> {reviewNote}
        </div>
      )}

      {localError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">
          {localError}
        </div>
      )}

      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Optional workflow / review note (required when returning to draft)..."
        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
      />

      <div className="flex flex-wrap gap-2">
        {canSubmit && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction('submit_review')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#00558C] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#003457] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Submit for Review
          </button>
        )}

        {canApprove && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction('approve')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#046A38] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#03552d] disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approve
          </button>
        )}

        {canReject && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction('reject')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-50 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Return to Draft
          </button>
        )}

        {canPublish && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction('publish')}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Publish Live
          </button>
        )}

        {canUnpublish && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction('unpublish')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#273E54] dark:text-slate-200"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Unpublish
          </button>
        )}

        {canArchive && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction('archive')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-[#273E54] dark:text-slate-200"
          >
            <Archive className="h-3.5 w-3.5" />
            Archive
          </button>
        )}
      </div>

      {canPublish && (
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2 dark:border-[#273E54]">
          <input
            type="datetime-local"
            value={scheduleInput}
            onChange={(e) => setScheduleInput(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs dark:border-[#273E54] dark:bg-[#0D1824] dark:text-white"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => void runAction('schedule')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200"
          >
            <CalendarClock className="h-3.5 w-3.5" />
            Schedule Publish
          </button>
        </div>
      )}
    </div>
  );
}
