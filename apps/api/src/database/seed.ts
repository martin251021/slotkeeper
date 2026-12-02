import { resetDemoData } from '../demo/demo-data.js';
import dataSource from './data-source.js';

await dataSource.initialize();
try {
  const user = await resetDemoData(dataSource);
  console.log(`Demo data ready: /u/${user.slug} (${user.email})`);
} finally {
  await dataSource.destroy();
}
