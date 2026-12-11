import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, libsqlClient } from './client.js';
import { topics } from './schema/index.js';

const DEFAULT_TOPICS = [
  { name: 'Hàng ngày', slug: 'hang-ngay', description: 'Từ vựng giao tiếp và sinh hoạt hàng ngày' },
  { name: 'Gia đình', slug: 'gia-dinh', description: 'Các thành viên và mối quan hệ gia đình' },
  { name: 'Ăn uống', slug: 'an-uong', description: 'Đồ ăn, thức uống và nhà hàng' },
  { name: 'Công việc', slug: 'cong-viec', description: 'Nghề nghiệp và môi trường làm việc cơ bản' },
  { name: 'Du lịch', slug: 'du-lich', description: 'Di chuyển, khách sạn và hỏi đường' },
  { name: 'Mua sắm', slug: 'mua-sam', description: 'Cửa hàng, giá cả và thanh toán' },
];

export async function seedDefaultTopics(targetDb = db) {
  const now = Date.now();
  for (const topic of DEFAULT_TOPICS) {
    await targetDb
      .insert(topics)
      .values({ ...topic, createdAt: now })
      .onConflictDoNothing({ target: topics.slug });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    await seedDefaultTopics(db);
    console.log('Default topics seeded successfully.');
  } catch (error) {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  } finally {
    libsqlClient.close();
  }
}
