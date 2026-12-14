import { knowledge_source_type } from "@prisma/client";
import prisma from "../../../prisma";

export interface RetrievedCourseChunk {
  id: string;
  lessonId: string;
  lessonTitle: string;
  chapterTitle: string;
  resourceId: string | null;
  sourceType: knowledge_source_type;
  sourceTitle: string;
  fileUrl: string | null;
  chunkIndex: number;
  content: string;
  pageNumber: number | null;
  startSeconds: number | null;
  endSeconds: number | null;
  similarity: number;
  keywordMatched: boolean;
  rrfScore: number;
}

export interface HybridSearchOptions {
  limit?: number;
  candidatePoolSize?: number;
  minSimilarity?: number;
  rrfK?: number;
}

interface RawHybridSearchRow {
  id: string;
  lesson_id: string;
  lesson_title: string;
  chapter_title: string;
  resource_id: string | null;
  source_type: knowledge_source_type;
  source_title: string;
  file_url: string | null;
  chunk_index: number;
  content: string;
  page_number: number | null;
  start_seconds: number | null;
  end_seconds: number | null;
  similarity: number | string;
  keyword_rank: number | bigint | string | null;
  rrf_score: number | string;
}

const DEFAULT_LIMIT = 6;
const DEFAULT_CANDIDATE_POOL = 20;
const DEFAULT_MIN_SIMILARITY = 0.22;
const DEFAULT_RRF_K = 60;

const SUMMARY_INTENT_REGEX =
  /(tóm tắt|nội dung chính|nói về gì|giới thiệu|tổng quan|summarize|summary|main topic|overview|what is .* about)/i;

function formatVectorLiteral(vector: number[]): string {
  return `[${vector.join(",")}]`;
}

/**
 * Tạo chuỗi tsquery dạng OR ('token1' | 'token2' | ...) từ các từ có nghĩa (>= 2 ký tự)
 * để tránh lỗi plainto_tsquery bắt buộc tất cả từ (kể cả stopword) phải cùng xuất hiện.
 */
function buildOrTsQuery(rawQuery: string): string {
  const tokens = rawQuery
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s_-]/gu, " ")
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2)
    .slice(0, 12);

  if (tokens.length === 0) return "";
  return Array.from(new Set(tokens)).join(" | ");
}

export class HybridSearchService {
  /**
   * Tìm các bài học trong khóa có tiêu đề được nhắc trực tiếp trong câu hỏi của học viên
   */
  private async findMentionedLessonIds(
    courseId: string,
    rawQuery: string,
  ): Promise<string[]> {
    const normalizedQuery = rawQuery.toLowerCase().replace(/\s+/g, " ").trim();
    if (!normalizedQuery) return [];

    const lessons = await prisma.lessons.findMany({
      where: {
        chapters: { course_id: courseId },
      },
      select: { id: true, title: true },
    });

    const matchedIds: string[] = [];
    for (const lesson of lessons) {
      const normalizedTitle = lesson.title
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();
      if (normalizedTitle.length >= 3 && normalizedQuery.includes(normalizedTitle)) {
        matchedIds.push(lesson.id);
      }
    }
    return matchedIds;
  }

