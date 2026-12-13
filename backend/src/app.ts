import express, { Express, Request, Response, NextFunction } from "express";
import cors from "cors";
import swaggerUi from "swagger-ui-express";
import swaggerJsdoc from "swagger-jsdoc";
import prisma from "./prisma";
import authRoutes from "./modules/auth/auth.routes";
import usersRoutes from "./modules/users/users.routes";
import coursesRoutes from "./modules/courses/courses.routes";
import lecturerRequestsRoutes from "./modules/lecturer-requests/lecturer-requests.routes";
import uploadRoutes from "./modules/upload/upload.routes";
import chaptersRoutes from "./modules/chapters/chapters.routes";
import lessonsRoutes from "./modules/lessons/lessons.routes";
import enrollmentsRoutes from "./modules/enrollments/enrollments.routes";
import quizzesRoutes from "./modules/quizzes/quizzes.routes";
import commentsRoutes from "./modules/comments/comments.routes";
import adminStatsRoutes from "./modules/admin-stats/admin-stats.routes";
import paymentsRoutes from "./modules/payments/payments.routes";
import revenueRoutes from "./modules/revenue/revenue.routes";
import notificationsRoutes from "./modules/notifications/notifications.routes";
import lessonResourcesRoutes from "./modules/lesson-resources/lesson-resources.routes";
import aiTutorRoutes from "./modules/ai-tutor/ai-tutor.routes";
// Import các tiện ích và middleware từ common
import { envConfig, getAllowedOrigins } from "./config/env.config";
import { NotFoundError } from "./common/errors/app-error";
import { errorHandler } from "./common/middlewares/error-handler";
import { sendSuccess } from "./common/utils/api-response";

const app: Express = express();
const allowedOrigins = getAllowedOrigins();

app.set("trust proxy", 1);

// Middlewares cơ bản
app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Swagger setup
const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Online Course Management API",
      version: "1.0.0",
      description: "API Documentation for Graduation Thesis LMS Project",
    },
    servers: [
      {
        url: "/",
        description:
          envConfig.NODE_ENV === "production"
            ? "Production Server"
            : "Development Server",
      },
    ],
  },
  apis: ["./src/routes/*.ts"],
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Health check endpoint (Dùng kiểm tra trạng thái server & database)
app.get("/health", async (req: Request, res: Response) => {
  try {
    const userCount = await prisma.users.count();

    return sendSuccess(
      res,
      { totalUser: userCount },
      "Backend server Node 22 & PostgreSQL connected successfully!",
    );
  } catch (error) {
    res.status(500).json({
      status: "error",
      message: "Backend server Node 22 & PostgreSQL connection failed!",
      timestamp: new Date().toISOString(),
    });
  }
});

// ⚠️ XỬ LÝ ROUTE KHÔNG TỒN TẠI (404 NOT FOUND) (đặt sau tất cả route khác)

app.use("/auth", authRoutes);
app.use("/users", usersRoutes);
app.use("/courses", coursesRoutes);
app.use("/lecturer-requests", lecturerRequestsRoutes);
app.use("/upload", uploadRoutes);
app.use("/chapters", chaptersRoutes);
app.use("/lessons", lessonsRoutes);
app.use("/enrollments", enrollmentsRoutes);
app.use("/quizzes", quizzesRoutes);
app.use("/comments", commentsRoutes);
app.use("/admin/stats", adminStatsRoutes);
app.use("/payments", paymentsRoutes);
app.use("/revenue", revenueRoutes);
app.use("/notifications", notificationsRoutes);
app.use("/lesson-resources", lessonResourcesRoutes);
app.use("/ai-tutor", aiTutorRoutes);

app.use((req: Request, res: Response, next: NextFunction) => {
  next(
    new NotFoundError(
      `Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}`,
    ),
  );
});

// 💥 GLOBAL ERROR HANDLER (đặt ở cuối)
app.use(errorHandler);

export default app;
