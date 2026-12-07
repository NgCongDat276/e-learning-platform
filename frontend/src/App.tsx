import { BrowserRouter } from 'react-router-dom';
import { ConfigProvider, Empty, App as AntdApp } from 'antd';
import viVN from 'antd/locale/vi_VN';
import enUS from 'antd/locale/en_US';
import { useTranslation } from 'react-i18next';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AppRoutes } from './routes/AppRoutes';
import { getThemeConfig } from './theme/themeConfig';
import { useThemeMode } from './theme/useThemeMode';
import { EmptyState } from './components/EmptyState';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { RealtimeListener } from './components/RealtimeListener';
import './i18n';

// Khởi tạo QueryClient cho toàn bộ ứng dụng
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false, // Tránh tự gọi lại API khi chuyển tab
      retry: 1,                    // Thử lại 1 lần nếu mạng lỗi
    },
  },
});

function App() {
  const { i18n } = useTranslation();
  const { mode } = useThemeMode();

  return (
    <QueryClientProvider client={queryClient}>
      <ConfigProvider
        theme={getThemeConfig(mode)}
        locale={i18n.language === 'en' ? enUS : viVN}
        renderEmpty={(name) => (name === 'Table' ? <EmptyState style={{ padding: '16px 0' }} /> : <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />)}
      >
        <AntdApp>
          <BrowserRouter>
            <AuthProvider>
              <SocketProvider>
                <RealtimeListener />
                <AppRoutes />
              </SocketProvider>
            </AuthProvider>
          </BrowserRouter>
        </AntdApp>
      </ConfigProvider>
    </QueryClientProvider>
  );
}

export default App;
