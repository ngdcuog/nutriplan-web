import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Clock3, XCircle } from 'lucide-react';
import { apiClient } from '../api/client';
import { EntitlementsResponse } from '../api/types';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { LoadingState, PageHeader } from '../components/ui/FeedbackStates';

export const PaymentResultPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [entitlements, setEntitlements] = useState<EntitlementsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const status = (searchParams.get('status') || 'pending').toLowerCase();
  const provider = searchParams.get('provider') || 'payos';
  const orderCode = searchParams.get('orderCode');
  const success = status === 'success';
  const cancelled = status === 'cancelled' || searchParams.get('cancel') === 'true';
  const pending = !success && !cancelled;

  useEffect(() => {
    const load = async () => {
      try {
        setEntitlements(await apiClient.getMyEntitlements());
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const title = useMemo(() => {
    if (success) return 'Thanh toán thành công';
    if (cancelled) return 'Thanh toán đã hủy';
    return 'Đang chờ xác nhận thanh toán';
  }, [cancelled, success]);

  const description = useMemo(() => {
    if (success || entitlements?.hasPremium) {
      return 'Premium đã được kích hoạt sau khi hệ thống xác nhận giao dịch.';
    }
    if (cancelled) {
      return 'Bạn đã hủy thanh toán. Có thể quay lại trang Premium để tạo giao dịch mới.';
    }
    return 'Nếu bạn đã chuyển khoản, hệ thống sẽ tự kích hoạt Premium khi payOS gửi webhook xác nhận.';
  }, [cancelled, entitlements?.hasPremium, success]);

  if (loading) return <LoadingState message="Đang kiểm tra trạng thái thanh toán..." />;

  const effectiveSuccess = success || Boolean(entitlements?.hasPremium);

  return (
    <div className="payment-result-page">
      <PageHeader
        eyebrow="Payment"
        title={title}
        description={description}
      />

      <Card className={`payment-result-card ${effectiveSuccess ? 'is-success' : cancelled ? 'is-failed' : ''}`}>
        {effectiveSuccess ? <CheckCircle2 size={42} /> : pending ? <Clock3 size={42} /> : <XCircle size={42} />}
        <div>
          <h2>{effectiveSuccess ? 'NutriPlan Premium đã sẵn sàng' : pending ? 'Đang chờ payOS xác nhận' : 'Chưa thể kích hoạt Premium'}</h2>
          {orderCode ? <p>Mã đơn: {orderCode}</p> : null}
          <p>Cổng thanh toán: <strong>{provider}</strong></p>
          <p>Trạng thái tài khoản: <strong>{entitlements?.hasPremium ? 'Premium' : 'Free'}</strong></p>
        </div>
        <div className="payment-result-card__actions">
          <Link to="/pricing">
            <Button variant="outline">Xem gói Premium</Button>
          </Link>
          <Link to="/today">
            <Button variant="primary">Về Hôm nay</Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};