  /**
   * Lấy các chunks trực tiếp trong các bài học được nhắc tên (ưu tiên theo độ tương đồng hoặc theo thứ tự chunk nếu hỏi tóm tắt)
   */
  private async fetchChunksForMentionedLessons(
    lessonIds: string[],
    vectorLiteral: string,
    isSummaryIntent: boolean,
    limit: number,
  ): Promise<RetrievedCourseChunk[]> {
    if (lessonIds.length === 0) return [];

    const rows = isSummaryIntent
      ? await prisma.$queryRaw<RawHybridSearchRow[]>`
          SELECT
            c.id,
            c.lesson_id,
            l.title AS lesson_title,
            ch.title AS chapter_title,
            c.resource_id,
            c.source_type,
            c.source_title,
            r.file_url,
            c.chunk_index,
            c.content,
            c.page_number,
            c.start_seconds,
            c.end_seconds,
            (1 - (c.embedding <=> ${vectorLiteral}::vector))::float8 AS similarity,
            1::bigint AS keyword_rank,
            1.0::float8 AS rrf_score
          FROM "lesson_knowledge_chunks" c
          INNER JOIN "lessons" l ON l.id = c.lesson_id
          INNER JOIN "chapters" ch ON ch.id = l.chapter_id
          LEFT JOIN "lesson_resources" r ON r.id = c.resource_id
          WHERE c.lesson_id = ANY(${lessonIds}::uuid[])
            AND c.embedding IS NOT NULL
            AND (c.resource_id IS NULL OR r.include_in_ai = true)
          ORDER BY c.chunk_index ASC
          LIMIT ${limit}
        `
      : await prisma.$queryRaw<RawHybridSearchRow[]>`
          SELECT
            c.id,
            c.lesson_id,
            l.title AS lesson_title,
            ch.title AS chapter_title,
            c.resource_id,
            c.source_type,
            c.source_title,
            r.file_url,
            c.chunk_index,
            c.content,
            c.page_number,
            c.start_seconds,
            c.end_seconds,
            (1 - (c.embedding <=> ${vectorLiteral}::vector))::float8 AS similarity,
            1::bigint AS keyword_rank,
            (1 - (c.embedding <=> ${vectorLiteral}::vector))::float8 AS rrf_score
          FROM "lesson_knowledge_chunks" c
          INNER JOIN "lessons" l ON l.id = c.lesson_id
          INNER JOIN "chapters" ch ON ch.id = l.chapter_id
          LEFT JOIN "lesson_resources" r ON r.id = c.resource_id
          WHERE c.lesson_id = ANY(${lessonIds}::uuid[])
            AND c.embedding IS NOT NULL
            AND (c.resource_id IS NULL OR r.include_in_ai = true)
          ORDER BY c.embedding <=> ${vectorLiteral}::vector
          LIMIT ${limit}
        `;

    return rows.map((row) => ({
      id: row.id,
      lessonId: row.lesson_id,
      lessonTitle: row.lesson_title,
      chapterTitle: row.chapter_title,
      resourceId: row.resource_id,
      sourceType: row.source_type,
      sourceTitle: row.source_title,
      fileUrl: row.file_url,
      chunkIndex: Number(row.chunk_index),
      content: row.content,
      pageNumber: row.page_number !== null ? Number(row.page_number) : null,
      startSeconds:
        row.start_seconds !== null ? Number(row.start_seconds) : null,
      endSeconds: row.end_seconds !== null ? Number(row.end_seconds) : null,
      similarity: Number(row.similarity) || 0,
      keywordMatched: true,
      rrfScore: Number(row.rrf_score) || 0,
    }));
  }

