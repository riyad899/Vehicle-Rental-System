import { Pool } from 'pg';
import config from './index';

const pool = new Pool({
  connectionString: config.database_url,
  ssl: {
    rejectUnauthorized: false,
  },
});

export default pool;
