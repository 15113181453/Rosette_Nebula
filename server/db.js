/**
 * 数据库封装模块 - SQLite 持久化层
 *
 * 使用 sql.js（纯 JavaScript 实现，无需原生编译）
 *
 * 功能：
 * 1. 自动检测并创建数据库文件
 * 2. 自动初始化表结构（settings, memories）
 * 3. 提供 CRUD 操作接口
 */

import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// 数据库文件路径
const DB_PATH = path.join(__dirname, 'database.sqlite');

// 数据库实例（延迟初始化）
let db = null;
let SQL = null;

/**
 * 初始化 sql.js 并加载/创建数据库
 */
async function initSqlJsDatabase() {
  // 初始化 sql.js
  SQL = await initSqlJs();

  // 检查数据库文件是否存在
  if (fs.existsSync(DB_PATH)) {
    // 加载现有数据库
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
    console.log('[DB] 已加载现有数据库');
  } else {
    // 创建新数据库
    db = new SQL.Database();
    console.log('[DB] 已创建新数据库');
  }

  // 初始化表结构
  initTables();

  return db;
}

/**
 * 保存数据库到文件
 */
function saveDatabase() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

/**
 * 初始化数据库表结构
 */
function initTables() {
  // settings 表：存储全局配置
  db.run(`
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      title TEXT DEFAULT '我们的回忆',
      bg_music TEXT DEFAULT '',
      total_steps INTEGER DEFAULT 5,
      final_message TEXT DEFAULT '感谢你陪我走过这段旅程',
      nebula_rotation_x REAL DEFAULT 0,
      nebula_rotation_y REAL DEFAULT 0,
      nebula_rotation_z REAL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 数据库迁移：检查并添加新列（兼容旧数据库）
  migrateDatabase();

  // memories 表：存储回忆数据
  db.run(`
    CREATE TABLE IF NOT EXISTS memories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      step_order INTEGER NOT NULL,
      image_data TEXT DEFAULT '',
      description TEXT DEFAULT '',
      layout_type TEXT DEFAULT 'center',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // 创建索引优化查询
  db.run(`
    CREATE INDEX IF NOT EXISTS idx_memories_step_order ON memories(step_order)
  `);

  // 确保 settings 表有默认记录
  const result = db.exec('SELECT COUNT(*) as count FROM settings');
  const count = result.length > 0 ? result[0].values[0][0] : 0;

  if (count === 0) {
    db.run(`
      INSERT INTO settings (id, title, bg_music, total_steps, final_message, nebula_rotation_x, nebula_rotation_y, nebula_rotation_z)
      VALUES (1, '我们的回忆', '', 5, '感谢你陪我走过这段旅程', 0, 0, 0)
    `);
  }

  // 保存到文件
  saveDatabase();
  console.log('[DB] 数据库表结构初始化完成');
}

/**
 * 数据库迁移：检查并添加缺失的列
 */
function migrateDatabase() {
  // 获取 settings 表的列信息
  const tableInfo = db.exec('PRAGMA table_info(settings)');
  if (!tableInfo || tableInfo.length === 0) return;

  const columns = tableInfo[0].values.map(row => row[1]); // 列名在索引 1

  // 需要添加的新列
  const newColumns = [
    { name: 'nebula_rotation_x', type: 'REAL', default: 0 },
    { name: 'nebula_rotation_y', type: 'REAL', default: 0 },
    { name: 'nebula_rotation_z', type: 'REAL', default: 0 },
    { name: 'explosion_distance', type: 'REAL', default: 50 }
  ];

  // 检查并添加缺失的列
  for (const col of newColumns) {
    if (!columns.includes(col.name)) {
      console.log(`[DB] 迁移：添加列 ${col.name}`);
      db.run(`ALTER TABLE settings ADD COLUMN ${col.name} ${col.type} DEFAULT ${col.default}`);
    }
  }
}

/**
 * 将 sql.js 查询结果转换为对象数组
 */
function resultToObjects(result) {
  if (!result || result.length === 0) return [];

  const columns = result[0].columns;
  const values = result[0].values;

  return values.map(row => {
    const obj = {};
    columns.forEach((col, i) => {
      obj[col] = row[i];
    });
    return obj;
  });
}

/**
 * 将 sql.js 查询结果转换为单个对象
 */
function resultToObject(result) {
  const objects = resultToObjects(result);
  return objects.length > 0 ? objects[0] : null;
}

/**
 * 获取全局设置
 */
function getSettings() {
  const result = db.exec('SELECT * FROM settings WHERE id = 1');
  return resultToObject(result);
}

/**
 * 更新全局设置
 * @param {Object} settings - 设置对象
 */
function updateSettings(settings) {
  const {
    title,
    bg_music,
    total_steps,
    final_message,
    nebula_rotation_x,
    nebula_rotation_y,
    nebula_rotation_z,
    explosion_distance
  } = settings;

  db.run(`
    UPDATE settings
    SET title = ?, bg_music = ?, total_steps = ?, final_message = ?,
        nebula_rotation_x = ?, nebula_rotation_y = ?, nebula_rotation_z = ?,
        explosion_distance = ?,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = 1
  `, [title, bg_music, total_steps, final_message,
      nebula_rotation_x ?? 0, nebula_rotation_y ?? 0, nebula_rotation_z ?? 0,
      explosion_distance ?? 50]);

  saveDatabase();
}

/**
 * 获取所有回忆（按顺序排列）
 */
function getAllMemories() {
  const result = db.exec('SELECT * FROM memories ORDER BY step_order ASC');
  return resultToObjects(result);
}

/**
 * 获取单条回忆
 * @param {number} id - 回忆ID
 */
function getMemoryById(id) {
  const result = db.exec('SELECT * FROM memories WHERE id = ?', [id]);
  return resultToObject(result);
}

/**
 * 全量更新回忆数据（事务处理）
 * 删除所有旧数据，插入新数据
 * @param {Array} memories - 回忆数组
 */
function replaceAllMemories(memories) {
  // 开始事务
  db.run('BEGIN TRANSACTION');

  try {
    // 清空现有数据
    db.run('DELETE FROM memories');

    // 插入新数据
    memories.forEach((memory, index) => {
      db.run(`
        INSERT INTO memories (step_order, image_data, description, layout_type)
        VALUES (?, ?, ?, ?)
      `, [
        index + 1,  // step_order 从 1 开始
        memory.image_data || '',
        memory.description || '',
        memory.layout_type || 'center'
      ]);
    });

    // 提交事务
    db.run('COMMIT');
    saveDatabase();
  } catch (error) {
    // 回滚事务
    db.run('ROLLBACK');
    throw error;
  }
}

/**
 * 添加单条回忆
 * @param {Object} memory - 回忆对象
 */
function addMemory(memory) {
  const { step_order, image_data, description, layout_type } = memory;

  db.run(`
    INSERT INTO memories (step_order, image_data, description, layout_type)
    VALUES (?, ?, ?, ?)
  `, [step_order, image_data || '', description || '', layout_type || 'center']);

  saveDatabase();

  // 获取最后插入的 ID
  const result = db.exec('SELECT last_insert_rowid() as id');
  return result[0].values[0][0];
}

/**
 * 更新单条回忆
 * @param {number} id - 回忆ID
 * @param {Object} memory - 回忆对象
 */
function updateMemory(id, memory) {
  const { step_order, image_data, description, layout_type } = memory;

  db.run(`
    UPDATE memories
    SET step_order = ?, image_data = ?, description = ?, layout_type = ?, updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `, [step_order, image_data, description, layout_type, id]);

  saveDatabase();
}

/**
 * 删除单条回忆
 * @param {number} id - 回忆ID
 */
function deleteMemory(id) {
  db.run('DELETE FROM memories WHERE id = ?', [id]);
  saveDatabase();
}

/**
 * 获取回忆总数
 */
function getMemoryCount() {
  const result = db.exec('SELECT COUNT(*) as count FROM memories');
  return result.length > 0 ? result[0].values[0][0] : 0;
}

/**
 * 全量保存（设置 + 回忆）
 * @param {Object} data - 包含 settings 和 memories 的对象
 */
function saveAll(data) {
  db.run('BEGIN TRANSACTION');

  try {
    // 更新设置
    if (data.settings) {
      const {
        title,
        bg_music,
        total_steps,
        final_message,
        nebula_rotation_x,
        nebula_rotation_y,
        nebula_rotation_z,
        explosion_distance
      } = data.settings;
      db.run(`
        UPDATE settings
        SET title = ?, bg_music = ?, total_steps = ?, final_message = ?,
            nebula_rotation_x = ?, nebula_rotation_y = ?, nebula_rotation_z = ?,
            explosion_distance = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = 1
      `, [title, bg_music, total_steps, final_message,
          nebula_rotation_x ?? 0, nebula_rotation_y ?? 0, nebula_rotation_z ?? 0,
          explosion_distance ?? 50]);
    }

    // 更新回忆
    if (data.memories && Array.isArray(data.memories)) {
      db.run('DELETE FROM memories');

      data.memories.forEach((memory, index) => {
        db.run(`
          INSERT INTO memories (step_order, image_data, description, layout_type)
          VALUES (?, ?, ?, ?)
        `, [
          index + 1,
          memory.image_data || '',
          memory.description || '',
          memory.layout_type || 'center'
        ]);
      });
    }

    db.run('COMMIT');
    saveDatabase();
  } catch (error) {
    db.run('ROLLBACK');
    throw error;
  }
}

/**
 * 获取所有数据（用于初始化前端）
 */
function getAll() {
  return {
    settings: getSettings(),
    memories: getAllMemories()
  };
}

/**
 * 等待数据库初始化完成
 */
const dbReady = initSqlJsDatabase();

// 导出接口
export {
  dbReady,
  getSettings,
  updateSettings,
  getAllMemories,
  getMemoryById,
  replaceAllMemories,
  addMemory,
  updateMemory,
  deleteMemory,
  getMemoryCount,
  saveAll,
  getAll
};

export default dbReady;