  /**
   * Tìm kiếm lai (Hybrid Search) trong phạm vi 1 khóa học (course_id):
   * - Nếu học viên nhắc đích danh tên bài học -> ưu tiên tìm trực tiếp trong bài học đó
   * - Semantic Search: pgvector Cosine Distance (<=>)
   * - Keyword Search: PostgreSQL Full-Text Search (search_tsv + lesson_title + source_title)
   * - Trộn thứ hạng bằng Reciprocal Rank Fusion (RRF, k = 60)
   */
  async searchCourseChunks(
    courseId: string,
    queryVector: number[],
    rawQuery: string,
    options: HybridSearchOptions = {},
  ): Promise<RetrievedCourseChunk[]> {
    if (!queryVector.length) {
      return [];
    }

    const limit = options.limit ?? DEFAULT_LIMIT;
    const candidatePoolSize =
      options.candidatePoolSize ?? DEFAULT_CANDIDATE_POOL;
    const minSimilarity = options.minSimilarity ?? DEFAULT_MIN_SIMILARITY;
    const rrfK = options.rrfK ?? DEFAULT_RRF_K;

    const vectorLiteral = formatVectorLiteral(queryVector);
    const sanitizedQuery = rawQuery.trim();
    const isSummaryIntent = SUMMARY_INTENT_REGEX.test(sanitizedQuery);

    // 1. Ưu tiên nếu câu hỏi nhắc trực tiếp tên một bài học trong khóa
    const mentionedLessonIds = await this.findMentionedLessonIds(
      courseId,
      sanitizedQuery,
    );
    if (mentionedLessonIds.length > 0) {
      const directChunks = await this.fetchChunksForMentionedLessons(
        mentionedLessonIds,
        vectorLiteral,
        isSummaryIntent,
        limit,
      );
      if (directChunks.length > 0) {
        return directChunks;
      }
    }

    // 2. Hybrid Search trên toàn bộ khóa học
    const orTsQuery = buildOrTsQuery(sanitizedQuery);

    const rows = await prisma.$queryRaw<RawHybridSearchRow[]>`
      WITH scoped_chunks AS (
        SELECT
          c.id,
          c.lesson_id,
          l.title AS lesson_title,
          ch.title AS chapter_title,
          c.resource_id,
          c.source_type,
          c.source_title,
          r.file_url,
          c.chunk_index,
          c.content,
          c.page_number,
          c.start_seconds,
          c.end_seconds,
          c.embedding,
          (
            c.search_tsv ||
            to_tsvector('simple', coalesce(l.title, '') || ' ' || coalesce(c.source_title, ''))
          ) AS combined_tsv
        FROM "lesson_knowledge_chunks" c
        INNER JOIN "lessons" l ON l.id = c.lesson_id
        INNER JOIN "chapters" ch ON ch.id = l.chapter_id
        LEFT JOIN "lesson_resources" r ON r.id = c.resource_id
        WHERE ch.course_id = ${courseId}::uuid
          AND c.embedding IS NOT NULL
          AND (c.resource_id IS NULL OR r.include_in_ai = true)
      ),
      semantic_search AS (
        SELECT
          id,
          ROW_NUMBER() OVER (ORDER BY embedding <=> ${vectorLiteral}::vector) AS rank
        FROM scoped_chunks
        ORDER BY embedding <=> ${vectorLiteral}::vector
        LIMIT ${candidatePoolSize}
      ),
      keyword_search AS (
        SELECT
          id,
          ROW_NUMBER() OVER (
            ORDER BY ts_rank_cd(combined_tsv, to_tsquery('simple', ${orTsQuery})) DESC
          ) AS rank
        FROM scoped_chunks
        WHERE ${orTsQuery} <> ''
          AND combined_tsv @@ to_tsquery('simple', ${orTsQuery})
        LIMIT ${candidatePoolSize}
      )
      SELECT
        sc.id,
        sc.lesson_id,
        sc.lesson_title,
        sc.chapter_title,
        sc.resource_id,
        sc.source_type,
        sc.source_title,
        sc.file_url,
        sc.chunk_index,
        sc.content,
        sc.page_number,
        sc.start_seconds,
        sc.end_seconds,
        (1 - (sc.embedding <=> ${vectorLiteral}::vector))::float8 AS similarity,
        k.rank AS keyword_rank,
        (
          COALESCE(1.0 / (${rrfK} + s.rank), 0.0) +
          COALESCE(1.0 / (${rrfK} + k.rank), 0.0)
        )::float8 AS rrf_score
      FROM scoped_chunks sc
      LEFT JOIN semantic_search s ON sc.id = s.id
      LEFT JOIN keyword_search k ON sc.id = k.id
      WHERE s.id IS NOT NULL OR k.id IS NOT NULL
      ORDER BY rrf_score DESC, similarity DESC
      LIMIT ${limit * 2}
    `;

    const filtered: RetrievedCourseChunk[] = [];

    for (const row of rows) {
      const similarity = Number(row.similarity) || 0;
      const keywordMatched = row.keyword_rank !== null;

      if (!isSummaryIntent && similarity < minSimilarity && !keywordMatched) {
        continue;
      }

      filtered.push({
        id: row.id,
        lessonId: row.lesson_id,
        lessonTitle: row.lesson_title,
        chapterTitle: row.chapter_title,
        resourceId: row.resource_id,
        sourceType: row.source_type,
        sourceTitle: row.source_title,
        fileUrl: row.file_url,
        chunkIndex: Number(row.chunk_index),
        content: row.content,
        pageNumber: row.page_number !== null ? Number(row.page_number) : null,
        startSeconds:
          row.start_seconds !== null ? Number(row.start_seconds) : null,
        endSeconds: row.end_seconds !== null ? Number(row.end_seconds) : null,
        similarity,
        keywordMatched,
        rrfScore: Number(row.rrf_score) || 0,
      });

      if (filtered.length >= limit) {
        break;
      }
    }

    return filtered;
  }
}

export const hybridSearchService = new HybridSearchService();
