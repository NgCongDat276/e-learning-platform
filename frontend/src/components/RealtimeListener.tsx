import React, { useEffect } from 'react';
import { App } from 'antd';
import { useTranslation } from 'react-i18next';
import { getNumberLocale } from '../i18n';
import { useSocket } from '../context/useSocket';

interface LecturerNewSalePayload {
  orderCode: number;
  courseId: string;
  courseTitle: string;
  buyerId: string;
  grossAmount: number;
  lecturerNetAmount: number;
  paidAt: string;
}

const formatVnd = (amount: number): string =>
  new Intl.NumberFormat(getNumberLocale(), { style: 'currency', currency: 'VND' }).format(amount);

export const RealtimeListener: React.FC = () => {
  const { socket } = useSocket();
  const { notification } = App.useApp();
  const { t } = useTranslation('layout');

  useEffect(() => {
    if (!socket) return;

    const handleNewSale = (payload: LecturerNewSalePayload) => {
      notification.success({
        title: t('realtime.newSaleTitle'),
        description: t('realtime.newSaleDescription', {
          amount: formatVnd(payload.lecturerNetAmount),
          courseTitle: payload.courseTitle,
          orderCode: payload.orderCode,
        }),
        placement: 'topRight',
        duration: 6,
      });
    };

    socket.on('lecturer:new_sale', handleNewSale);
    return () => {
      socket.off('lecturer:new_sale', handleNewSale);
    };
  }, [socket, notification, t]);

  return null;
};
