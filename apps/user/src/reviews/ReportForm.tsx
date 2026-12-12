import { useRef, useState, type FormEvent } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Button, TextField } from '@dauphine-ey/ui';
import { api } from '../api/api';
import { ApiError } from '../api/errors';
import { ErrorNotice } from '../app/feedback';
import { useFocusFirstError } from '../app/useFocusFirstError';
import { AccountGate } from '../session/AccountGate';
import { texts } from '../texts';

const t = texts.report;

interface ReportFormProps {
  placeId: string;
  reviewId: string;
  onDone: () => void;
  onCancel: () => void;
}

/** A review stays visible after a report: an admin decides (D-34). */
export function ReportForm({ placeId, reviewId, onDone, onCancel }: ReportFormProps) {
  // Here, above the login, so that an expired session does not lose it.
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<{ reason?: string }>({});
  const form = useRef<HTMLFormElement>(null);
  useFocusFirstError(form, errors);
  const report = useMutation({ mutationFn: () => api.reportReview(placeId, reviewId, reason), onSuccess: onDone });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (report.isPending) return;
    const problem = !reason.trim() ? t.reasonMissing : reason.length > 500 ? t.reasonTooLong : undefined;
    setErrors(problem ? { reason: problem } : {});
    if (!problem) report.mutate();
  };
  const tooMany = report.error instanceof ApiError && report.error.code === 'too_many_requests';

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-canvas p-4">
      <AccountGate reason={t.needsAccount} expiredReason={t.kept} headingLevel={4}>
        <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-4">
          <TextField
            label={t.reason} description={t.reasonHelp} multiline rows={3} isRequired validationBehavior="aria"
            value={reason} onChange={setReason} errorMessage={errors.reason}
          />
          <ErrorNotice error={tooMany ? t.tooMany : report.error} />
          <Button type="submit" className="self-start" isPending={report.isPending}>{t.submit}</Button>
        </form>
      </AccountGate>
      <Button variant="secondary" className="self-start" onPress={onCancel}>{t.cancel}</Button>
    </div>
  );
}
