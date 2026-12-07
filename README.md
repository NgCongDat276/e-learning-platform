# Online Course Management System (LMS)

Hệ thống quản lý khóa học trực tuyến (Graduation Thesis) gồm **Backend** (Node.js, Express, TypeScript, Prisma, PostgreSQL, Socket.IO) và **Frontend** (React, Vite, TypeScript, Ant Design).

---

## 1. Yêu cầu môi trường (Prerequisites)

- **Node.js**: v22 trở lên (khuyến nghị Node 22 LTS)
- **npm**: đi kèm Node.js
- **PostgreSQL**: v16 (có thể chạy qua **Docker Desktop** bằng file `docker-compose.yml` có sẵn hoặc cài PostgreSQL trực tiếp trên máy)
- **Git**

---

## 2. Cấu trúc thư mục

```text
Graduation_thesis/
├── backend/              # API Server (Express + Prisma + Socket.IO)
├── frontend/             # Web Client (React + Vite + Ant Design)
├── docker-compose.yml    # Cấu hình Docker cho PostgreSQL & Backend
└── README.md
```

---

## 3. Hướng dẫn chạy ứng dụng ở môi trường Local

### Bước 1: Khởi động PostgreSQL Database

**Cách 1: Dùng Docker (khuyên dùng, nhanh nhất)**

Tại thư mục gốc `Graduation_thesis/`, chạy lệnh chỉ bật container database:

```bash
docker compose up -d db
```

Thông tin DB mặc định trong `docker-compose.yml`:
- Host: `localhost` | Port: `5432`
- User: `postgres` | Password: `postgres`
- Database: `lms_db`

**Cách 2: Dùng PostgreSQL cài sẵn trên máy**

Tạo một database tên `lms_db` trên PostgreSQL local (port `5432`) và cập nhật chuỗi kết nối `DATABASE_URL` tương ứng ở Bước 2.

---

### Bước 2: Cài đặt & chạy Backend

Mở terminal tại thư mục `backend/`:

```bash
cd backend
npm install
```

Tạo file `.env` trong thư mục `backend/` với nội dung mẫu:

```env
NODE_ENV=development
PORT=5000
FRONTEND_URL=http://localhost:5173

# PostgreSQL
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/lms_db?schema=public"

# JWT
JWT_ACCESS_SECRET=your_access_secret_key
JWT_REFRESH_SECRET=your_refresh_secret_key
JWT_ACCESS_EXPIRES_IN=1h
JWT_REFRESH_EXPIRES_IN=7d

# Cloudflare R2 (tùy chọn - cần nếu test upload video/tài liệu)
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=elearning-platform-storage
R2_PUBLIC_URL=

# PayOS (tùy chọn - cần nếu test thanh toán khóa học)
PAYOS_CLIENT_ID=
PAYOS_API_KEY=
PAYOS_CHECKSUM_KEY=
```

Khởi tạo Prisma Client và đồng bộ schema lên database:

```bash
npm run prisma:generate
npx prisma db push
```

*(Tùy chọn)* Seed dữ liệu cấu hình thanh toán mặc định:

```bash
npx tsx prisma/seed-payment-settings.ts
```

Chạy Backend ở chế độ development:

```bash
npm run dev
```

Sau khi chạy thành công, backend sẽ hoạt động tại:
- API Server: `http://localhost:5000`
- Health Check: `http://localhost:5000/health`
- Swagger API Docs: `http://localhost:5000/api-docs`

---

### Bước 3: Cài đặt & chạy Frontend

Mở một terminal mới tại thư mục `frontend/`:

```bash
cd frontend
npm install
```

Tạo file `.env` trong thư mục `frontend/` (mặc định nếu không tạo, app vẫn trỏ về `http://localhost:5000`):

```env
VITE_API_URL=http://localhost:5000
```

Chạy Frontend ở chế độ development:

```bash
npm run dev
```

Truy cập ứng dụng tại: `http://localhost:5173`

---

## 4. Các lệnh hữu ích khác

### Backend (`backend/`)
- `npm run dev`: Chạy dev server với `tsx watch`
- `npm run build`: Biên dịch TypeScript ra thư mục `dist/`
- `npm run start`: Chạy bản build production (`node dist/index.js`)
- `npm run prisma:generate`: Tạo lại Prisma Client sau khi sửa `schema.prisma`
- `npx prisma studio`: Mở giao diện web xem/chỉnh sửa dữ liệu PostgreSQL

### Frontend (`frontend/`)
- `npm run dev`: Chạy Vite dev server
- `npm run build`: Kiểm tra TypeScript và build production
- `npm run lint`: Kiểm tra lỗi ESLint
- `npm run preview`: Xem trước bản build production

---

## 5. Xử lý lỗi thường gặp khi chạy Local

- **Lỗi kết nối Database (`Can't reach database server at localhost:5432`)**: Kiểm tra lại container `course_db` đã chạy chưa (`docker ps`) hoặc service PostgreSQL local đã bật chưa, và kiểm tra đúng username/password/port trong `backend/.env`.
- **Lỗi thiếu bảng trong DB**: Chạy lại `npx prisma db push` và `npm run prisma:generate` trong thư mục `backend/`.
- **Lỗi xung đột cổng (Port already in use)**: Đảm bảo cổng `5000` (Backend), `5173` (Frontend) và `5432` (PostgreSQL) chưa bị ứng dụng khác chiếm dụng.
