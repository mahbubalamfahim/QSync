import { QSyncLoading } from '@/components/shared/QSyncLoading';

export default function VerifyOtpLoading() {
  return (
    <QSyncLoading
      message="Sending verification code..."
      className="flex min-h-[240px] w-full items-center justify-center rounded-xl bg-surface px-4 py-8"
    />
  );
}