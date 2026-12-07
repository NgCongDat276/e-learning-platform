import React, { useEffect } from 'react';
import { App } from 'antd';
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
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);

export const RealtimeListener: React.FC = () => {
  const { socket } = useSocket();
  const { notification } = App.useApp();

  useEffect(() => {
    if (!socket) return;

    const handleNewSale = (payload: LecturerNewSalePayload) => {
      notification.success({
        title: 'Có đơn mua khóa học mới!',
        description: `Bạn nhận được ${formatVnd(payload.lecturerNetAmount)} từ khóa học "${payload.courseTitle}" (Đơn hàng #${payload.orderCode}).`,
        placement: 'topRight',
        duration: 6,
      });
    };

    socket.on('lecturer:new_sale', handleNewSale);
    return () => {
      socket.off('lecturer:new_sale', handleNewSale);
    };
  }, [socket, notification]);

  return null;
};
